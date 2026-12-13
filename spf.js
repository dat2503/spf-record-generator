export const PROVIDERS = Object.freeze([
  { id: "google", name: "Google Workspace", include: "_spf.google.com", docs: "https://support.google.com/a/answer/10683907?hl=en" },
  { id: "microsoft", name: "Microsoft 365", include: "spf.protection.outlook.com", docs: "https://learn.microsoft.com/en-us/defender-office-365/email-authentication-spf-configure" },
  { id: "zoho", name: "Zoho Mail", include: "zohomail.com", docs: "https://www.zoho.com/mail/help/adminconsole/spf-configuration.html" }
]);

export function validDomain(input) {
  const domain = input.trim().replace(/\.$/, "").toLowerCase();
  if (domain.length < 3 || domain.length > 253 || !domain.includes(".")) return false;
  return domain.split(".").every(label =>
    label.length >= 1 && label.length <= 63 &&
    /^[a-z0-9](?:[a-z0-9-]*[a-z0-9])?$/.test(label)
  );
}

export function validIncludeDomain(input) {
  const domain = input.trim().replace(/\.$/, "").toLowerCase();
  if (domain.length < 3 || domain.length > 253 || !domain.includes(".")) return false;
  return domain.split(".").every(label =>
    label.length >= 1 && label.length <= 63 &&
    /^[a-z0-9_](?:[a-z0-9_-]*[a-z0-9_])?$/.test(label)
  );
}

function validIPv4(value) {
  const parts = value.split(".");
  return parts.length === 4 && parts.every(part =>
    /^(0|[1-9]\d{0,2})$/.test(part) && Number(part) <= 255
  );
}

function validIPv6(value) {
  if (!value.includes(":") || value.includes("%")) return false;
  try {
    new URL(`http://[${value}]/`);
    return true;
  } catch {
    return false;
  }
}

export function validIPNetwork(input, family) {
  const match = input.trim().match(/^([^/]+)(?:\/(\d{1,3}))?$/);
  if (!match) return false;
  const address = match[1];
  const prefix = match[2] === undefined ? null : Number(match[2]);
  return (family === 4 ? validIPv4(address) : validIPv6(address)) &&
    (prefix === null || prefix <= (family === 4 ? 32 : 128));
}

export function parseList(input) {
  return input.split(/[\s,]+/).map(item => item.trim()).filter(Boolean);
}

export function generateSPF({ providers = [], includes = "", ipv4 = "", ipv6 = "", policy = "~all", domain = "" } = {}) {
  const errors = [];
  const warnings = [];
  const selected = PROVIDERS.filter(provider => providers.includes(provider.id)).map(provider => provider.include);
  const custom = parseList(includes).map(item => item.replace(/^include:/i, "").replace(/\.$/, "").toLowerCase());
  const allIncludes = [...new Set([...selected, ...custom])];
  const v4 = [...new Set(parseList(ipv4))];
  const v6 = [...new Set(parseList(ipv6))];

  if (domain.trim() && !validDomain(domain)) errors.push("Enter a valid ASCII DNS domain, or leave the domain field blank.");
  for (const item of custom) if (!validIncludeDomain(item)) errors.push(`Invalid include domain: ${item}`);
  for (const item of v4) if (!validIPNetwork(item, 4)) errors.push(`Invalid IPv4 address or CIDR: ${item}`);
  for (const item of v6) if (!validIPNetwork(item, 6)) errors.push(`Invalid IPv6 address or CIDR: ${item}`);
  if (!["~all", "-all", "?all"].includes(policy)) errors.push("Choose a supported ending policy.");

  const terms = [
    ...allIncludes.map(item => `include:${item}`),
    ...v4.map(item => `ip4:${item}`),
    ...v6.map(item => `ip6:${item}`)
  ];
  const record = `v=spf1 ${[...terms, policy].join(" ")}`;
  if (terms.length === 0) warnings.push("No authorized senders are listed. Confirm that this domain does not send mail before publishing.");
  if (allIncludes.length >= 10) warnings.push("This record has at least 10 direct include mechanisms. Nested lookups can exceed the SPF evaluation limit.");
  else if (allIncludes.length >= 7) warnings.push("Several includes are selected. Nested provider records may exceed the SPF 10 lookup limit.");
  if (record.length > 255) warnings.push("The value exceeds 255 ASCII characters. A DNS provider may need to split it into multiple strings within one TXT record.");
  warnings.push("Publish one SPF TXT record per hostname. Merge these terms into an existing SPF record rather than adding another.");
  warnings.push("The 10 lookup limit applies during evaluation, including nested includes. This page does not resolve DNS or calculate an exact lookup count.");

  return { record: errors.length ? "" : record, errors, warnings, directIncludes: allIncludes.length };
}
