# SPF Record Generator

A free, browser-only utility for composing a single SPF DNS TXT value. No account, API call, paid service, build tool, or runtime dependency is required.

Live site: https://spf-record-generator.pages.dev/

## Use

1. Select each service that sends mail using the hostname.
2. Add any other provider's documented include domain and your own IPv4/IPv6 addresses or CIDR ranges.
3. Choose a final policy. Start with `~all` while confirming legitimate senders; use `-all` when the list is complete.
4. Copy the TXT value into the DNS record at the hostname. If one SPF TXT record already exists there, merge the mechanisms into it instead of publishing a second.
5. Verify the published record and real message authentication results.

The hostname field only labels the publishing reminder. This site does not read or change DNS. Direct include count is shown only as a warning threshold; nested provider lookups require DNS evaluation and are not counted here. The SPF limit is **10 lookup causing terms during evaluation**, including terms reached through `include`. IPv4, IPv6, and `all` do not cause DNS lookups at evaluation time. DNS TXT records can contain multiple character strings, but they must constitute **one record**.

## Provider references

The selectable values were checked against official documentation on 13 December 2026:

| Provider | Include domain | Official reference |
| --- | --- | --- |
| Google Workspace | `_spf.google.com` | [Google Workspace Admin Help](https://support.google.com/a/answer/10683907?hl=en) |
| Microsoft 365 | `spf.protection.outlook.com` | [Microsoft Learn](https://learn.microsoft.com/en-us/defender-office-365/email-authentication-spf-configure) |
| Zoho Mail | `zohomail.com` | [Zoho Mail SPF configuration](https://www.zoho.com/mail/help/adminconsole/spf-configuration.html) |

The SPF syntax, single-record requirement, 10-lookup limit, and TXT string behavior come from [RFC 7208](https://www.rfc-editor.org/rfc/rfc7208.html), especially sections 3 and 4.6.4. Confirm the provider include for your specific sending product and account before publishing.

## Development

```sh
npm test
```

Run `npm run build` to copy the public files into `dist/`. Open the site through any static HTTP server for local use. Deploy `dist/` as a static Cloudflare Pages project; no environment variables are needed.

Related: [Valoire mail security checker](https://tools.valoire.studio/) · [Valoire API](https://api.valoire.studio/) · [API specification](https://api.valoire.studio/openapi.json).
