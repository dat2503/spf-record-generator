import test from "node:test";
import assert from "node:assert/strict";
import { generateSPF, validDomain, validIPNetwork } from "./spf.js";

test("builds one record with deduplicated provider and custom includes", () => {
  const result = generateSPF({
    providers: ["google", "microsoft"],
    includes: "_spf.google.com, include:spf.example.com",
    ipv4: "203.0.113.10 203.0.113.10",
    ipv6: "2001:db8::1/128",
    policy: "-all"
  });
  assert.deepEqual(result.errors, []);
  assert.equal(result.record, "v=spf1 include:_spf.google.com include:spf.protection.outlook.com include:spf.example.com ip4:203.0.113.10 ip6:2001:db8::1/128 -all");
  assert.equal(result.directIncludes, 3);
});

test("rejects malformed domains and injection tokens", () => {
  for (const domain of ["bad..example.com", "-bad.example.com", "foo_bar.example.com", "include:evil.com", "x".repeat(64) + ".com"]) {
    assert.equal(validDomain(domain), false, domain);
  }
  const result = generateSPF({ includes: "ok.example.com -all", domain: "bad..example.com" });
  assert.equal(result.record, "");
  assert.equal(result.errors.length, 2);
});

test("validates both IP families and CIDR bounds", () => {
  for (const ip of ["192.0.2.1", "192.0.2.0/24", "0.0.0.0/0"]) assert.equal(validIPNetwork(ip, 4), true, ip);
  for (const ip of ["256.1.1.1", "01.2.3.4", "192.0.2.1/33", "192.0.2.1/"]) assert.equal(validIPNetwork(ip, 4), false, ip);
  for (const ip of ["2001:db8::1", "::/0", "2001:db8::/48"]) assert.equal(validIPNetwork(ip, 6), true, ip);
  for (const ip of ["2001:db8:::1", "2001:db8::1/129", "fe80::1%eth0", "192.0.2.1"]) assert.equal(validIPNetwork(ip, 6), false, ip);
});

test("warns about direct include pressure without claiming a recursive count", () => {
  const includes = Array.from({ length: 10 }, (_, i) => `spf${i}.example.com`).join(" ");
  const result = generateSPF({ includes });
  assert.equal(result.directIncludes, 10);
  assert.match(result.warnings.join(" "), /at least 10 direct include/);
  assert.match(result.warnings.join(" "), /does not resolve DNS/);
});

test("warns about a long TXT value and empty authorized sender list", () => {
  const result = generateSPF({ includes: Array.from({ length: 10 }, (_, i) => `longprovider${i}.example.com`).join(" ") });
  assert.ok(result.record.length > 255);
  assert.match(result.warnings.join(" "), /255 ASCII characters/);
  assert.match(generateSPF().warnings.join(" "), /No authorized senders/);
});
