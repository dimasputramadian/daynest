// Shared (browser + server) syntactic checks for Web Push endpoints.
// Server-side `validatePushEndpoint` additionally resolves DNS + checks that
// EVERY resolved IP is public, and `safePushAgent` re-checks at connection time.

const FORBIDDEN_HOST_SUFFIXES = [
  ".localhost",
  ".local",
  ".localdomain",
  ".internal",
  ".intranet",
  ".corp",
  ".home",
  ".home.arpa",
  ".lan",
  ".test",
  ".invalid",
  ".example",
  ".arpa",
  ".onion",
  ".svc",
  ".cluster",
  ".cluster.local",
];

const FORBIDDEN_HOSTS = new Set(["localhost", "ip6-localhost", "ip6-loopback", "metadata", "metadata.google.internal", "instance-data"]);

function isIpv4Literal(hostname: string): boolean {
  return /^\d{1,3}(?:\.\d{1,3}){3}$/.test(hostname);
}

function isPossibleEncodedIpv4(hostname: string): boolean {
  // WHATWG URL normally normalizes 0x7f.1 / 2130706433 / 127.1 to IPv4;
  // reject numeric/single-number forms defensively before DNS.
  if (/^\d+$/.test(hostname)) return true;
  if (/^0x[0-9a-f]+(?:\.[0-9a-fx]+)*$/i.test(hostname)) return true;
  if (/^\d+(?:\.\d+){1,3}$/.test(hostname)) return true;
  return false;
}

function isValidDnsName(hostname: string): boolean {
  if (hostname.length > 253) return false;
  if (!hostname.includes(".")) return false; // require FQDN; push services are public DNS names
  const labels = hostname.split(".");
  if (labels.some((label) => label.length === 0)) return false;
  if (labels.some((label) => !/^[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?$/.test(label))) return false;
  const tld = labels[labels.length - 1] ?? "";
  if (!/^[a-z]{2,}$/.test(tld)) return false; // reject numeric + single-char TLD; IDNs are punycode
  return true;
}

export function isSafePushEndpointSyntax(endpoint: string): boolean {
  if (typeof endpoint !== "string" || endpoint.length === 0 || endpoint.length > 2000) return false;
  let url: URL;
  try {
    url = new URL(endpoint);
  } catch {
    return false;
  }

  if (url.protocol !== "https:") return false;
  if (url.username || url.password) return false;
  if (url.port && url.port !== "443") return false;
  if (url.hash) return false;

  const hostname = url.hostname.toLowerCase();
  if (!hostname || hostname.endsWith(".")) return false;
  if (hostname === "localhost" || FORBIDDEN_HOSTS.has(hostname)) return false;
  if (hostname.includes(":")) return false; // no IPv6 literals
  if (hostname.startsWith("[") || hostname.endsWith("]")) return false;
  if (isIpv4Literal(hostname) || isPossibleEncodedIpv4(hostname)) return false; // no IP literals; DNS name required
  if (FORBIDDEN_HOST_SUFFIXES.some((suffix) => hostname === suffix.slice(1) || hostname.endsWith(suffix))) return false;
  if (!isValidDnsName(hostname)) return false;

  return true;
}
