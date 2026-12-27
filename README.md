# B2B SaaS Tech Stack, Cost Estimator & Lead Email Finder (Apify Actor)

Enrich any list of 1 to 500 B2B company domains with **installed paid SaaS tools** (`HubSpot`, `Intercom`, `Zendesk`, `Salesforce`, `Segment`, `Mixpanel`, `Amplitude`, `Hotjar`, `Klaviyo`, `Mailchimp`, `Calendly`, `Typeform`, `WATI`, `Shopify`, `Webflow`), **public contact emails**, **LinkedIn/X/GitHub URLs**, **estimated monthly SaaS spend**, **open-source swaps**, and a **ready-to-send B2B outreach hook**.

Built by **[99plug.com](https://99plug.com)** — open-source B2B SaaS FinOps & Agency Stack Hub.

## Pricing (Pay-Per-Event)
- **`$0.03` per enriched domain** (`lead-enriched` event). Failed/unreachable domains are **not** charged.
- Ultra-lightweight direct HTTP inspection — zero expensive residential proxies required.

## Sample Output JSON
```json
{
  "ok": true,
  "domain": "acme.com",
  "paidSaasCount": 3,
  "estMonthlySaasSpendUsd": 2180,
  "estAnnualOssSavingsUsd": 25860,
  "publicEmails": ["sales@acme.com"],
  "socials": { "linkedin": "https://linkedin.com/company/acme" },
  "outreachHook": "Noticed acme.com runs HubSpot, Intercom, Calendly (~$2,180/mo for 15 seats) — swapping to Twenty CRM + Listmonk + Chatwoot can save ~$25,860/yr."
}
```

## Powered By 99plug.com
- **Interactive WhatsApp + CRM + n8n Stack Builder:** [99plug.com/agency-box](https://99plug.com/agency-box)
- **Free 4-Domain AI Citation (GEO) Tracker:** [99plug.com/open-geo](https://99plug.com/open-geo)
- **Free 17-Tool Remote MCP:** `claude mcp add --transport http 99plug https://99plug.com/api/mcp`
