import { describe, expect, it, vi } from "vitest";

vi.mock("server-only", () => ({}));

import { isSafePushEndpointSyntax } from "@/lib/notifications/push-endpoint-syntax";
import { isPublicIpAddress, validatePushEndpoint } from "@/lib/notifications/push-endpoint";
import { pushSubscriptionSchema } from "@/lib/notifications/subscription-schema";

const validKeys = { p256dh: "BCp4a_b-c", auth: "dGVzdA" };

describe("Daynest v1.1 push endpoint SSRF protection", () => {
  it("requires HTTPS public DNS FQDN; rejects credentials, custom ports, fragments", () => {
    expect(isSafePushEndpointSyntax("https://fcm.googleapis.com/fcm/send/abc")).toBe(true);
    expect(isSafePushEndpointSyntax("https://updates.push.services.mozilla.com/wpush/v2/abc")).toBe(true);
    expect(isSafePushEndpointSyntax("https://web.push.apple.com/abc")).toBe(true);
    expect(isSafePushEndpointSyntax("https://notify.windows.com/win/abc")).toBe(true);

    const invalid = [
      "http://fcm.googleapis.com/abc",
      "javascript:alert(1)",
      "file:///etc/passwd",
      "ftp://fcm.googleapis.com/abc",
      "https://fcm.googleapis.com:22/abc",
      "https://fcm.googleapis.com:8443/abc",
      "https://user:pass@fcm.googleapis.com/abc",
      "https://user@fcm.googleapis.com/abc",
      "https://fcm.googleapis.com/abc#frag",
      "https://localhost/abc",
      "https://localhost.localdomain/abc",
      "https://singlelabel/abc",
      "https://example/abc",
      "https://evil.internal/abc",
      "https://evil.local/abc",
      "https://evil.test/abc",
      "https://evil.invalid/abc",
      "https://metadata.google.internal/computeMetadata/v1",
      "https://instance-data/abc",
      "https://127.0.0.1/abc",
      "https://127.1/abc",
      "https://0x7f.1/abc",
      "https://0x7f000001/abc",
      "https://2130706433/abc",
      "https://10.0.0.1/abc",
      "https://172.16.0.1/abc",
      "https://172.31.255.255/abc",
      "https://192.168.1.1/abc",
      "https://169.254.169.254/latest/meta-data",
      "https://100.64.0.1/abc",
      "https://0.0.0.0/abc",
      "https://[::1]/abc",
      "https://[::]/abc",
      "https://[fe80::1]/abc",
      "https://[fc00::1]/abc",
      "https://[fd00::1]/abc",
      "https://[ff02::1]/abc",
      "https://[::ffff:127.0.0.1]/abc",
      "https://evil.com@127.0.0.1/abc",
      "https://127.0.0.1@evil.com/abc",
      "https://evil.com:443@127.0.0.1/abc",
    ];
    for (const endpoint of invalid) expect(isSafePushEndpointSyntax(endpoint), endpoint).toBe(false);
  });

  it("Zod rejects unsafe endpoint before backend DNS checks", () => {
    expect(pushSubscriptionSchema.safeParse({ endpoint: "https://127.0.0.1", keys: validKeys }).success).toBe(false);
    expect(pushSubscriptionSchema.safeParse({ endpoint: "https://169.254.169.254", keys: validKeys }).success).toBe(false);
    expect(pushSubscriptionSchema.safeParse({ endpoint: "https://evil.com@127.0.0.1", keys: validKeys }).success).toBe(false);
  });

  it("server validation rejects unsafe endpoint without resolving private targets", async () => {
    const invalid = [
      "http://evil.com",
      "https://127.0.0.1",
      "https://127.1",
      "https://0x7f.1",
      "https://10.0.0.1",
      "https://172.16.0.1",
      "https://192.168.0.1",
      "https://169.254.169.254",
      "https://[::1]",
      "https://[fe80::1]",
      "https://[fc00::1]",
      "https://localhost",
      "https://metadata.google.internal",
      "https://evil.internal",
      "https://evil.com@127.0.0.1",
      "https://evil.com:22",
      "https://evil.com#x",
    ];
    for (const endpoint of invalid) expect(await validatePushEndpoint(endpoint), endpoint).toBe(false);
  });

  it("blocks private, reserved, loopback, link-local, multicast + documentation IPs", () => {
    const blockedIpv4 = [
      "0.0.0.0",
      "10.0.0.1",
      "127.0.0.1",
      "169.254.169.254",
      "172.16.0.1",
      "172.31.1.1",
      "192.168.1.1",
      "100.64.0.1",
      "192.0.2.1",
      "192.0.0.1",
      "198.18.0.1",
      "198.51.100.1",
      "203.0.113.1",
      "224.0.0.1",
      "240.0.0.1",
      "255.255.255.255",
    ];
    for (const ip of blockedIpv4) expect(isPublicIpAddress(ip), ip).toBe(false);

    const blockedIpv6 = ["::", "::1", "fe80::1", "fe90::1", "fea0::1", "feb0::1", "fc00::1", "fd00::1", "ff02::1", "2001:db8::1", "::ffff:127.0.0.1"];
    for (const ip of blockedIpv6) expect(isPublicIpAddress(ip), ip).toBe(false);

    expect(isPublicIpAddress("8.8.8.8")).toBe(true);
    expect(isPublicIpAddress("1.1.1.1")).toBe(true);
    expect(isPublicIpAddress("172.32.0.1")).toBe(true);
    expect(isPublicIpAddress("192.169.0.1")).toBe(true);
    expect(isPublicIpAddress("2606:4700::1")).toBe(true);
  });
});
