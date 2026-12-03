import { useEffect, useState } from "react";

/**
 * "How does this rate compare with real quotes for a car like yours?" — one line under the
 * effective rate, linking to the quote lookup with the reader's car value and term filled in.
 *
 * Data: /data/rate-study-quotes.json, the same file the quote lookup page reads. It's written by
 * the rate study's export_lookup.py (private pipeline) on every rebuild. Matching follows the
 * lookup page: same term, car value within 10%, widened to 20% when fewer than 8 quotes match.
 * Renders nothing until the file loads, if it fails to load, or when too few quotes match.
 */

type StudyRow = { t: number; v: number; r: number };
type StudyData = { n_study: number; rows: StudyRow[] };

export const RATE_STUDY_ARTICLE = "/costs-and-savings/novated-lease-interest-rates-reddit-quotes/";
export const QUOTE_LOOKUP = "/tools/quote-lookup/";
const DATA_URL = "/data/rate-study-quotes.json";
const MIN_MATCHES = 5;

let cache: Promise<StudyData | null> | null = null;
function loadStudy(): Promise<StudyData | null> {
  if (!cache) {
    cache = fetch(DATA_URL)
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => (d && Array.isArray(d.rows) ? (d as StudyData) : null))
      .catch(() => null);
  }
  return cache;
}

function useStudy(): StudyData | null {
  const [data, setData] = useState<StudyData | null>(null);
  useEffect(() => {
    let live = true;
    loadStudy().then((d) => live && setData(d));
    return () => {
      live = false;
    };
  }, []);
  return data;
}

export type RateMatch = { n: number; lower: number; median: number; band: number };

/** Quotes for the same term and a similar car value; null when there aren't enough to say anything. */
export function matchQuotes(rows: StudyRow[], value: number, termMonths: number, ratePct?: number | null): RateMatch | null {
  if (!(value > 0) || ![12, 24, 36, 48, 60].includes(termMonths)) return null;
  const pick = (band: number) => rows.filter((q) => q.t === termMonths && Math.abs(q.v - value) <= value * band);
  let band = 0.1;
  let m = pick(band);
  if (m.length < 8) {
    const m2 = pick(0.2);
    if (m2.length > m.length) {
      m = m2;
      band = 0.2;
    }
  }
  if (m.length < MIN_MATCHES) return null;
  const rates = m.map((q) => q.r).sort((a, b) => a - b);
  const mid = rates.length / 2;
  const median = rates.length % 2 ? rates[Math.floor(mid)] : (rates[mid - 1] + rates[mid]) / 2;
  // Rates in the file have two decimals; compare at that precision so "lower" means visibly lower.
  const mine = ratePct == null ? NaN : Math.round(ratePct * 100) / 100;
  return { n: m.length, lower: Number.isFinite(mine) ? rates.filter((r) => r < mine).length : 0, median, band };
}

function lookupHref(value: number, termMonths: number, ratePct: number | null) {
  // The reader's own rate is passed only when it was worked out from their quote, not the assumed default.
  return `${QUOTE_LOOKUP}?value=${Math.round(value)}&term=${termMonths}${ratePct != null ? `&rate=${ratePct.toFixed(2)}` : ""}`;
}

function carLabel(value: number, termMonths: number) {
  const k = Math.round(value / 1000);
  const yrs = termMonths / 12;
  return `a car of about $${k.toLocaleString("en-AU")}k over ${yrs} year${yrs === 1 ? "" : "s"}`;
}

/**
 * ratePct: the reader's effective rate as a percentage (e.g. 9.73). With `assumed`, the rate is the
 * calculator's default rather than the reader's quote, so the line gives the typical rate instead.
 */
export function RateComparison({
  ratePct,
  value,
  leaseYears,
  assumed = false,
  className,
  style,
}: {
  ratePct: number | null;
  value: number | null | undefined;
  leaseYears: number | null | undefined;
  assumed?: boolean;
  className?: string;
  style?: React.CSSProperties;
}) {
  const data = useStudy();
  if (!data || value == null || leaseYears == null || ratePct == null || !Number.isFinite(ratePct)) return null;
  const term = Math.round(leaseYears * 12);
  const m = matchQuotes(data.rows, value, term, ratePct);
  if (!m) return null;
  const href = lookupHref(value, term, assumed ? null : ratePct);
  const link = (
    <a href={href} target="_blank" rel="noopener">
      See them →
    </a>
  );
  const what = carLabel(value, term);
  return (
    <p className={className} style={style}>
      {m.n} real quotes posted online for {what}: {assumed ? null : <><strong>{m.lower === 0 ? "none" : m.lower}</strong> charged less than yours, and </>}half
      charged less than {m.median.toFixed(1)}%. {link}
    </p>
  );
}
