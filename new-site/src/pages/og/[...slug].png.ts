import type { APIRoute, GetStaticPaths } from 'astro';
import { getCollection } from 'astro:content';
import satori from 'satori';
import sharp from 'sharp';
import { readFileSync } from 'fs';
import { resolve } from 'path';

export const prerender = true;

// Module-level caches so fonts and logo are loaded once across all pages
let fontCache: { bold: ArrayBuffer; regular: ArrayBuffer } | null = null;
let logoCache: string | null = null;

async function getFonts() {
  if (!fontCache) {
    const [bold, regular] = await Promise.all([
      fetch('https://cdn.jsdelivr.net/npm/@fontsource/inter@5.0.16/files/inter-latin-700-normal.woff').then(r => r.arrayBuffer()),
      fetch('https://cdn.jsdelivr.net/npm/@fontsource/inter@5.0.16/files/inter-latin-400-normal.woff').then(r => r.arrayBuffer()),
    ]);
    fontCache = { bold, regular };
  }
  return fontCache;
}

function getLogo() {
  if (!logoCache) {
    // White mark on transparent (484×222 aspect), rendered from logo.svg
    const logoPath = resolve(process.cwd(), 'public/assets/images/logo-mark.png');
    logoCache = `data:image/png;base64,${readFileSync(logoPath).toString('base64')}`;
  }
  return logoCache;
}

const skipIds = new Set(['index', 'calculator/index', 'tools/byo-employer-check']);

export const getStaticPaths: GetStaticPaths = async () => {
  const entries = await getCollection('docs');

  return entries
    .filter(entry => !skipIds.has(entry.id))
    .map(entry => {
      let urlSlug = entry.id;
      if (urlSlug.endsWith('/index')) {
        urlSlug = urlSlug.slice(0, -6);
      }

      const h1Match = entry.body?.match(/^#\s+(.+)$/m);
      const title = entry.data.title
        || (h1Match ? h1Match[1].replace(/[`*_[\]()]/g, '').trim() : 'Novated Lease Guide');

      return {
        params: { slug: urlSlug },
        props: { title, slug: urlSlug },
      };
    })
    // The quote lookup is an Astro page, not an article, but gets its own card here.
    .concat([{ params: { slug: QUOTE_LOOKUP }, props: { title: 'Quote lookup', slug: QUOTE_LOOKUP } }]);
};

const RATE_STUDY = 'costs-and-savings/novated-lease-interest-rates-reddit-quotes';
const QUOTE_LOOKUP = 'tools/quote-lookup';

/**
 * The rate study's share card: headline, three figures and a small histogram, all from the published quote data
 * (public/data/rate-study-quotes.json, the file the quote lookup reads), so the card stays in step with every rebuild.
 */
function rateStudyCard(logoBase64: string, lookup = false) {
  const data = JSON.parse(readFileSync(resolve(process.cwd(), 'public/data/rate-study-quotes.json'), 'utf8')) as { n_study: number; head?: { median: number; below7_pct: number; below8_pct?: number; over12_pct?: number }; rows: { r: number }[] };
  const rates = data.rows.map((q) => q.r).sort((a, b) => a - b);
  const n = rates.length;
  // Headline figures come from the export, worked out on unrounded rates, so they match the article exactly.
  const median = data.head?.median ?? (n % 2 ? rates[(n - 1) / 2] : (rates[n / 2 - 1] + rates[n / 2]) / 2);
  const below8 = data.head?.below8_pct ?? Math.round((100 * rates.filter((r) => r < 8).length) / n);
  const over12 = data.head?.over12_pct ?? Math.round((100 * rates.filter((r) => r >= 12).length) / n);
  const LO = 5, HI = 20, STEP = 0.5, NB = (HI - LO) / STEP;
  const bins = new Array(NB).fill(0);
  for (const r of rates) bins[Math.min(NB - 1, Math.max(0, Math.floor((r - LO) / STEP)))]++;
  const top = Math.max(...bins);
  const medBin = Math.floor((median - LO) / STEP);
  const chip = (big: string, small: string) => ({
    type: 'div',
    props: {
      style: { display: 'flex', flexDirection: 'column', padding: '8px 20px', borderRadius: '12px', backgroundColor: 'rgba(255,255,255,0.08)', border: '1px solid rgba(255,255,255,0.14)' },
      children: [
        { type: 'span', props: { style: { color: '#ffffff', fontSize: '36px', fontWeight: 700, letterSpacing: '-0.02em' }, children: big } },
        { type: 'span', props: { style: { color: 'rgba(255,255,255,0.7)', fontSize: '18px', fontWeight: 400 }, children: small } },
      ],
    },
  });
  return {
    type: 'div',
    props: {
      style: { width: '1200px', height: '630px', backgroundImage: 'linear-gradient(135deg, #1e3a5c 0%, #0d1b2e 60%, #111827 100%)', display: 'flex', flexDirection: 'column', fontFamily: 'Inter', position: 'relative', padding: '52px 64px', boxSizing: 'border-box' },
      children: [
        { type: 'div', props: { style: { position: 'absolute', top: '0', left: '0', right: '0', height: '5px', backgroundImage: 'linear-gradient(90deg, #3b82f6 0%, #06b6d4 50%, #10b981 100%)' } } },
        { type: 'div', props: { style: { display: 'flex', alignItems: 'center', gap: '16px' }, children: [
          { type: 'img', props: { src: logoBase64, width: 96, height: 44 } },
          { type: 'span', props: { style: { color: 'rgba(255,255,255,0.9)', fontSize: '26px', fontWeight: 700 }, children: 'Novated Lease Guide' } },
        ] } },
        { type: 'div', props: { style: { display: 'flex', flexDirection: 'column', marginTop: '26px' }, children: [
          { type: 'span', props: { style: { color: '#ffffff', fontSize: '50px', fontWeight: 700, letterSpacing: '-0.025em', lineHeight: 1.1 }, children: lookup ? 'Is your novated lease rate a good one?' : 'What are novated leases really charging?' } },
          { type: 'span', props: { style: { color: 'rgba(255,255,255,0.72)', fontSize: '24px', fontWeight: 400, marginTop: '10px' }, children: lookup ? `Compare it with real quotes for a car and lease term like yours (${n.toLocaleString('en-AU')} quotes)` : `${n.toLocaleString('en-AU')} real quotes from r/NovatedLeasingAU, each rate worked out the same way` } },
        ] } },
        { type: 'div', props: { style: { display: 'flex', flex: 1, alignItems: 'flex-end', gap: '40px', marginTop: '24px' }, children: [
          { type: 'div', props: { style: { display: 'flex', flexDirection: 'column', gap: '10px', width: '330px' }, children: [
            chip(`${median.toFixed(1)}%`, 'median effective rate'),
            chip(`${below8}%`, 'of quotes under 8%'),
            chip(`${over12}%`, 'at 12% or more'),
          ] } },
          { type: 'div', props: { style: { display: 'flex', flexDirection: 'column', flex: 1 }, children: [
            { type: 'div', props: { style: { display: 'flex', alignItems: 'flex-end', height: '210px', gap: '3px' }, children:
              bins.map((k, i) => ({ type: 'div', props: { style: { flex: 1, height: `${Math.max(2, (k / top) * 200)}px`, borderRadius: '3px 3px 0 0', backgroundColor: i === medBin ? '#5c9de0' : 'rgba(92,157,224,0.45)' } } })) } },
            { type: 'div', props: { style: { display: 'flex', justifyContent: 'space-between', marginTop: '8px', color: 'rgba(255,255,255,0.55)', fontSize: '18px' }, children: [
              { type: 'span', props: { children: '5%' } }, { type: 'span', props: { children: '10%' } }, { type: 'span', props: { children: '15%' } }, { type: 'span', props: { children: '20%+' } },
            ] } },
          ] } },
        ] } },
        { type: 'div', props: { style: { display: 'flex', justifyContent: 'space-between', marginTop: '18px', color: 'rgba(255,255,255,0.45)', fontSize: '18px' }, children: [
          { type: 'span', props: { children: lookup ? 'How the rates are spread · enter your car value, lease term and rate' : 'How the rates are spread' } }, { type: 'span', props: { children: 'novatedlease.guide' } },
        ] } },
      ],
    },
  };
}

export const GET: APIRoute = async ({ props }) => {
  const title = (props as { title: string }).title;
  const slug = (props as { slug?: string }).slug;
  const fonts = await getFonts();
  const logoBase64 = getLogo();
  if (slug === RATE_STUDY || slug === QUOTE_LOOKUP) {
    const svg = await satori(rateStudyCard(logoBase64, slug === QUOTE_LOOKUP) as Parameters<typeof satori>[0], {
      width: 1200, height: 630,
      fonts: [
        { name: 'Inter', data: fonts.bold, weight: 700, style: 'normal' },
        { name: 'Inter', data: fonts.regular, weight: 400, style: 'normal' },
      ],
    });
    return new Response(await sharp(Buffer.from(svg)).png().toBuffer(), { headers: { 'Content-Type': 'image/png' } });
  }

  const svg = await satori(
    {
      type: 'div',
      props: {
        style: {
          width: '1200px',
          height: '630px',
          backgroundImage: 'linear-gradient(135deg, #1e3a5c 0%, #0d1b2e 60%, #111827 100%)',
          display: 'flex',
          flexDirection: 'column',
          fontFamily: 'Inter',
          boxSizing: 'border-box',
          position: 'relative',
        },
        children: [
          // Accent bar at top
          {
            type: 'div',
            props: {
              style: {
                position: 'absolute',
                top: '0',
                left: '0',
                right: '0',
                height: '5px',
                backgroundImage: 'linear-gradient(90deg, #3b82f6 0%, #06b6d4 50%, #10b981 100%)',
              },
            },
          },
          // Large faded background logo watermark
          {
            type: 'img',
            props: {
              src: logoBase64,
              width: 560,
              height: 257,
              style: {
                position: 'absolute',
                right: '20px',
                bottom: '30px',
                opacity: 0.08,
              },
            },
          },
          // Main content area
          {
            type: 'div',
            props: {
              style: {
                display: 'flex',
                flexDirection: 'column',
                padding: '64px 72px',
                flex: 1,
              },
              children: [
                // Top: logo + site name
                {
                  type: 'div',
                  props: {
                    style: {
                      display: 'flex',
                      alignItems: 'center',
                      gap: '18px',
                    },
                    children: [
                      {
                        type: 'img',
                        props: {
                          src: logoBase64,
                          width: 120,
                          height: 55,
                        },
                      },
                      {
                        type: 'span',
                        props: {
                          style: {
                            color: 'rgba(255,255,255,0.95)',
                            fontSize: '32px',
                            fontWeight: 700,
                            letterSpacing: '-0.02em',
                          },
                          children: 'Novated Lease Guide',
                        },
                      },
                    ],
                  },
                },
                // Middle: article title
                {
                  type: 'div',
                  props: {
                    style: {
                      color: '#ffffff',
                      fontSize: '52px',
                      fontWeight: 700,
                      lineHeight: 1.2,
                      letterSpacing: '-0.025em',
                      flex: 1,
                      display: 'flex',
                      alignItems: 'center',
                      paddingTop: '28px',
                      paddingBottom: '28px',
                    },
                    children: title,
                  },
                },
                // Bottom: domain
                {
                  type: 'div',
                  props: {
                    style: {
                      color: 'rgba(255,255,255,0.38)',
                      fontSize: '20px',
                      fontWeight: 400,
                      letterSpacing: '0.01em',
                    },
                    children: 'novatedlease.guide',
                  },
                },
              ],
            },
          },
        ],
      },
    },
    {
      width: 1200,
      height: 630,
      fonts: [
        { name: 'Inter', data: fonts.bold, weight: 700, style: 'normal' },
        { name: 'Inter', data: fonts.regular, weight: 400, style: 'normal' },
      ],
    }
  );

  const png = await sharp(Buffer.from(svg)).png().toBuffer();

  return new Response(png, {
    headers: { 'Content-Type': 'image/png' },
  });
};
