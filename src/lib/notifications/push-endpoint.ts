import "server-only";

import { lookup as dnsLookup } from "node:dns";
import { Agent as HttpsAgent } from "node:https";
import type { LookupAddress } from "node:dns";
import type { LookupFunction } from "node:net";

import { isSafePushEndpointSyntax } from "@/lib/notifications/push-endpoint-syntax";

function parseIpv4(ip: string): [number, number, number, number] | null {
  const parts = ip.split(".");
  if (parts.length !== 4) return null;
  const nums = parts.map((part) => (part === "" || !/^\d+$/.test(part) ? NaN : Number(part)));
  if (nums.some((n) => !Number.isInteger(n) || n < 0 || n > 255)) return null;
  return nums as [number, number, number, number];
}

function isPublicIpv4(ip: string): boolean {
  const parsed = parseIpv4(ip);
  if (!parsed) return false;
  const [a, b, c] = parsed;
  if (a === 0) return false; // "this network"
  if (a === 10) return false; // private
  if (a === 127) return false; // loopback
  if (a === 169 && b === 254) return false; // link-local incl cloud metadata
  if (a === 172 && b >= 16 && b <= 31) return false; // private
  if (a === 192 && b === 168) return false; // private
  if (a === 100 && b >= 64 && b <= 127) return false; // CGNAT
  if (a === 192 && b === 0 && c === 0) return false; // IETF protocol assignments
  if (a === 192 && b === 0 && c === 2) return false; // TEST-NET-1
  if (a === 192 && b === 88 && c === 99) return false; // 6to4 relay anycast (deprecated)
  if (a === 198 && (b === 18 || b === 19)) return false; // benchmarking
  if (a === 198 && b === 51 && c === 100) return false; // TEST-NET-2
  if (a === 203 && b === 0 && c === 113) return false; // TEST-NET-3
  if (a >= 224) return false; // multicast + reserved + broadcast
  return true;
}

function expandIpv6(ip: string): number[] | null {
  let input = ip.toLowerCase().split("%")[0] ?? "";
  if (input.startsWith("[") && input.endsWith("]")) input = input.slice(1, -1);
  if (!input.includes(":")) return null;

  // IPv4-mapped / IPv4-compatible tails (::ffff:127.0.0.1) are checked separately.
  if (input.includes(".")) return null;

  const pieces = input.split("::");
  if (pieces.length > 2) return null;
  const left = pieces[0] ? pieces[0].split(":") : [];
  const right = pieces.length === 2 && pieces[1] ? pieces[1].split(":") : [];
  if (pieces.length === 1 && left.length !== 8) return null;
  if (pieces.length === 2 && left.length + right.length >= 8) return null;
  if ([...left, ...right].some((part) => !/^[0-9a-f]{1,4}$/.test(part))) return null;

  const missing = pieces.length === 2 ? 8 - left.length - right.length : 0;
  const words = [...left.map((p) => parseInt(p, 16)), ...Array(missing).fill(0), ...right.map((p) => parseInt(p, 16))];
  return words.length === 8 ? words : null;
}

function isPublicIpv6(ip: string): boolean {
  const lower = ip.toLowerCase().split("%")[0] ?? "";
  if (lower === "::" || lower === "::1") return false; // unspecified / loopback
  if (/^fe[89ab][0-9a-f]:/.test(lower)) return false; // link-local fe80::/10
  if (lower.startsWith("fc") || lower.startsWith("fd")) return false; // unique local
  if (lower.startsWith("ff")) return false; // multicast
  if (lower.startsWith("2001:db8:")) return false; // documentation
  if (lower.startsWith("2001:10:")) return false; // ORCHID
  if (lower.startsWith("2001:2:")) return false; // benchmarking
  if (lower.startsWith("2001:0000:") || lower.startsWith("2001::")) return false; // Teredo; can tunnel private targets
  if (lower.startsWith("64:ff9b:")) return false; // NAT64; can target private IPv4
  if (lower.startsWith("::ffff:")) {
    const tail = lower.slice("::ffff:".length);
    if (tail.includes(".")) return isPublicIpv4(tail);
    return false; // conservative for encoded IPv4-mapped addresses
  }

  // Reject obvious IPv4-compatible forms; require a normal public IPv6 address.
  const words = expandIpv6(lower);
  if (!words) return false;
  if (words.slice(0, 6).every((w) => w === 0)) return false; // ::a.b.c.d / IPv4-compatible
  if (words.slice(0, 5).every((w) => w === 0) && words[5] === 0xffff) return false; // mapped
  return true;
}

export function isPublicIpAddress(ip: string): boolean {
  if (ip.includes(":")) return isPublicIpv6(ip);
  return isPublicIpv4(ip);
}

/** Full SSRF check: safe URL syntax + DNS resolves only to public IPs. */
export async function validatePushEndpoint(endpoint: string): Promise<boolean> {
  if (!isSafePushEndpointSyntax(endpoint)) return false;
  let hostname: string;
  try {
    hostname = new URL(endpoint).hostname.toLowerCase();
  } catch {
    return false;
  }
  if (hostname.startsWith("[") && hostname.endsWith("]")) return false; // IP literals rejected syntactically
  try {
    const addresses = await new Promise<LookupAddress[]>((resolve, reject) => {
      dnsLookup(hostname, { all: true, verbatim: true }, (error, results) => {
        if (error) reject(error);
        else resolve(results);
      });
    });
    return addresses.length > 0 && addresses.every((entry) => isPublicIpAddress(entry.address));
  } catch {
    return false;
  }
}

/** Node HTTPS agent `lookup` that re-checks + pins resolved IPs at connection time. */
const safeLookup: LookupFunction = (hostname, options, callback) => {
  const opts = typeof options === "number" ? { family: options } : (options ?? {});
  const wantsAll = typeof options === "object" && options !== null && options.all === true;
  const cb = callback as (error: NodeJS.ErrnoException | null, address: string | LookupAddress[], family?: number) => void;

  dnsLookup(hostname, { ...opts, all: true, verbatim: true }, (error, addresses) => {
    if (error) {
      cb(error, wantsAll ? [] : "", 4);
      return;
    }
    const safeAddresses = addresses.filter((entry) => isPublicIpAddress(entry.address));
    if (safeAddresses.length === 0) {
      const blocked = new Error("Push endpoint DNS resolved to a non-public address.") as NodeJS.ErrnoException;
      blocked.code = "ECONNREFUSED";
      cb(blocked, wantsAll ? [] : "", 4);
      return;
    }
    if (wantsAll) {
      // Return type differs by `all`; runtime Node honors it. We always fetch
      // `all`, then hand back the filtered list only when requested.
      (callback as unknown as (err: NodeJS.ErrnoException | null, address: LookupAddress[]) => void)(null, safeAddresses);
      return;
    }
    const first = safeAddresses[0]!;
    cb(null, first.address, first.family);
  });
};

export function createSafePushAgent(): HttpsAgent {
  return new HttpsAgent({ lookup: safeLookup });
}

export const safePushAgent = createSafePushAgent();
