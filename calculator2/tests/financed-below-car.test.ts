import { describe, expect, test } from "vitest";
import { checkFinancedBelowCarAndFees } from "../src/guided/checks";
import { carAndFeesAmount, emptyDraft, type GuidedDraft } from "../src/guided/draft";

// Reddit 1yf1nkg: Smart Leasing, Geely EX5. FBT base value $45,085.74; the terms print a total amount
// financed of $45,189.50 and a "$605 (including GST)" documentation fee. The reader typed a dealer
// drive-away of $50,131 and the fee as $605.
const m = (text: string, estimated = false) => ({ text, none: false, estimated });
function draft(over: Partial<GuidedDraft> = {}): GuidedDraft {
  return {
    ...emptyDraft(),
    hasQuote: true,
    provider: "smartleasing",
    vehicleType: "EV",
    vehicleCondition: "New",
    baseValue: m("45085.74"),
    driveaway: m("50131"),
    docFee: m("605"),
    amountFinanced: m("45189.50"),
    leaseYears: 2,
    ...over,
  };
}
const run = (d: GuidedDraft) =>
  checkFinancedBelowCarAndFees(45189.5, carAndFeesAmount(d), Number(d.docFee.text), d.driveaway.estimated);

describe("printed total below the car and fee (Smart Leasing)", () => {
  test("the Reddit case: flags it and sends the reader to the drive-away", () => {
    const [f] = run(draft());
    expect(f.code).toBe("financed_below_car");
    expect(f.message).toContain("$45,189.50");
    expect(f.message).toContain("$1,448 less");
    expect(f.message).toContain("$46,637.30");
    expect(f.message).toContain("working it out from the residual");
    expect(f.action?.field).toBe("driveaway");
  });

  test("a drive-away from the residual helper isn't sent back to the helper", () => {
    // 45,189.50 + 4,098.70 − 550 = 48,738.20 would match; 49,500 is still too high.
    const [f] = run(draft({ driveaway: m("49500", true), docFee: m("550") }));
    expect(f.message).not.toContain("residual");
    expect(f.action?.field).toBe("docFee");
  });

  test("when the whole gap is the GST on the fee, it says exactly that", () => {
    // Drive-away that matches Smart's total with a $550 fee; the reader typed $605.
    const [f] = run(draft({ driveaway: m("48738.20") }));
    expect(f.message).toContain("GST on your documentation fee");
    expect(f.message).toContain("$550.00");
    expect(f.action?.field).toBe("docFee");
  });

  test("silent when the figures agree or the total is higher", () => {
    expect(run(draft({ driveaway: m("48738.20"), docFee: m("550") }))).toEqual([]);
    expect(run(draft({ driveaway: m("48110"), docFee: m("550") }))).toEqual([]);
    expect(checkFinancedBelowCarAndFees(null, 46637.3, 605, false)).toEqual([]);
  });

  test("a gap under $100 is left alone", () => {
    expect(run(draft({ driveaway: m("48800"), docFee: m("550") }))).toEqual([]);
  });
});
