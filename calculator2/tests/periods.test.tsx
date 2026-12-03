import { afterEach, describe, expect, test } from "vitest";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { fortnightlyLeaseFromEffectiveAnnualRate } from "@engine/effectiveinterest";
import App from "../src/App";
import { diagnosePayment } from "../src/guided/checks";
import { annualOf, emptyDraft, luxAdjPerFn, paymentPerFn, toPerFn, type GuidedDraft, type Money } from "../src/guided/draft";

afterEach(() => {
  cleanup();
  window.localStorage.clear();
});

const m = (text: string): Money => ({ text, none: false, estimated: false });

// Weekly-pay quotes (SG Fleet, LeaseLab) and annual-only payments (Remunerator) seen in Nov 2026.
describe("weekly and yearly amounts", () => {
  test("convert to per fortnight", () => {
    expect(toPerFn(300, "perWeek")).toBe(600);
    expect(toPerFn(600, "perFn")).toBe(600);
    expect(toPerFn(1300, "perMonth")).toBe(600);
    expect(toPerFn(15600, "perYear")).toBe(600);
  });

  test("a weekly or yearly payment reaches the engine per fortnight", () => {
    const d = emptyDraft();
    d.payment = m("341.21");
    d.paymentBasis = "exGst";
    d.paymentPeriod = "perWeek";
    expect(paymentPerFn(d)).toBeCloseTo(682.42, 2);
    d.payment = m("16056");
    d.paymentPeriod = "perYear";
    expect(paymentPerFn(d)).toBeCloseTo(16056 / 26, 2);
  });

  test("the luxury adjustment follows the payment's period", () => {
    const d: GuidedDraft = { ...emptyDraft(), baseValue: m("85000"), driveaway: m("90000"), luxAdj: m("7.48") };
    d.paymentPeriod = "perWeek";
    expect(luxAdjPerFn(d)).toBeCloseTo(14.96, 2);
  });

  test("Autopia's annual adjustment converts to a fortnightly engine amount; older entries retain their period", () => {
    const d = { ...emptyDraft(), provider: "autopia" as const, baseValue: m("76583"), luxAdj: m("412.51"), paymentPeriod: "perMonth" as const };
    expect(luxAdjPerFn(d)).toBeCloseTo(412.51 * 12 / 26, 6); // saved before a separate period existed
    d.luxAdjPeriod = "perYear";
    expect(luxAdjPerFn(d)).toBeCloseTo(412.51 / 26, 6);
  });

  test("weekly running costs are ×52 a year", () => {
    const d = { ...emptyDraft(), runningPeriod: "perWeek" as const };
    expect(annualOf(d, m("17.06"))).toBeCloseTo(887.12, 2);
  });
});

describe("period slips", () => {
  const a = { financedExGst: 47636, residualExGst: 13400, leaseYears: 5, deferMonths: 2 };
  const fn = fortnightlyLeaseFromEffectiveAnnualRate({
    financedAmountExGst: a.financedExGst,
    residualValueExGst: a.residualExGst,
    leaseYears: 5,
    deferMonths: 2,
    effectiveAnnualRate: 0.08,
  });

  test("a weekly figure entered as fortnightly is spotted", () => {
    const diag = diagnosePayment(a, fn / 2, "perFn", "exGst");
    const f = diag.findings.find((x) => x.code === "payment_wrong_period");
    expect(f?.message).toMatch(/a weekly amount/);
  });

  test("a fortnightly figure entered as weekly is spotted", () => {
    const diag = diagnosePayment(a, fn, "perWeek", "exGst");
    expect(diag.findings.find((x) => x.code === "payment_wrong_period")?.message).toMatch(/a fortnightly amount/);
  });

  test("a monthly figure entered as fortnightly still suggests monthly first", () => {
    const diag = diagnosePayment(a, (fn * 26) / 12, "perFn", "exGst");
    expect(diag.findings.find((x) => x.code === "payment_wrong_period")?.message).toMatch(/a monthly amount/);
  });

  test("a weekly payment at a normal rate needs no warning", () => {
    const diag = diagnosePayment(a, fn / 2, "perWeek", "exGst");
    expect(diag.rate).toBeCloseTo(0.08, 3);
    expect(diag.findings.filter((x) => x.level === "warn" || x.level === "error")).toEqual([]);
  });
});

describe("Guided payment and running-cost screens", () => {
  function on(step: "payment" | "running", d: GuidedDraft) {
    window.localStorage.setItem(
      "nlc2-guided-draft-v3",
      JSON.stringify({ draft: d, step, visited: ["intro", "car", "compare", "price", "lease", "payment", "running"] }),
    );
    render(<App />);
  }

  test("offer Week and Year for the payment, and Per week for running costs", () => {
    const d = { ...emptyDraft(), hasQuote: true, vehicleType: "EV" as const, vehicleCondition: "New" as const };
    on("payment", d);
    expect(screen.getByText("How does your quote show the payment?")).toBeTruthy();
    expect(screen.getByRole("button", { name: /^Per week/ })).toBeTruthy();
    expect(screen.getByRole("button", { name: /^Per year \(total\)/ })).toBeTruthy();
    cleanup();
    window.localStorage.clear();
    on("running", d);
    expect(screen.getByRole("button", { name: /^Per week/ })).toBeTruthy();
  });

  test("Autopia asks for the annual luxury figure as printed", () => {
    const d = { ...emptyDraft(), hasQuote: true, provider: "autopia" as const,
      vehicleType: "EV" as const, vehicleCondition: "New" as const,
      baseValue: m("76583"), paymentPeriod: "perMonth" as const };
    on("payment", d);
    expect(screen.getByText("Luxury vehicle adjustment (per year)")).toBeTruthy();
    expect(screen.getByText(/Enter “luxury non-deductible” from the ANNUAL column as printed/)).toBeTruthy();
    const input = screen.getByLabelText(/Luxury vehicle adjustment \(per year\)/);
    fireEvent.change(input, { target: { value: "412.51" } });
    const saved = JSON.parse(window.localStorage.getItem("nlc2-guided-draft-v3")!).draft as GuidedDraft;
    expect(saved.luxAdj.text).toBe("412.51");
    expect(saved.luxAdjPeriod).toBe("perYear");
    expect(luxAdjPerFn(saved)).toBeCloseTo(412.51 / 26, 6);
  });

  test("switching running costs from fortnightly to weekly halves what's typed", () => {
    const d = { ...emptyDraft(), hasQuote: true, vehicleType: "EV" as const, vehicleCondition: "New" as const, runningPeriod: "perFn" as const, service: m("40") };
    on("running", d);
    fireEvent.click(screen.getByRole("button", { name: /^Per week/ }));
    expect(screen.getByDisplayValue("20")).toBeTruthy();
  });
});

describe("FleetPartners finance rental is each actual payment (rate study, 2026-12-03)", () => {
  const fp = (over: Partial<GuidedDraft>): GuidedDraft => ({
    ...emptyDraft(), provider: "fleetpartners", leaseYears: 2, monthsDeferred: 2, monthsDeferredUnsure: false,
    payment: { text: "1476.97", none: false, estimated: false } as Money, paymentPeriod: "perMonth", paymentBasis: "exGst", ...over,
  });
  test("“Based on 22 months” on a 24-month lease: spread over the term as 22/24 of the monthly figure", () => {
    expect(paymentPerFn(fp({}))).toBeCloseTo((1476.97 * 12 / 26) * 22 / 24, 2);
  });
  test("no change when unsure, at 0 months, or for another provider", () => {
    expect(paymentPerFn(fp({ monthsDeferredUnsure: true }))).toBeCloseTo(1476.97 * 12 / 26, 2);
    expect(paymentPerFn(fp({ monthsDeferred: 0 }))).toBeCloseTo(1476.97 * 12 / 26, 2);
    expect(paymentPerFn(fp({ provider: "sgfleet" }))).toBeCloseTo(1476.97 * 12 / 26, 2);
  });
});
