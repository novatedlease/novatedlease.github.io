import { describe, expect, test } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";
import { fortnightlyLeaseFromEffectiveAnnualRate } from "@engine/effectiveinterest";
import { computeDerived } from "@engine/derived";
import { buildWorksheet130 } from "@engine/worksheet_130";
import {
  atoMinimumResidualExGst,
  buildInputs,
  emptyDraft,
  financedExGst,
  guessedResidualBasis,
  residualExGstEntered,
  missingForStep,
  moneyValue,
  parseAmount,
  amountProblem,
  estimateAssumptions,
  typicalMarketValueAtLeaseEnd,
  visibleSteps,
  financedInsuranceAmount,
  vehicleDriveawayCost,
  type GuidedDraft,
  type Money,
} from "../src/guided/draft";
import {
  checkAnnualCost,
  checkCurrentCarValueNow,
  checkMarketValueEnd,
  checkPrices,
  checkResidual,
  diagnosePayment,
} from "../src/guided/checks";
import { GuidedMode } from "../src/guided/GuidedMode";

const m = (text: string): Money => ({ text, none: false, estimated: false });
const none: Money = { text: "", none: true, estimated: false };

describe("financed first-year insurance", () => {
  test("RemServ summary total separates the premium without changing finance or car GST", () => {
    const summary = completeDraft(0.08);
    summary.provider = "remserv";
    summary.driveaway = m("48990");
    summary.remservPriceSource = "summaryTotal";
    summary.insuranceFinanced = "Yes";
    summary.financedInsurance = m("1486.74");
    const detailed = { ...summary, driveaway: m("47503.26"), remservPriceSource: "vehiclePurchase" as const };
    expect(vehicleDriveawayCost(summary)).toBeCloseTo(47503.26, 2);
    expect(financedExGst(summary)).toBeCloseTo(financedExGst(detailed)!, 2);
    expect(buildInputs(summary)!.driveawayCost).toBeCloseTo(buildInputs(detailed)!.driveawayCost, 2);
    expect(buildInputs(summary)!.leaseDocFee).toBeCloseTo(buildInputs(detailed)!.leaseDocFee, 2);
  });

  test.each(["maxxia", "oly", "remserv"] as const)("%s: renewal budget as printed, year one financed inc GST and counted once", (provider) => {
    // Use a common five-year example to verify the same one-off premium treatment.
    const d = completeDraft(0.08);
    d.provider = provider;
    if (provider === "remserv") d.remservPriceSource = "vehiclePurchase";
    d.insuranceFinanced = "Yes";
    d.financedInsurance = m("1691.71");
    d.insurance = m("1230.32");
    expect(financedInsuranceAmount(d)).toBe(1691.71);
    // The full premium, GST included, is in the amount financed: no GST credit is taken off it.
    expect(financedExGst(d)).toBeCloseTo(financedExGst({ ...d, insuranceFinanced: "No" })! + 1691.71, 6);
    const quotePayment = fortnightlyLeaseFromEffectiveAnnualRate({
      financedAmountExGst: financedExGst(d)!,
      residualValueExGst: residualExGstEntered(d)!,
      leaseYears: d.leaseYears!,
      deferMonths: d.monthsDeferred!,
      effectiveAnnualRate: 0.08,
    });
    expect(diagnosePayment({ financedExGst: financedExGst(d)!, residualExGst: residualExGstEntered(d)!, leaseYears: d.leaseYears!, deferMonths: d.monthsDeferred! }, quotePayment, "perFn").rate).toBeCloseTo(0.08, 3);

    const inputs = buildInputs(d)!;
    expect(inputs.leaseDocFee).toBeCloseTo(395, 6);
    expect(inputs.financedExtras).toBeCloseTo(1691.71, 6);
    // Engine figures are ex GST here: the financed year is $1,537.92; the full premium is the
    // renewal budget plus that year spread over the term.
    expect(inputs.insuranceFinancedFirstYear).toBeCloseTo(1691.71 / 1.1, 6);
    expect(inputs.insuranceAnnual).toBeCloseTo(1230.32 + 1691.71 / 1.1 / 5, 6);
    // The lease side's yearly insurance is back to the printed renewal budget...
    const noFinanced = buildInputs({ ...d, insuranceFinanced: "No" })!;
    expect(computeDerived(inputs).runningCostAnnual).toBeCloseTo(computeDerived(noFinanced).runningCostAnnual, 6);
    // ...while paying cash pays the full premium every year.
    const cash = buildWorksheet130({ inputs, scenario: "cash" });
    const cashNoFinanced = buildWorksheet130({ inputs: noFinanced, scenario: "cash" });
    const sum = (rows: { insurance: number }[]) => rows.reduce((t, r) => t + r.insurance, 0);
    expect(sum(cash)).toBeLessThan(sum(cashNoFinanced));
  });

  test("the answer is required for Maxxia, Oly and RemServ, and a premium is required after Yes", () => {
    const d = completeDraft();
    d.provider = "maxxia";
    expect(missingForStep("lease", d)).toContain("Is first-year insurance included in the amount financed?");
    d.insuranceFinanced = "Yes";
    expect(missingForStep("lease", d)).toContain("First-year insurance premium in the amount financed");
    d.financedInsurance = m("1600");
    expect(missingForStep("lease", d)).not.toContain("First-year insurance premium in the amount financed");
    d.provider = "remserv";
    expect(financedInsuranceAmount(d)).toBe(1600);
    d.provider = "other";
    expect(financedInsuranceAmount(d)).toBe(0);
    expect(missingForStep("lease", d)).not.toContain("Is first-year insurance included in the amount financed?");
  });
});

test("Alliance's ex-GST registration stays as printed beside inc-GST running costs", () => {
  const d = completeDraft();
  d.provider = "alliance";
  d.runningGstHeading = "incGst";
  d.runningGstCredit = "Yes";
  d.rego = m("900");
  d.insurance = m("1650");
  const inputs = buildInputs(d)!;
  expect(inputs.registrationAnnual).toBe(900);
  expect(inputs.insuranceAnnual).toBeCloseTo(1500, 6);
  expect(buildInputs({ ...d, provider: "other" })!.registrationAnnual).toBeCloseTo(900 / 1.1, 6);
});

test("RemServ's registration stays as printed beside inc-GST running costs", () => {
  const d = completeDraft();
  d.provider = "remserv";
  d.remservPriceSource = "vehiclePurchase";
  d.insuranceFinanced = "No";
  d.runningGstHeading = "incGst";
  d.runningGstCredit = "Yes";
  d.rego = m("900");
  d.insurance = m("1650");
  const inputs = buildInputs(d)!;
  expect(inputs.registrationAnnual).toBe(900);
  expect(inputs.insuranceAnnual).toBeCloseTo(1500, 6);
});

test("RemServ's summary-table insurance budget and financed first year reconcile", () => {
  const d = completeDraft();
  d.provider = "remserv";
  d.remservPriceSource = "vehiclePurchase";
  d.leaseYears = 3;
  d.insuranceFinanced = "Yes";
  d.financedInsurance = m("1486.74");
  d.insurance = m("38.12");
  d.runningPeriod = "perFn";
  d.runningGstHeading = "incGst";
  d.runningGstCredit = "Yes";
  const inputs = buildInputs(d)!;
  expect(inputs.insuranceFinancedFirstYear).toBeCloseTo(1486.74 / 1.1, 6);
  expect(inputs.insuranceAnnual).toBeCloseTo((38.12 * 26 + 1486.74 / 3) / 1.1, 6);
  expect(inputs.insuranceAnnual * 1.1).toBeCloseTo(1486.7, 0);
});

function pricedDraft(): GuidedDraft {
  const d = emptyDraft();
  d.vehicleType = "Non-EV";
  d.vehicleCondition = "New";
  d.leaseStartDate = "2026-11-20";
  d.baseValue = m("48,990");
  d.driveaway = m("52400");
  d.leaseYears = 5;
  d.monthsDeferred = 2;
  d.docFee = m("395");
  d.residualBasis = "exGst";
  return d;
}

/** Adds a complete keep-current-car comparison, the only case where the lease-end market value is asked. */
function withCurrentCar(d: GuidedDraft): GuidedDraft {
  d.compareCurrent = true;
  d.curValueNow = m("18000");
  d.curValueEnd = m("9000");
  d.curService = m("1100");
  d.curRego = m("800");
  d.curFuel = m("2200");
  d.curInsurance = m("1500");
  return d;
}

function completeDraft(rate = 0.08): GuidedDraft {
  const d = pricedDraft();
  const residual = atoMinimumResidualExGst(d)!;
  d.residual = m(String(Math.round(residual)));
  const fn = fortnightlyLeaseFromEffectiveAnnualRate({
    financedAmountExGst: financedExGst(d)!,
    residualValueExGst: Math.round(residual),
    leaseYears: 5,
    deferMonths: 2,
    effectiveAnnualRate: rate,
  });
  d.marketValueEnd = m("20000");
  d.smartMillarx = false;
  d.paymentPeriod = "perFn";
  d.paymentBasis = "exGst";
  d.payment = m(fn.toFixed(2));
  d.gstPassedOn = "Yes";
  d.runningGstHeading = "exGst";
  d.compareLoan = false;
  d.compareCurrent = false;
  d.runningPeriod = "perYear";
  d.mileage = m("12000");
  d.service = m("1200");
  d.tyres = { text: "", none: true, estimated: false };
  d.rego = m("900");
  d.insurance = m("1600");
  d.mgmt = m("250");
  d.fuel = m("2400");
  d.income = m("110000");
  d.superPreNl = "Yes";
  d.cashHome = "none";
  d.nswHealth = false;
  return d;
}

describe("guided draft", () => {
  test("starts with nothing answered and no pre-filled numbers", () => {
    const d = emptyDraft();
    expect(moneyValue(d.docFee)).toBeNull();
    expect(missingForStep("lease", d)).toContain(
      "Documentation fee (or tick “no documentation fee”)",
    );
    expect(buildInputs(d)).toBeNull();
  });

  test("parses typed amounts with symbols and separators", () => {
    expect(parseAmount("$48,990")).toBe(48990);
    expect(parseAmount("  ")).toBeNull();
    expect(parseAmount("abc")).toBeNull();
  });

  test("reads shorthand like 52.4k and 7.5%, and explains what it can't read", () => {
    expect(parseAmount("52.4k")).toBe(52400);
    expect(parseAmount("$85K")).toBe(85000);
    expect(parseAmount("7.5%")).toBe(7.5);
    expect(parseAmount("85k a year")).toBeNull();
    expect(parseAmount("-500")).toBeNull();
    expect(amountProblem("")).toBeNull();
    expect(amountProblem("$")).toBeNull();
    expect(amountProblem("52.4k")).toBeNull();
    expect(amountProblem("85k a year")).toMatch(/couldn't read “85k a year”/);
    expect(amountProblem("-500")).toMatch(/can't be negative/);
  });

  test("an unreadable amount is listed as unreadable, not as unanswered", () => {
    const d: GuidedDraft = {
      ...emptyDraft(),
      hasQuote: true,
      baseValue: { text: "48990", none: false, estimated: false },
      driveaway: { text: "52 thousand", none: false, estimated: false },
    };
    expect(missingForStep("price", d)).toEqual(["Drive-away price (we couldn't read it)"]);
  });

  test("a documentation fee must be entered or explicitly ticked as none", () => {
    const d = pricedDraft();
    d.docFee = emptyDraft().docFee;
    expect(missingForStep("lease", d).join()).toMatch(/Documentation fee/);
    d.docFee = none;
    expect(missingForStep("lease", d).join()).not.toMatch(/Documentation fee/);
    expect(moneyValue(d.docFee)).toBe(0);
  });

  test("builds engine inputs from a complete draft and the result computes", () => {
    const inputs = buildInputs(completeDraft());
    expect(inputs).not.toBeNull();
    expect(inputs!.leaseDocFee).toBe(395);
    expect(inputs!.vehicleBaseValue).toBe(48990);
    expect(inputs!.residualValueExGst).toBeGreaterThan(0);
    const derived = computeDerived(inputs!);
    expect(derived).toBeTruthy();
  });

  test("an inc-GST residual is converted to ex GST", () => {
    const d = completeDraft();
    const exGst = moneyValue(d.residual)!;
    d.residualBasis = "incGst";
    d.residual = m(String(Math.round(exGst * 1.1)));
    expect(buildInputs(d)!.residualValueExGst).toBeCloseTo(exGst, -1);
  });

  test("a monthly payment is converted to the engine's fortnightly figure", () => {
    const d = completeDraft();
    const fn = moneyValue(d.payment)!;
    d.paymentPeriod = "perMonth";
    d.payment = m(String(((fn * 26) / 12).toFixed(2)));
    expect(buildInputs(d)!.vehicleLeasePerFn).toBeCloseTo(fn, 1);
  });
});

describe("guided checks", () => {
  test("flags swapped or ex-GST prices", () => {
    expect(checkPrices(52000, 48000)[0].code).toBe("base_exceeds_driveaway");
    expect(checkPrices(48000, 48100)[0].code).toBe("base_equals_driveaway");
    expect(checkPrices(40000, 52000)[0].code).toBe("base_looks_ex_gst");
    expect(checkPrices(48990, 52400)).toEqual([]);
  });

  test("catches the inc-GST residual typed as ex GST", () => {
    const expected = 14000;
    expect(
      checkResidual({
        entered: 14000,
        basis: "exGst",
        expectedExGst: expected,
      }),
    ).toEqual([]);
    expect(
      checkResidual({
        entered: 15400,
        basis: "exGst",
        expectedExGst: expected,
      })[0].code,
    ).toBe("residual_looks_inc_gst");
    expect(
      checkResidual({
        entered: 15400,
        basis: "incGst",
        expectedExGst: expected,
      }),
    ).toEqual([]);
    expect(
      checkResidual({
        entered: 14000,
        basis: "incGst",
        expectedExGst: expected,
      })[0].code,
    ).toBe("residual_looks_ex_gst");
    expect(
      checkResidual({
        entered: 3000,
        basis: "exGst",
        expectedExGst: expected,
      })[0].code,
    ).toBe("residual_far_from_ato");
  });

  const args = {
    financedExGst: 42000,
    residualExGst: 12000,
    leaseYears: 5,
    deferMonths: 2,
  };
  const fnAt = (rate: number) =>
    fortnightlyLeaseFromEffectiveAnnualRate({
      financedAmountExGst: 42000,
      residualValueExGst: 12000,
      leaseYears: 5,
      deferMonths: 2,
      effectiveAnnualRate: rate,
    });

  test("accepts a typical payment", () => {
    const r = diagnosePayment(args, fnAt(0.08), "perFn");
    expect(r.status).toBe("ok");
    expect(r.rate!).toBeCloseTo(0.08, 3);
    expect(r.findings[0].level).toBe("ok");
  });

  test("a monthly figure entered as fortnightly is diagnosed", () => {
    const monthly = (fnAt(0.08) * 26) / 12;
    const r = diagnosePayment(args, monthly, "perFn");
    expect(r.findings.map((f) => f.code)).toContain("payment_wrong_period");
  });

  test("a fortnightly figure entered as monthly is diagnosed", () => {
    const r = diagnosePayment(args, fnAt(0.08), "perMonth");
    expect(r.findings.map((f) => f.code)).toContain("payment_wrong_period");
  });

  test("an inc-GST payment is diagnosed", () => {
    const r = diagnosePayment(args, fnAt(0.12) * 1.1, "perFn");
    expect(r.findings.map((f) => f.code)).toContain("payment_looks_inc_gst");
  });

  test("a rate below 6% is flagged as lower than expected", () => {
    const r = diagnosePayment(args, fnAt(0.045), "perFn");
    expect(r.findings.map((f) => f.code)).toContain("rate_unusually_low");
    expect(diagnosePayment(args, fnAt(0.065), "perFn").findings[0].code).toBe(
      "rate_typical",
    );
  });

  test("an impossible payment is an error", () => {
    expect(diagnosePayment(args, 5, "perFn").status).toBe("tooLow");
    expect(diagnosePayment(args, 5000, "perFn").status).toBe("tooHigh");
  });
});

describe("GuidedMode render", () => {
  test("opens on the intro screen with nothing pre-filled", () => {
    const html = renderToStaticMarkup(<GuidedMode onOpenAdvanced={() => {}} />);
    expect(html).toContain("Do you have a novated lease quote?");
    expect(html).not.toContain('value="450"');
  });
});

describe("guided: comparison, period and charging", () => {
  test("alternatives step only appears when a loan or current-car comparison is chosen", () => {
    const d = completeDraft();
    expect(visibleSteps(d)).not.toContain("alternatives");
    d.compareLoan = true;
    expect(visibleSteps(d)).toContain("alternatives");
    expect(missingForStep("alternatives", d)).toContain("Loan interest rate");
  });

  test("loan and current-car answers reach the engine inputs", () => {
    const d = completeDraft();
    d.compareLoan = true;
    d.loanDeposit = none;
    d.loanRate = m("7.5");
    d.loanFee = m("8");
    d.compareCurrent = true;
    d.curValueNow = m("18000");
    d.curValueEnd = m("9000");
    d.curService = m("1100");
    d.curRego = m("800");
    d.curFuel = m("2200");
    d.curInsurance = m("1500");
    expect(missingForStep("alternatives", d)).toEqual([]);
    const i = buildInputs(d)!;
    expect(i.compareWithCarLoan).toBe(true);
    expect(i.carLoanInterestRatePct).toBe(7.5);
    expect(i.carLoanMonthlyFee).toBe(8);
    expect(i.compareWithCurrentCar).toBe(true);
    expect(i.currentCarMarketValueNow).toBe(18000);
    expect(i.currentInsuranceAnnual).toBe(1500);
  });

  test("running costs entered per fortnight or month are annualised", () => {
    const d = completeDraft();
    d.runningPeriod = "perFn";
    d.service = m("50");
    d.mgmt = m("10");
    const i = buildInputs(d)!;
    expect(i.serviceMaintTyresAnnual).toBe(1300);
    expect(i.managementFeesAnnual).toBe(260);
    d.runningPeriod = "perMonth";
    expect(buildInputs(d)!.serviceMaintTyresAnnual).toBe(600);
  });

  test("fully solar EV accepts a zero or one-cent electricity price", () => {
    const d = completeDraft();
    d.vehicleType = "EV";
    d.chargingRate = emptyDraft().chargingRate;
    expect(missingForStep("running", d)).toContain(
      "Electricity price you pay to charge (0 if free)",
    );
    d.chargingRate = none;
    expect(missingForStep("running", d)).toEqual([]);
    expect(buildInputs(d)!.avgAudPerKwh).toBe(0);
    d.chargingRate = m("0.01");
    expect(buildInputs(d)!.avgAudPerKwh).toBe(0.01);
  });
});

describe("guided: market value at the end of the lease", () => {
  test("is only asked against keeping the current car; otherwise the typical figure is used", () => {
    const d = completeDraft();
    d.marketValueEnd = emptyDraft().marketValueEnd;
    expect(missingForStep("alternatives", d).join()).not.toMatch(/market value/);
    expect(buildInputs(d)!.estimatedMarketValueAtEnd).toBe(
      Math.round((52400 * 0.4) / 1000) * 1000,
    );
    // An answer left over from an earlier comparison choice is ignored
    d.marketValueEnd = m("5000");
    expect(buildInputs(d)!.estimatedMarketValueAtEnd).not.toBe(5000);
  });

  test("a 5-year value passes straight through to the engine field", () => {
    const d = withCurrentCar(completeDraft());
    d.marketValueEnd = m("27000");
    expect(buildInputs(d)!.estimatedMarketValueAtEnd).toBe(27000);
  });

  test("a shorter-term value is converted back to the 5-year figure along the engine's own curve", () => {
    const d = withCurrentCar(completeDraft());
    d.leaseYears = 3;
    const p = moneyValue(d.driveaway)!;
    d.marketValueEnd = m(String(Math.round(p * 0.6)));
    const at5 = buildInputs(d)!.estimatedMarketValueAtEnd;
    expect(at5).toBeLessThan(p * 0.6);
    expect(p * Math.pow(at5 / p, 3 / 5)).toBeCloseTo(p * 0.6, -2);
  });

  test("is required against the current car, and the typical suggestion tracks the term", () => {
    const d = withCurrentCar(completeDraft());
    d.marketValueEnd = emptyDraft().marketValueEnd;
    expect(missingForStep("lease", d).join()).not.toMatch(/market value/);
    expect(missingForStep("alternatives", d).join()).toMatch(/market value/);
    d.marketValueEnd = { text: "1", none: false, estimated: true };
    expect(missingForStep("alternatives", d).join()).not.toMatch(/market value/);
    const five = typicalMarketValueAtLeaseEnd(d)!;
    d.leaseYears = 3;
    expect(typicalMarketValueAtLeaseEnd(d)!).toBeGreaterThan(five);
  });

  test("a value at or above the price is an error; extreme depreciation is a warning", () => {
    expect(
      checkMarketValueEnd({ value: 60000, driveaway: 50000, years: 3 })[0]
        .level,
    ).toBe("error");
    expect(
      checkMarketValueEnd({ value: 2000, driveaway: 50000, years: 3 })[0].level,
    ).toBe("warn");
    expect(
      checkMarketValueEnd({ value: 30000, driveaway: 50000, years: 3 }),
    ).toEqual([]);
  });
});

describe("guided: NSW Health and Smart Leasing / MillarX", () => {
  test("the employer share is annualised from the period entered", () => {
    const d = completeDraft();
    d.nswHealth = true;
    d.nswAmount = m("100");
    expect(missingForStep("you", d).join()).toMatch(
      /fortnightly, monthly or yearly/,
    );
    d.nswPeriod = "perFn";
    expect(buildInputs(d)!.saveShareAnnual).toBe(2600);
    d.nswPeriod = "perMonth";
    expect(buildInputs(d)!.saveShareAnnual).toBe(1200);
    d.nswPeriod = "perYear";
    expect(buildInputs(d)!.saveShareAnnual).toBe(100);
  });

  test("the payment screen needs the provider question answered", () => {
    const d = completeDraft();
    d.smartMillarx = null;
    expect(missingForStep("payment", d).join()).toMatch(
      /Smart Leasing or MillarX/,
    );
  });
});

describe("guided: estimate path (no quote yet)", () => {
  function exploringDraft(): GuidedDraft {
    const d = emptyDraft();
    d.hasQuote = false;
    d.vehicleType = "EV";
    d.vehicleCondition = "New";
    d.driveaway = m("65000");
    d.leaseYears = 5;
    d.mileage = m("15000");
    d.compareLoan = false;
    d.compareCurrent = false;
    d.exploreStart = "before";
    d.income = m("110000");
    d.superPreNl = "Yes";
    d.cashHome = "offset";
    d.offsetRate = m("6.1");
    d.nswHealth = false;
    return d;
  }

  test("skips the quote-only screens and asks for the basics instead", () => {
    const d = exploringDraft();
    const steps = visibleSteps(d);
    expect(steps).toContain("quick");
    for (const s of ["price", "lease", "payment", "running"] as const)
      expect(steps).not.toContain(s);
    expect(visibleSteps({ ...d, hasQuote: true })).not.toContain("quick");
  });

  test("builds inputs from typical figures plus the reader's answers, and lists the assumptions", () => {
    const d = exploringDraft();
    const i = buildInputs(d)!;
    expect(i.driveawayCost).toBe(65000);
    expect(i.homeLoanOffsetInterestRate).toBe(6.1);
    expect(i.vehicleLeasePerFn).toBeGreaterThan(0);
    expect(estimateAssumptions(d)!.length).toBeGreaterThan(3);
  });

  test("a private-sale used car changes the financed amount (no GST credit)", () => {
    const d = exploringDraft();
    const base = buildInputs(d)!.financedAmountForInterestCalcExGst;
    d.vehicleCondition = "Used – private sale (no GST)";
    // A used EV before April 2027 now has to answer the history tests
    expect(buildInputs(d)).toBeNull();
    d.usedAfter2022 = true;
    d.usedLctNever = true;
    expect(buildInputs(d)!.financedAmountForInterestCalcExGst).toBeGreaterThan(
      base,
    );
  });

  test("super and NSW Health are optional on this path and default with a listed assumption; cash is asked", () => {
    const d = exploringDraft();
    d.superPreNl = null;
    d.cashHome = null;
    d.offsetRate = emptyDraft().offsetRate;
    d.nswHealth = null;
    expect(missingForStep("you", d)).toEqual(["If you were to pay cash for the car, where would the money come from?"]);
    d.cashHome = "none";
    expect(missingForStep("you", d)).toEqual([]);
    d.nswHealth = true;
    d.nswAmount = m("100");
    d.nswPeriod = "perFn";
    expect(buildInputs(d)!.saveShareAnnual).toBe(0);
    d.nswHealth = null;
    const i = buildInputs(d)!;
    expect(i.superFromPreNlIncome).toBe("Yes");
    expect(i.saveShareAnnual).toBe(0);
    const labels = estimateAssumptions(d)!.map((a) => a.field);
    expect(labels).toEqual(
      expect.arrayContaining([
        "superFromPreNlIncome",
        "saveShareAnnual",
      ]),
    );
    // A "No" left over from the quote path doesn't leak into the estimate
    d.superPreNl = "No";
    expect(buildInputs(d)!.superFromPreNlIncome).toBe("Yes");
    expect(estimateAssumptions(d)!.map((a) => a.field)).toContain(
      "superFromPreNlIncome",
    );
  });

  test("still needs the three basics", () => {
    const d = exploringDraft();
    d.mileage = emptyDraft().mileage;
    expect(missingForStep("quick", d)).toContain("Kilometres per year");
    expect(buildInputs(d)).toBeNull();
    expect(missingForStep("intro", emptyDraft())).toContain(
      "Do you have a novated lease quote?",
    );
  });
});

describe("guided: residual typed, GST basis unsure", () => {
  test("reads the figure as inc or ex GST, whichever is nearer the ATO minimum", () => {
    const d = pricedDraft();
    d.residualBasis = "unknown";
    const ato = atoMinimumResidualExGst(d)!;
    d.residual = m(String(Math.round(ato * 1.1)));
    expect(guessedResidualBasis(d)).toBe("incGst");
    expect(residualExGstEntered(d)).toBeCloseTo(Math.round(ato * 1.1) / 1.1, 2);
    d.residual = m(String(Math.round(ato)));
    expect(guessedResidualBasis(d)).toBe("exGst");
    expect(residualExGstEntered(d)).toBe(Math.round(ato));
  });

  test("falls back to the ATO minimum when no figure is typed", () => {
    const d = pricedDraft();
    d.residualBasis = "unknown";
    expect(guessedResidualBasis(d)).toBeNull();
    expect(residualExGstEntered(d)).toBe(atoMinimumResidualExGst(d));
    expect(missingForStep("lease", d)).not.toContain("Residual amount");
  });
});

describe("guided: current car figure checks", () => {
  test("a monthly figure in a yearly box is flagged low; a multi-year total high", () => {
    expect(checkAnnualCost("cur_insurance", 80, 1000, { yearlyBox: true })[0]?.code).toBe("cur_insurance_low");
    expect(checkAnnualCost("cur_insurance", 5000, 1000, { yearlyBox: true })[0]?.code).toBe("cur_insurance_high");
    expect(checkAnnualCost("cur_insurance", 1400, 1000, { yearlyBox: true })).toEqual([]);
  });

  test("low fuel isn't flagged: a home-charged EV costs little", () => {
    expect(checkAnnualCost("cur_fuel", 150, 1300, { yearlyBox: true, skipLow: true })).toEqual([]);
  });

  test("today's value catches a dropped or extra zero", () => {
    expect(checkCurrentCarValueNow(800, 52400)[0]?.code).toBe("current_value_now_low");
    expect(checkCurrentCarValueNow(180000, 52400)[0]?.code).toBe("current_value_now_high");
    expect(checkCurrentCarValueNow(18000, 52400)).toEqual([]);
  });
});

describe("guided: current car costs without a None tickbox", () => {
  test("a typed 0 counts as answered", () => {
    const d = withCurrentCar(completeDraft());
    d.curRego = m("0");
    expect(missingForStep("alternatives", d)).not.toContain("Current car registration");
  });
});
