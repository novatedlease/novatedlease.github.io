import {
  effectiveAnnualRateFromFortnightlyLease,
  fortnightlyLeaseFromEffectiveAnnualRate,
} from "@engine/effectiveinterest";
import { moneyValue, type GuidedDraft, type Period } from "./draft";
import { DRIVEAWAY_TRAP_LABELS, providerLabel, type ProviderId } from "./providerGuide";
import { HIGH_RATE_WARN } from "../assumptions";

export type Level = "error" | "warn" | "info" | "ok";
export type Finding = {
  /** Stable id, used for analytics so we can see which mistakes readers actually make. */
  code: string;
  level: Level;
  message: string;
  link?: { href: string; label: string };
  /** A button that takes the reader back to the question that fixes this (a GuidedDraft key). */
  action?: { field: string; label: string };
};

const GST = 1.1;
const fmt = (n: number) => `$${Math.round(n).toLocaleString("en-AU")}`;

/** Below this, financed extras (a tint, say) are mentioned but don't earn an amber warning. */
const EXTRAS_WARN_AT = 1500;

/**
 * The quote finances more than the car and its fees (accessories, covers, other items). Interest is
 * paid on it for the whole lease, and the reader may not have meant to buy all of it.
 */
export function checkExtrasFinanced(extras: number, boughtAnyway = 0, where: "field" | "result" = "field"): Finding[] {
  if (extras < 100) return [];
  const split =
    boughtAnyway > 0
      ? ` ${fmt(boughtAnyway)} of it you would have bought anyway, so it counts against paying cash too. The other ${fmt(extras - boughtAnyway)} counts against the lease only.`
      : where === "field"
        ? " In the next question, we ask you to tell us the sum of components you would still have bought even if you bought the car in cash."
        : " It counts against the lease only. You can tell us, on the lease screen, the sum of components you would still have bought even if you bought the car in cash.";
  return [
    {
      code: "extras_financed",
      level: extras >= EXTRAS_WARN_AT ? "warn" : "info",
      message: `${fmt(extras)} of the amount financed is on top of the car, the fee and any brokerage: accessories, total loss benefit, lease protection insurance and so on. You pay interest on it for the whole lease, so check you asked for each item.${split}`,
    },
  ];
}

/**
 * Smart Leasing: the printed total amount financed is BELOW what the reader's car and fee come to. Smart's
 * total always covers the car and its fee, so the reader's figures overstate the amount financed and the
 * rate shown is too low. Usual causes: a drive-away price from elsewhere (Smart quotes don't print one)
 * that is higher than Smart used, or the documentation fee typed including GST. Reddit 1yf1nkg (Dec 2026):
 * a dealer drive-away $2,021 too high plus a $605 fee gave 7.4% for a quote at about 10.5%.
 */
export function checkFinancedBelowCarAndFees(
  printed: number | null,
  carAndFees: number | null,
  docFee: number | null,
  driveawayFromResidual: boolean,
): Finding[] {
  if (printed == null || carAndFees == null || !(printed > 0)) return [];
  const short = carAndFees - printed;
  // The whole gap is the GST on the fee (typically $40–$70, under the general threshold): say exactly that.
  const feeGst = !!docFee && docFee >= 220 && Math.abs(short - docFee / 11) < 5;
  if (short < 100 && !feeGst) return [];
  const cents = (n: number) => `$${n.toLocaleString("en-AU", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
  const lead = `Your quote's total amount financed (${cents(printed)}) is ${fmt(short)} less than the car and fee come to (${cents(carAndFees)}), so the rate shown is too low.`;
  if (feeGst && docFee)
    return [{ code: "financed_below_car", level: "warn", message: `${lead} That's the GST on your documentation fee: enter it without GST (${cents(docFee / GST)}).`, action: { field: "docFee", label: "Fix the documentation fee" } }];
  return [
    {
      code: "financed_below_car",
      level: "warn",
      message: driveawayFromResidual
        ? `${lead} Check that the documentation fee is without GST, and that the FBT base value matches your quote.`
        : `${lead} Your drive-away price may be higher than the one Smart used. Try working it out from the residual instead, and check that the documentation fee is without GST.`,
      action: driveawayFromResidual ? { field: "docFee", label: "Check the documentation fee" } : { field: "driveaway", label: "Work out the drive-away price" },
    },
  ];
}

/**
 * Smart Leasing: the amount financed sits above the car and fee, and the reader hasn't said how much of that is
 * Smart's brokerage. Brokerage is a cost of the finance; counting it as financed makes the rate look lower.
 */
export function checkBrokerageSplit(
  above: number,
  brokerageEntered: boolean,
  printed: number | null,
  carAndFees: number | null,
  where: "field" | "result" = "field",
): Finding[] {
  if (above < 100 || brokerageEntered || printed == null || carAndFees == null) return [];
  if (where === "result")
    return [
      {
        code: "brokerage_unknown",
        level: "warn",
        message: `Part of the ${fmt(above)} financed above the car and fee may be Smart's brokerage. We've counted all of it as financed, so the rate shown may be too low by up to about a point. Ask Smart to itemise it, then enter the brokerage on the lease screen.`,
        action: { field: "brokerage", label: "Enter the brokerage" },
      },
    ];
  const cents = (n: number) => `$${n.toLocaleString("en-AU", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
  return [
    {
      code: "brokerage_unknown",
      level: "warn",
      message:
        `Part of the ${fmt(above)} may be Smart's brokerage: a cost of the finance, not something you receive. On the quotes we've seen that state it, it ranged from a few hundred dollars to about $2,000. ` +
        "Until you know the split, we count all of it as financed, so the rate shown may be too low by up to about a point.\n\n" +
        `Ask Smart: “My quote's total amount financed is ${cents(printed)}, but the car and documentation fee, less the GST saving, come to ${cents(carAndFees)}. ` +
        `Please itemise the ${cents(printed - carAndFees)} difference: how much is financed extras, and which items, and how much is your brokerage?”\n\n` +
        "Then enter it in the brokerage box above.",
    },
  ];
}

/** Provider-specific checks supplement the generic findings after the reader enters a figure. */
export function checkProvider(d: GuidedDraft): Finding[] {
  const p = d.provider;
  if (!p || p === "other") return [];
  const out: Finding[] = [];
  if (p === "sgfleet" && d.paymentPeriod === "perMonth") {
    out.push({ code: "provider_monthly_payment", level: "warn", message: `${providerLabel(p)} may show a monthly lease rental paid fewer times than the lease has months. Check for the per-pay “Lease rental” and choose its period.` });
  }
  if (p === "remunerator" && moneyValue(d.payment) && d.paymentPeriod && d.paymentPeriod !== "perYear") {
    out.push({ code: "provider_yearly_payment", level: "warn", message: "On all 7 Remunerator quotes we checked, “Lease Payment” under “Annual Car Expenses” was a yearly total. Choose “Per year”." });
  }
  if (p === "leaselab" && d.paymentPeriod === "perMonth") {
    out.push({ code: "provider_weekly_payment", level: "warn", message: "The LeaseLab quotes we checked showed weekly or fortnightly amounts. Check the period beside your payment." });
  }
  const trap = DRIVEAWAY_TRAP_LABELS[p];
  if (trap && (moneyValue(d.driveaway) ?? 0) > 0 && (moneyValue(d.baseValue) ?? 0) > 0 && moneyValue(d.driveaway)! < moneyValue(d.baseValue)!) {
    // An error, like the generic "base value above drive-away" check it replaces on screen. Short,
    // because the amber drive-away pointer just below already explains it and has the picture.
    out.push({ code: "provider_driveaway_trap", level: "error", message: `This looks like “${trap.wrong}”. See the note below.` });
  }
  return out;
}

// ─── Price step ─────────────────────────────────────────────────────────────

export function checkPrices(
  base: number | null,
  driveaway: number | null,
): Finding[] {
  if (!base || !driveaway) return [];
  const out: Finding[] = [];
  const ratio = driveaway / base;
  if (ratio < 1) {
    out.push({
      code: "base_exceeds_driveaway",
      level: "error",
      message: `The FBT base value (${fmt(base)}) is higher than the drive-away price (${fmt(driveaway)}). Drive-away is the bigger number because it adds stamp duty, registration and CTP on top. Check you haven't swapped the two boxes.`,
    });
  } else if (ratio < 1.01) {
    out.push({
      code: "base_equals_driveaway",
      level: "warn",
      message:
        "These two figures are almost identical. Drive-away should be noticeably higher than the FBT base value because it adds stamp duty, registration and CTP. Did you type the same number twice?",
    });
  } else if (ratio > 1.2) {
    out.push({
      code: "base_looks_ex_gst",
      level: "warn",
      message: `Drive-away is ${Math.round((ratio - 1) * 100)}% above the FBT base value, which is more than usual. The FBT base value includes GST, so check you haven't entered the price before GST.`,
    });
  }
  return out;
}

/**
 * The GST credit on a car is capped ($6,334 in 2025–26, $6,353 now), so a credit x 11 at the cap
 * understates a dearer car. A base value that lands on 11 x either cap was probably worked out
 * that way (UX review 14 Nov 2026, item 23).
 */
export const GST_CREDIT_CAPS = [6334, 6353];

export function checkBaseValueAtCap(base: number | null): Finding[] {
  if (!base) return [];
  if (!GST_CREDIT_CAPS.some((cap) => Math.abs(base - cap * 11) <= 30)) return [];
  return [
    {
      code: "base_value_at_gst_cap",
      level: "warn",
      message:
        "This matches 11 × the maximum GST credit. If you worked it out that way, your car may cost more. Check for an FBT base value or price breakdown.",
    },
  ];
}

// ─── Lease step ─────────────────────────────────────────────────────────────

export function checkDocFee(fee: number | null): Finding[] {
  if (fee === null) return [];
  if (fee > 1500) {
    return [
      {
        code: "doc_fee_high",
        level: "warn",
        message: `${fmt(fee)} is a lot for a documentation fee, which is usually a few hundred dollars. Make sure this isn't the amount financed, a management fee, or an add-on.`,
      },
    ];
  }
  return [];
}

export function checkMarketValueEnd(opts: {
  value: number | null;
  driveaway: number | null;
  years: number | null;
}): Finding[] {
  const { value, driveaway, years } = opts;
  if (!value || !driveaway || !years) return [];
  if (value >= driveaway) {
    return [
      {
        code: "market_value_above_price",
        level: "error",
        message: `${fmt(value)} is not below the drive-away price of ${fmt(driveaway)}. This is what the car would be worth when the lease ends, which is less than you paid for it.`,
      },
    ];
  }
  const ratio = value / driveaway;
  if (ratio > 0.9 || ratio < 0.1) {
    return [
      {
        code: "market_value_implausible",
        level: "warn",
        message: `That is ${Math.round(ratio * 100)}% of the drive-away price after ${years} year${years > 1 ? "s" : ""}, which is an unusual amount of depreciation. Check it is the value at the end of the lease, not the amount you paid or still owe.`,
      },
    ];
  }
  return [];
}

export function checkResidual(opts: {
  entered: number | null;
  basis: "exGst" | "incGst" | "unknown" | null;
  expectedExGst: number | null;
}): Finding[] {
  const { entered, basis, expectedExGst } = opts;
  if (!entered || !expectedExGst || !basis || basis === "unknown") return [];
  const out: Finding[] = [];
  const exEntered = basis === "incGst" ? entered / GST : entered;
  const r = exEntered / expectedExGst;
  const expIncGst = expectedExGst * GST;

  if (basis === "exGst") {
    // Closer (in ratio terms) to the inc-GST figure than to the ex-GST one, and not wildly off.
    if (r > Math.sqrt(GST) && r < 1.2) {
      out.push({
        code: "residual_looks_inc_gst",
        level: "warn",
        message: `You said this is ex GST, but ${fmt(entered)} is much closer to the ATO figure including GST (about ${fmt(expIncGst)}) than excluding it (about ${fmt(expectedExGst)}). Quotes usually print the residual inc GST. Check the label, and switch to "inc GST" if that's what yours says.`,
      });
      return out;
    }
  } else if (r < 0.93 && r > 0.7) {
    out.push({
      code: "residual_looks_ex_gst",
      level: "warn",
      message: `You said this is inc GST, but ${fmt(entered)} is lower than we'd expect for an inc GST figure (about ${fmt(expIncGst)}). If your quote says "ex GST" or "plus GST", switch the selection above.`,
    });
    return out;
  }

  if (r < 0.7 || r > 1.3) {
    out.push({
      code: "residual_far_from_ato",
      level: "warn",
      message: `Leases normally use the ATO minimum residual for the term, which for this car works out to about ${fmt(expectedExGst)} ex GST (${fmt(expIncGst)} inc GST). Yours is quite different, so check the lease term and the figure you copied.`,
    });
  }
  return out;
}

// ─── Payment step ───────────────────────────────────────────────────────────

export type PaymentDiagnosis = {
  rate: number | null;
  status: "empty" | "tooLow" | "tooHigh" | "ok";
  findings: Finding[];
};

type PaymentArgs = {
  financedExGst: number;
  residualExGst: number;
  leaseYears: number;
  deferMonths: number;
};

const MIN_RATE = 0.001;
const MAX_RATE = 0.3;

function rateFor(
  a: PaymentArgs,
  perFn: number,
): { rate: number | null; status: "tooLow" | "tooHigh" | "ok" } {
  try {
    const base = {
      financedAmountExGst: a.financedExGst,
      residualValueExGst: a.residualExGst,
      leaseYears: a.leaseYears,
      deferMonths: a.deferMonths,
    };
    const minFn = fortnightlyLeaseFromEffectiveAnnualRate({
      ...base,
      effectiveAnnualRate: MIN_RATE,
    });
    const maxFn = fortnightlyLeaseFromEffectiveAnnualRate({
      ...base,
      effectiveAnnualRate: MAX_RATE,
    });
    if (perFn < minFn) return { rate: null, status: "tooLow" };
    if (perFn > maxFn) return { rate: null, status: "tooHigh" };
    const rate = effectiveAnnualRateFromFortnightlyLease({
      ...base,
      fortnightlyLeasePayment: perFn,
    });
    return { rate, status: "ok" };
  } catch {
    return { rate: null, status: "tooLow" };
  }
}

// Kept here rather than imported from draft.ts, which imports this file.
const PER_YEAR: Record<Period, number> = { perWeek: 52, perFn: 26, perMonth: 12, perYear: 1 };
const toPerFn = (v: number, p: Period) => (v * PER_YEAR[p]) / 26;
const PERIOD_ADJ: Record<Period, string> = { perWeek: "a weekly", perFn: "a fortnightly", perMonth: "a monthly", perYear: "a yearly" };
/** The periods a figure is most often mistaken for, most likely first. A yearly figure is hard to mistake. */
const LIKELY_PERIOD_SLIPS: Record<Period, Period[]> = {
  perWeek: ["perFn", "perMonth"],
  perFn: ["perMonth", "perWeek"],
  perMonth: ["perFn", "perWeek"],
  perYear: [],
};

const TYPICAL_LOW = 0.06;
const TYPICAL_HIGH = 0.14;
const pct = (r: number) => `${(r * 100).toFixed(1)}%`;

/**
 * Turns the payment into an effective interest rate and, when that rate is implausible, tests the
 * usual slips (the wrong period, e.g. monthly typed as fortnightly, or a GST-inclusive amount) to say what the
 * reader probably meant.
 */
export function diagnosePayment(
  a: PaymentArgs,
  typed: number | null,
  period: Period | null,
  basis: "exGst" | "incGst" | "unknown" | null = "exGst",
  opts: { financesExtras?: boolean } = {},
): PaymentDiagnosis {
  if (!typed || typed <= 0 || !period)
    return { rate: null, status: "empty", findings: [] };
  const incGst = basis === "incGst";
  // Per fortnight, ex GST, as the reader has labelled it.
  const perFn = toPerFn(typed, period) / (incGst ? GST : 1);
  const main = rateFor(a, perFn);
  const findings: Finding[] = [];

  const implausible =
    main.status !== "ok" ||
    (main.rate !== null && (main.rate < TYPICAL_LOW || main.rate > 0.15));
  if (implausible) {
    // What the typed figure would be per fortnight (ex GST) if the reader picked the wrong period.
    const others = LIKELY_PERIOD_SLIPS[period].map((p) => ({
      label: `${PERIOD_ADJ[p]} amount`,
      perFn: toPerFn(typed, p) / (incGst ? GST : 1),
    }));
    // The other GST reading: inc GST typed as ex (or unlabelled), or ex GST typed as inc.
    const gstFlip = incGst ? GST : 1 / GST;
    const otherGst = incGst ? "ex GST" : "inc GST";
    const tries: { label: string; code: string; perFn: number }[] = [
      ...others.map((o) => ({ label: o.label, code: "payment_wrong_period", perFn: o.perFn })),
      {
        label: otherGst,
        code: incGst ? "payment_looks_ex_gst" : "payment_looks_inc_gst",
        perFn: perFn * gstFlip,
      },
      ...others.map((o) => ({
        label: `${o.label} and ${otherGst}`,
        code: incGst ? "payment_wrong_period_ex_gst" : "payment_wrong_period_inc_gst",
        perFn: o.perFn * gstFlip,
      })),
    ];
    // Where the quote finances extras (Smart Leasing), a high rate usually means a bigger amount
    // financed than we assumed, so the GST flip would point the wrong way.
    const extrasLikely = opts.financesExtras && main.status === "ok" && main.rate! > 0.12;
    for (const t of tries) {
      if (extrasLikely && t.code.startsWith("payment_looks_")) continue;
      const alt = rateFor(a, t.perFn);
      if (
        alt.rate !== null &&
        alt.rate >= TYPICAL_LOW &&
        alt.rate <= TYPICAL_HIGH
      ) {
        findings.push({
          code: t.code,
          level: main.status === "ok" ? "warn" : "error",
          message:
            main.status === "ok"
              ? `Entered as you've told us, this implies a ${pct(main.rate!)} effective rate, which is unusual. If your quote figure is actually ${t.label}, the rate would be a more typical ${pct(alt.rate)}. Please check the label on your quote.`
              : `This payment is outside any plausible range for this car. If the figure on your quote is actually ${t.label}, the rate would be a typical ${pct(alt.rate)}. Please check the label and the period and GST selections above.`,
        });
        break;
      }
    }
  }

  if (main.status === "tooLow") {
    if (findings.length === 0) {
      findings.push({
        code: "payment_too_low",
        level: "error",
        message:
          "This payment is too low to be a real lease for this car and residual (it would need an interest rate below 0.1%). It may be only part of the payment, or the price, term or residual above may be off.",
      });
    }
    return { rate: null, status: "tooLow", findings };
  }
  if (main.status === "tooHigh") {
    if (findings.length === 0) {
      findings.push({
        code: "payment_too_high",
        level: "error",
        message:
          "This payment is too high to be a real lease for this car and residual (it would need an interest rate above 30%). A common cause is typing the total package, which includes running costs, instead of the vehicle finance part only.",
      });
    }
    return { rate: null, status: "tooHigh", findings };
  }

  const rate = main.rate!;
  if (opts.financesExtras && rate > 0.12) {
    findings.push({
      code: "rate_high_extras_financed",
      level: "warn",
      message: `This implies an effective rate of ${pct(rate)}. Smart Leasing quotes often finance extras on top of the car, so the rate may look higher than it is.`,
      action: { field: "amountFinanced", label: "Enter the total amount financed" },
    });
    return { rate, status: "ok", findings };
  }
  if (findings.length === 0) {
    if (rate < TYPICAL_LOW) {
      findings.push({
        code: "rate_unusually_low",
        level: "warn",
        message: `This implies an effective interest rate of ${pct(rate)}, which is lower than we'd expect. The lowest we have seen on a real novated lease is about 6%. Check the residual, the term and that the payment is the full finance portion.`,
      });
    } else if (rate > HIGH_RATE_WARN) {
      findings.push({
        code: "rate_high",
        level: "info",
        message: `This implies an effective interest rate of ${pct(rate)}. That's on the high side. A self-managed (BYO) novated lease from another financier often costs less.`,
        link: {
          href: "/tools/byo-employer-check/",
          label: "Check if your employer supports BYO",
        },
      });
    } else {
      findings.push({
        code: "rate_typical",
        level: "ok",
        message: `This implies an effective interest rate of ${pct(rate)}, within the range we commonly see in novated lease quotes.`,
      });
    }
  }
  return { rate, status: "ok", findings };
}

// ─── Running costs & you ────────────────────────────────────────────────────

export function checkAnnualCost(
  label: string,
  value: number | null,
  typical: number | null,
  /** The box only takes a yearly figure (the current car), so the slip is a monthly or fortnightly amount. */
  opts: { yearlyBox?: boolean; skipLow?: boolean } = {},
): Finding[] {
  if (value === null || value === 0 || !typical) return [];
  if (opts.yearlyBox) {
    if (!opts.skipLow && value < typical * 0.25)
      return [
        {
          code: `${label}_low`,
          level: "warn",
          message: `${fmt(value)} a year looks low (typical is around ${fmt(typical)}). This box takes a yearly figure, so check it isn't a monthly or fortnightly amount.`,
        },
      ];
    if (value > typical * 3)
      return [
        {
          code: `${label}_high`,
          level: "warn",
          message: `${fmt(value)} a year looks high (typical is around ${fmt(typical)}). Check the amount and that it isn't a total over several years.`,
        },
      ];
    return [];
  }
  if (!opts.skipLow && value < typical * 0.25) {
    return [
      {
        code: `${label}_low`,
        level: "warn",
        message: `Over a full year that comes to ${fmt(value)}, which looks low (typical is around ${fmt(typical)}). Check the amount and that you picked the right period (fortnightly, monthly or yearly) above.`,
      },
    ];
  }
  if (value > typical * 3) {
    return [
      {
        code: `${label}_high`,
        level: "warn",
        message: `Over a full year that comes to ${fmt(value)}, which looks high (typical is around ${fmt(typical)}). Check the amount, that it isn't a multi-year total, and that you picked the right period (fortnightly, monthly or yearly) above.`,
      },
    ];
  }
  return [];
}

/** A quote budget is worth comparing when it is well above the same car's rough insurance estimate. */
export function checkInsuranceCost(
  value: number | null,
  typical: number | null,
  provider: ProviderId | null,
): Finding[] {
  const periodCheck = checkAnnualCost("insurance", value, typical);
  if (value === null || !typical || value < typical * 1.3 || value - typical < 500)
    return periodCheck;
  return [{
    code: "insurance_high_compare",
    level: "warn",
    message: `About ${fmt(value)} a year is above our rough ${fmt(typical)} estimate. Check the period, cover and excess, then compare comprehensive quotes. If this is provider-arranged cover, ask about using your own insurer; the policy must meet your lease terms.`,
    link: provider === "easi"
      ? { href: "https://support.easifleet.com.au/self-insurance-policy", label: "Easi's own-insurance process" }
      : { href: "https://www.afia.asn.au/finance-code/schedule-2-novated-leasing", label: "Insurance choice in novated leases" },
  }];
}

/** Compare the combined budget with the combined typical amount, then point at the line driving it. */
export function checkServiceAndTyres(
  service: number | null,
  tyres: number | null,
  typical: number | null,
): { service: Finding[]; tyres: Finding[] } {
  const empty = { service: [], tyres: [] };
  if (service === null) return empty;
  const tyreAmount = tyres ?? 0;
  const total = service + tyreAmount;
  const finding = checkAnnualCost("service", total, typical)[0];
  if (!finding || !typical || tyreAmount === 0) return { service: finding ? [finding] : [], tyres: [] };
  const high = finding.code === "service_high";
  const message = `Servicing and tyres together come to ${fmt(total)} a year (${fmt(service)} maintenance + ${fmt(tyreAmount)} tyres), which looks ${high ? "high" : "low"} against about ${fmt(typical)} typically. Check the amounts and the period selected above.`;
  const target = high && tyreAmount > service ? "tyres" : "service";
  return {
    service: target === "service" ? [{ ...finding, message }] : [],
    tyres: target === "tyres" ? [{ ...finding, code: "tyres_high", message }] : [],
  };
}

export function checkMileage(km: number | null): Finding[] {
  if (km === null || km === 0) return [];
  if (km < 3000) {
    return [
      {
        code: "km_low",
        level: "warn",
        message: `${km.toLocaleString("en-AU")} km a year is very low. Typical Australian driving is 10,000 to 15,000 km.`,
      },
    ];
  }
  if (km > 40000) {
    return [
      {
        code: "km_high",
        level: "warn",
        message: `${km.toLocaleString("en-AU")} km a year is very high. Check it's per year, not the lease total.`,
      },
    ];
  }
  return [];
}

export function checkIncome(income: number | null): Finding[] {
  if (income === null || income === 0) return [];
  if (income < 25000) {
    return [
      {
        code: "income_low",
        level: "warn",
        message: `${fmt(income)} looks low for an annual income. Enter the yearly amount, not a weekly, fortnightly or monthly pay.`,
      },
    ];
  }
  if (income > 1000000) {
    return [
      {
        code: "income_high",
        level: "warn",
        message: `${fmt(income)} looks very high. Check for an extra zero.`,
      },
    ];
  }
  return [];
}

export function checkRate(
  label: string,
  ratePct: number | null,
  max: number,
): Finding[] {
  if (ratePct === null || ratePct === 0) return [];
  if (ratePct > max) {
    return [
      {
        code: `${label}_rate_high`,
        level: "warn",
        message: `${ratePct}% is higher than expected. Enter the rate as a percentage, for example 6.1 for 6.1%.`,
      },
    ];
  }
  return [];
}

// ─── Your alternatives step (UX review 14 Nov 2026, item 4) ─────────────────

/** Car loans run from 0% (subvention deals such as 0.9 or 1.99) up to about 25% a year; above that, the rate was probably mistyped. */
export function checkLoanRate(ratePct: number | null): Finding[] {
  if (ratePct === null || ratePct === 0) return [];
  if (ratePct > 25) return checkRate("loan", ratePct, 25);
  return [];
}

/** A one-off establishment fee typed as the monthly fee is counted every month of the loan. */
export function checkLoanFee(fee: number | null): Finding[] {
  if (!fee || fee <= 30) return [];
  return [
    {
      code: "loan_fee_high",
      level: "warn",
      message: `${fmt(fee)} a month is high for an account fee. Most loans charge $0–$15. Is this the one-off establishment fee?`,
    },
  ];
}

/** The current car's yearly costs together: over about $15,000 usually means a total over several years. */
export function checkCurrentCarTotal(yearly: number | null): Finding[] {
  if (!yearly || yearly <= 15000) return [];
  return [
    {
      code: "current_running_high",
      level: "warn",
      message: `Your current car's costs add up to ${fmt(yearly)} a year, which is a lot for one car. Check each is a yearly figure, not a total over several years.`,
    },
  ];
}

/**
 * A $0 EV charging budget: the reader pays all their charging from after-tax pay, when the ATO's
 * 5.47c/km home-charging shortcut lets them claim at least that much through the lease, whatever
 * their real cost (owner request, 15 Nov 2026).
 */
export function checkChargingBudget(typedAnnual: number | null, shortcutAnnual: number | null): Finding[] {
  // More than 10% under the 5.47c figure: rounding and per-pay conversion never get exactly there.
  if (typedAnnual !== null && typedAnnual > 0 && shortcutAnnual && typedAnnual < shortcutAnnual * 0.9)
    return [
      {
        code: "charging_budget_low",
        level: "warn",
        message: `Your charging budget is below the ATO's 5.47c per km (about ${fmt(shortcutAnnual)} a year at your kilometres). Ask to raise it: claiming the full 5.47c comes out ahead. If your quote assumes fewer kilometres than you entered, check that first.`,
        link: { href: "/running-costs/ev-home-charging-shortcut/", label: "How the 5.47c shortcut works" },
      },
    ];
  if (typedAnnual !== 0) return [];
  return [
    {
      code: "charging_budget_zero",
      level: "warn",
      message: `A $0 charging budget is a net loss: you'd pay all your charging from after-tax pay. Claiming at least the ATO's 5.47c per km${shortcutAnnual ? ` (about ${fmt(shortcutAnnual)} a year at your kilometres)` : ""} comes out ahead, even if your real cost is lower.`,
      link: { href: "/running-costs/ev-home-charging-shortcut/", label: "How the 5.47c shortcut works" },
    },
  ];
}

export function checkChargingRate(perKwh: number | null): Finding[] {
  if (perKwh === null || perKwh === 0) return [];
  if (perKwh >= 1) {
    return [
      {
        code: "charging_rate_cents",
        level: "warn",
        message: `$${perKwh} per kWh is unrealistic: charging costs well under $1 per kWh. Enter dollars, not cents, for example 0.30 for 30c per kWh.`,
      },
    ];
  }
  return [];
}

// ─── Estimate path, Smart Leasing / MillarX, current car ────────────────────

export function checkEvThresholdEstimate(
  near: { base: number; threshold: number; kind: "lct" | "cap" } | null,
): Finding[] {
  if (!near) return [];
  const what =
    near.kind === "lct"
      ? `the ${fmt(near.threshold)} Luxury Car Tax threshold for electric cars, above which the FBT exemption doesn't apply`
      : `the ${fmt(near.threshold)} cap for a full FBT exemption on leases starting from 1 April 2027`;
  return [
    {
      code: "ev_threshold_estimate",
      level: "warn",
      message: `We estimate the car's FBT base value at about ${fmt(near.base)} (drive-away ÷ 1.08), which is close to ${what}. Which side the real figure lands on changes the result a lot, so check the car's actual price before relying on this estimate.`,
    },
  ];
}

export function checkPaymentCorrected(opts: {
  smartMillarx: boolean | null;
  corrected: boolean;
  typed: number | null;
}): Finding[] {
  if (!opts.smartMillarx || opts.corrected || !opts.typed) return [];
  return [
    {
      code: "payment_not_corrected",
      level: "warn",
      message:
        "You said your lease is with Smart Leasing or MillarX, but this figure was typed rather than run through the correction tool above. Their quoted payment includes a budget buffer, so used as is it overstates the finance cost. Open the correction tool, unless you have already corrected it yourself.",
    },
  ];
}

/** Catches a dropped or extra zero in today's value of the reader's current car. */
export function checkCurrentCarValueNow(now: number | null, newCarDriveaway: number | null): Finding[] {
  if (!now) return [];
  if (now < 1000)
    return [
      {
        code: "current_value_now_low",
        level: "warn",
        message: `${fmt(now)} is very low for a car's resale value. Check for a missing zero. If the car really is worth that little, that's fine.`,
      },
    ];
  if (newCarDriveaway && now > newCarDriveaway * 1.5)
    return [
      {
        code: "current_value_now_high",
        level: "warn",
        message: `${fmt(now)} is well above the new car's drive-away price of ${fmt(newCarDriveaway)}. Check for an extra zero.`,
      },
    ];
  return [];
}

export function checkCurrentCarValueEnd(opts: {
  now: number | null;
  end: number | null;
  years: number | null;
}): Finding[] {
  const { now, end, years } = opts;
  if (!now || !end || !years) return [];
  if (end >= now) {
    return [
      {
        code: "current_value_end_not_lower",
        level: "error",
        message: `${fmt(end)} isn't below today's value of ${fmt(now)}. Cars lose value over time, so check the two boxes haven't been swapped.`,
      },
    ];
  }
  return [];
}
