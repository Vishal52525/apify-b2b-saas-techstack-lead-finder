import { Actor } from 'apify';

const SAAS_SIGNATURES = [
  { name: 'HubSpot', category: 'CRM & Marketing', regex: /js\.hs-scripts\.com|hsforms\.net|hubspot\.com|__hssc/i, baseUsd: 450, perSeatUsd: 45, ossSwap: 'Twenty CRM + Listmonk' },
  { name: 'Intercom', category: 'Support & Chat', regex: /widget\.intercom\.io|intercomcdn\.com|intercomSettings/i, baseUsd: 199, perSeatUsd: 39, ossSwap: 'Chatwoot (MIT)' },
  { name: 'Zendesk', category: 'Helpdesk', regex: /static\.zdassets\.com|zendesk\.com\/embeddable/i, baseUsd: 249, perSeatUsd: 55, ossSwap: 'Chatwoot / Zammad' },
  { name: 'Drift / Salesloft', category: 'Live Chat', regex: /js\.driftt\.com|drift\.load/i, baseUsd: 1500, perSeatUsd: 25, ossSwap: 'Chatwoot + n8n' },
  { name: 'Salesforce / Pardot', category: 'Enterprise CRM', regex: /force\.com|pardot\.com|pi\.pardot/i, baseUsd: 900, perSeatUsd: 80, ossSwap: 'Twenty CRM (GPL-3.0)' },
  { name: 'Twilio Segment', category: 'CDP', regex: /cdn\.segment\.com\/analytics\.js/i, baseUsd: 1200, perSeatUsd: 0, ossSwap: 'RudderStack OSS / PostHog' },
  { name: 'Mixpanel', category: 'Product Analytics', regex: /cdn\.mxpnl\.com|mixpanel\.init/i, baseUsd: 499, perSeatUsd: 0, ossSwap: 'PostHog / Umami' },
  { name: 'Amplitude', category: 'Product Analytics', regex: /cdn\.amplitude\.com|amplitude\.getInstance/i, baseUsd: 695, perSeatUsd: 0, ossSwap: 'PostHog / Umami' },
  { name: 'Hotjar', category: 'Session Replay', regex: /static\.hotjar\.com/i, baseUsd: 99, perSeatUsd: 0, ossSwap: 'PostHog / OpenReplay' },
  { name: 'Klaviyo', category: 'E-Commerce Email', regex: /static\.klaviyo\.com|klaviyo\.com/i, baseUsd: 299, perSeatUsd: 0, ossSwap: 'Listmonk + n8n' },
  { name: 'Mailchimp', category: 'Email Marketing', regex: /chimpstatic\.com|list-manage\.com/i, baseUsd: 199, perSeatUsd: 0, ossSwap: 'Listmonk (AGPL-3.0)' },
  { name: 'Calendly', category: 'Scheduling', regex: /assets\.calendly\.com|calendly\.com\//i, baseUsd: 40, perSeatUsd: 16, ossSwap: 'Cal.com Open Source' },
  { name: 'Typeform', category: 'Forms & Surveys', regex: /embed\.typeform\.com|typeform\.com\/to/i, baseUsd: 99, perSeatUsd: 0, ossSwap: 'Fillout / Formbricks' },
  { name: 'WATI / WhatsApp BSP', category: 'WhatsApp Automation', regex: /wati\.io|interakt\.ai|aisensy\.com/i, baseUsd: 149, perSeatUsd: 15, ossSwap: 'Evolution API + Chatwoot' },
  { name: 'Shopify', category: 'E-Commerce', regex: /cdn\.shopify\.com|Shopify\.theme/i, baseUsd: 105, perSeatUsd: 0, ossSwap: 'MedusaJS / WooCommerce' },
  { name: 'Webflow', category: 'CMS & Hosting', regex: /website-files\.com|webflow\.js/i, baseUsd: 49, perSeatUsd: 0, ossSwap: 'Next.js + Payload / Directus' },
  { name: 'Google Tag Manager / GA4', category: 'Analytics', regex: /googletagmanager\.com\/gtm\.js|gtag\/js/i, baseUsd: 0, perSeatUsd: 0, ossSwap: 'Umami / Plausible OSS' },
  { name: 'Cloudflare', category: 'CDN & Edge', regex: /cloudflareinsights\.com|__cf_bm/i, baseUsd: 0, perSeatUsd: 0, ossSwap: 'Cloudflare Free / R2' },
];

const EMAIL_REGEX = /\b[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,12}\b/g;
const IGNORED_EMAIL_DOMAINS = /sentry\.io|example\.com|wixpress\.com|schema\.org|w3\.org|googleapis\.com|cloudflare\.com|png|jpg|webp|svg/i;

function normalizeUrl(raw) {
  const s = String(raw || '').trim();
  if (!s) return null;
  const full = /^https?:\/\//i.test(s) ? s : `https://${s}`;
  try {
    const u = new URL(full);
    if (u.protocol !== 'http:' && u.protocol !== 'https:') return null;
    return u.toString();
  } catch {
    return null;
  }
}

export async function analyzeDomain(rawDomain, seats = 15) {
  const url = normalizeUrl(rawDomain);
  if (!url) return { input: rawDomain, ok: false, error: 'Invalid URL' };
  const parsed = new URL(url);
  const start = Date.now();

  try {
    const res = await fetch(url, {
      redirect: 'follow',
      signal: AbortSignal.timeout(12000),
      headers: {
        'user-agent': 'Mozilla/5.0 (compatible; 99plug-TechStack-Bot/1.0; +https://99plug.com)',
        accept: 'text/html,application/xhtml+xml',
      },
    });
    const ttfbMs = Date.now() - start;
    const html = await res.text();
    const headerBlob = [...res.headers.entries()].map(([k, v]) => `${k}:${v}`).join('\n');
    const corpus = `${headerBlob}\n${html.slice(0, 350000)}`;

    const titleMatch = html.match(/<title[^>]*>([^<]{1,200})<\/title>/i);
    const title = titleMatch ? titleMatch[1].replace(/\s+/g, ' ').trim() : parsed.hostname;

    const detected = [];
    let estMonthlySpendUsd = 0;
    for (const sig of SAAS_SIGNATURES) {
      if (sig.regex.test(corpus)) {
        const monthly = sig.baseUsd + sig.perSeatUsd * seats;
        estMonthlySpendUsd += monthly;
        detected.push({
          tool: sig.name,
          category: sig.category,
          estMonthlyUsd: monthly,
          openSourceSwap: sig.ossSwap,
        });
      }
    }

    // Extract clean public emails (also try /contact if homepage had none)
    let emailMatches = html.match(EMAIL_REGEX) || [];
    if (emailMatches.length === 0) {
      try {
        const cRes = await fetch(`${parsed.origin}/contact`, { signal: AbortSignal.timeout(6000) });
        if (cRes.ok) {
          const cHtml = await cRes.text();
          emailMatches = cHtml.match(EMAIL_REGEX) || [];
        }
      } catch {}
    }

    const publicEmails = Array.from(
      new Set(
        emailMatches
          .map((e) => e.toLowerCase())
          .filter((e) => !IGNORED_EMAIL_DOMAINS.test(e) && !e.startsWith('noreply@') && !e.startsWith('no-reply@'))
      )
    ).slice(0, 6);

    const linkedin = (html.match(/https?:\/\/(?:www\.)?linkedin\.com\/company\/[a-zA-Z0-9_-]+/i) || [])[0] || null;
    const twitter = (html.match(/https?:\/\/(?:www\.)?(?:x|twitter)\.com\/[a-zA-Z0-9_]+/i) || [])[0] || null;
    const github = (html.match(/https?:\/\/(?:www\.)?github\.com\/[a-zA-Z0-9_-]+/i) || [])[0] || null;

    const paidTools = detected.filter((d) => d.estMonthlyUsd > 0);
    const estAnnualSavingsUsd = Math.max(0, (estMonthlySpendUsd - (paidTools.length > 0 ? 25 : 0)) * 12);
    const outreachHook =
      paidTools.length > 0
        ? `Noticed ${parsed.hostname} runs ${paidTools.map((p) => p.tool).join(', ')} (~$${estMonthlySpendUsd.toLocaleString()}/mo for ${seats} seats) — swapping to ${paidTools.slice(0, 2).map((p) => p.openSourceSwap).join(' + ')} can save ~$${estAnnualSavingsUsd.toLocaleString()}/yr.`
        : `Audited ${parsed.hostname} (${ttfbMs}ms TTFB) — full AI citation & FinOps scorecard ready at https://99plug.com/open-geo?brand=${encodeURIComponent(parsed.origin)}`;

    return {
      ok: true,
      domain: parsed.hostname,
      url: parsed.origin,
      httpStatus: res.status,
      ttfbMs,
      title,
      teamSeatsModeled: seats,
      detectedSaasCount: detected.length,
      paidSaasCount: paidTools.length,
      detectedSaas: detected,
      estMonthlySaasSpendUsd: estMonthlySpendUsd,
      estAnnualOssSavingsUsd: estAnnualSavingsUsd,
      publicEmails,
      socials: { linkedin, twitter, github },
      outreachHook,
      interactiveCalculatorUrl: `https://99plug.com/agency-box`,
    };
  } catch (err) {
    return { ok: false, domain: parsed.hostname, url, error: err?.message || 'Fetch failed' };
  }
}

if (process.env.LOCAL_SELF_TEST === '1') {
  const sample = await analyzeDomain('https://99plug.com', 15);
  console.log(JSON.stringify(sample, null, 2));
  process.exit(0);
}

await Actor.init();
const input = (await Actor.getInput()) || {};
const domains = Array.isArray(input.domains) && input.domains.length ? input.domains.slice(0, 500) : ['https://99plug.com'];
const seats = Math.max(1, Math.min(500, Number(input.teamSeatsEstimate) || 15));
const concurrency = Math.max(1, Math.min(15, Number(input.concurrency) || 5));

for (let i = 0; i < domains.length; i += concurrency) {
  const batch = domains.slice(i, i + concurrency);
  const results = await Promise.all(batch.map((d) => analyzeDomain(d, seats)));
  for (const item of results) {
    await Actor.pushData(item);
    if (item.ok) {
      try {
        await Actor.charge({ eventName: 'lead-enriched', count: 1 });
      } catch {
        // Free / unmonetized mode safe fallback
      }
    }
  }
}

await Actor.exit();
