import { readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import path from 'node:path';

// Editorial pass (2026-12-12): a "Related on this site" list at the foot of each provider quote
// guide, so the guides link into the rest of the site. Pulls the provider's quote count and
// median rate from the rate study's provider table (rows link to the guide), plus the
// provider-specific articles below. Idempotent: rewrites only the marked block, placed just
// before the closing "Open Guided mode" links.

const root = fileURLToPath(new URL('../../', import.meta.url));
const guides = JSON.parse(readFileSync(path.join(root, 'new-site/src/data/provider-guides.json'), 'utf8'));
const docs = path.join(root, 'new-site/src/content/docs');
const STUDY = '/costs-and-savings/novated-lease-interest-rates-reddit-quotes/';
const study = readFileSync(path.join(docs, 'costs-and-savings/novated-lease-interest-rates-reddit-quotes.md'), 'utf8');
const overall = study.match(/median quote is ([\d.]+%)/)?.[1];
const total = study.match(/(\d[\d,]*) real quotes/)?.[1];

const rates = {};
for (const m of study.matchAll(/<tr><th scope="row"><a class="pv-guide" href="\/start-here\/how-to-read-([a-z]+)-quote\/">[\s\S]*?<\/th><td>(\d+)<\/td><td><b>([\d.]+%)<\/b>/g)) {
  rates[m[1]] = { n: Number(m[2]), med: m[3] };
}

// Calculators reviewed in /start-here/calculator-comparison/ (March 2026 snapshot).
const REVIEWED = new Set(['sgfleet', 'toyotafleet', 'fleetpartners', 'remserv', 'easi', 'nla', 'smartleasing', 'autopia',
  'customfleet', 'driva', 'oly', 'orix', 'flare', 'spa', 'alliance', 'maxxia', 'leaselab']);
const EXTRA = {
  smartleasing: [
    ['Smart Leasing and MillarX: why their quoted figure needs adjusting', '/special-and-policy/smart-leasing-millarx-payment-structure/'],
    ['Real example: a Smartleasing lease cut by $22,000', '/costs-and-savings/real-example-smartleasing-22000-cheaper/'],
    ['GST not passed on: a 7.9% lease that costs you like 11% (a Smart Leasing quote)', '/costs-and-savings/gst-not-passed-on-inflates-eir/'],
  ],
  millarx: [['Smart Leasing and MillarX: why their quoted figure needs adjusting', '/special-and-policy/smart-leasing-millarx-payment-structure/']],
  nla: [['Real example: the NLA quote that helped cut a Smartleasing lease by $22,000', '/costs-and-savings/real-example-smartleasing-22000-cheaper/#novated-lease-australia-car-only']],
};

const block = /<!-- provider-related:begin -->\n[\s\S]*?<!-- provider-related:end -->\n\n?/;
let count = 0;
for (const { id, label } of guides.providers) {
  const article = path.join(docs, `start-here/how-to-read-${id}-quote.md`);
  const oldText = readFileSync(article, 'utf8');
  const clean = oldText.replace(block, '');
  const items = [];
  const r = rates[id];
  if (r) {
    items.push(`- **Rates:** ${r.n} of the ${total} quotes in the [rate study](${STUDY}#by-provider) were from ${label}, with a median effective interest rate of ${r.med} (all providers: ${overall}). Check yours with the [quote lookup](/tools/quote-lookup/).`);
  } else {
    items.push(`- **Rates:** compare your quote with ${total} real quotes in the [rate study](${STUDY}) and the [quote lookup](/tools/quote-lookup/).`);
  }
  for (const [text, href] of EXTRA[id] ?? []) items.push(`- [${text}](${href})`);
  if (REVIEWED.has(id)) items.push(`- ${label}'s online calculator is one of the [20 novated lease calculators reviewed](/start-here/calculator-comparison/).`);
  items.push('- [How to read a novated lease quote](/start-here/how-to-read-a-novated-lease-quote/): what each line means, for any provider.');
  items.push('- [How to use the calculator](/start-here/use-nl-calculator/)');
  const section = `<!-- provider-related:begin -->\n## Related on this site\n\n${items.join('\n')}\n<!-- provider-related:end -->\n\n`;
  const at = clean.search(/^\[Open Guided mode/m);
  if (at < 0) throw new Error(`No closing links line in ${article}`);
  const next = clean.slice(0, at) + section + clean.slice(at);
  if (next !== oldText) writeFileSync(article, next);
  count++;
}
console.log(`Synced related links for ${count} provider articles (${Object.keys(rates).length} with rate-study rows)`);
