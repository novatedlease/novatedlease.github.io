import { useEffect, useRef, useState } from "react";
import { GST_EXEMPT_CAP } from "@engine/ato";
import type { Inputs } from "@engine/types";
import { financedForRateExGst } from "@engine/effectiveinterest";
import { getLeaseFbtCategory, getEvLctThresholdForLeaseStart, usedEvHistoryTestsApply, EV_TRANSITIONAL_FULL_EXEMPT_CAP } from "@engine/types";
import { Section } from "./ui/Section";
import { CurrencyField, PercentField, NumberField, PillGroup, YesNoToggle, SelectField, DateField } from "./ui/Field";
import { InfoTooltip } from "./ui/InfoTooltip";
import { LeaseRateGuard } from "./LeaseRateGuard";
import { DraftTag, NoteBox } from "./ui/shared";
import { Button } from "./ui/Button";
import { trackEvent, trackOncePerSession } from "../utils/analytics";
import { noteInputChange } from "../state/engagement";

/**
 * Full Advanced-mode input form — every field in the engine's `Inputs` type,
 * ported from calculator/src/components/InputsPanel.tsx (2,326 lines). Field
 * grouping matches v1's sections (FBT eligibility, vehicle details, financials,
 * lease details, running costs, electricity, car loan comparator, keep-current-car
 * comparator). The effective-rate nudge (±0.1%) steppers live in LeaseRateGuard.
 */
function leaseEndValueNote(i: { leaseDurationYears: number; driveawayCost: number; estimatedMarketValueAtEnd: number }) {
  const y = i.leaseDurationYears;
  if (!(y > 0 && y < 5) || i.driveawayCost <= 0 || i.estimatedMarketValueAtEnd <= 0) return null;
  const atEnd = i.driveawayCost * Math.pow(i.estimatedMarketValueAtEnd / i.driveawayCost, y / 5);
  const rounded = Math.round(atEnd / 100) * 100;
  return ` That implies about $${rounded.toLocaleString("en-AU")} at the end of your ${y}-year lease.`;
}

/** Shorter leases: the value asked for is still at 5 years, the comparison horizon. */
function fiveYearNote(years: number) {
  return years > 0 && years < 5
    ? `5 years from now, not at the end of your ${years}-year lease: results compare over 5 years.`
    : null;
}

const FINANCED_AMOUNT_HINT =
  "Only used for the effective interest rate calculation — leave as the pre-calculated figure unless you have a specific quoted amount without add-ons.";

/** Says so when the figure sits above drive-away + fee − GST: items financed beyond the car (Guided's "total amount financed"). */
export function financedAmountHint(inputs: Inputs): string {
  const extras = inputs.financedAmountForInterestCalcExGst - financedForRateExGst(inputs);
  if (!(extras >= 50)) return FINANCED_AMOUNT_HINT;
  const aud = `$${Math.round(extras).toLocaleString("en-AU")}`;
  return `${FINANCED_AMOUNT_HINT} This is ${aud} above drive-away + documentation fee + extras − GST saving. It's used only in Definition 2 of the effective rate. If the difference is insurance or protection products on your quote, enter them in “Extras financed with the car” instead, so the main rate counts them. If it is the provider's brokerage (Smart Leasing builds it into this figure), leave it out: it's a cost of the finance, not something financed for you. Anything you would have bought with cash belongs in the drive-away price.`;
}

export function InputsPanel(props: {
  inputs: Inputs;
  setInputs: React.Dispatch<React.SetStateAction<Inputs>>;
  vehicleLeasePeriodMode: "perFn" | "perMonth";
  onVehicleLeasePeriodModeChange: (mode: "perFn" | "perMonth") => void;
  onResetDefaults?: () => void;
  onNavigateToDetails?: (anchorId?: string) => void;
}) {
  const { inputs, setInputs, vehicleLeasePeriodMode, onVehicleLeasePeriodModeChange } = props;

  // Mirrors v1 App.tsx's handleUserInput: first field touch is the primary
  // engagement conversion; every change also fires a lightweight debug event.
  function touch(field: string) {
    trackOncePerSession("calculator_started", "calculator_started", { field });
    trackEvent("input_changed", { field });
    noteInputChange(field);
  }

  // Lease-duration re-quote warning — mirrors v1 InputsPanel.tsx (~lines 36-42, 676-713):
  // changing lease duration (by any means — field edit, saved-quote load, share link) usually
  // invalidates the per-fortnight quote, so nudge the user to re-check it.
  const [needsLeaseRequote, setNeedsLeaseRequote] = useState(false);
  const [editingLeaseDuration, setEditingLeaseDuration] = useState(false);
  const prevLeaseDurationRef = useRef<number>(inputs.leaseDurationYears);
  useEffect(() => {
    if (prevLeaseDurationRef.current !== inputs.leaseDurationYears) {
      prevLeaseDurationRef.current = inputs.leaseDurationYears;
      setNeedsLeaseRequote(true);
    }
  }, [inputs.leaseDurationYears]);

  // Residual ex/inc-GST display toggle — mirrors v1 InputsPanel.tsx (~lines 97-108, 715-743):
  // the field displays/accepts either ex-GST or inc-GST, but storage stays canonically ex-GST.
  const GST_RATE = 0.1;
  const [residualGstMode, setResidualGstMode] = useState<"exGst" | "incGst">("exGst");

  function set<K extends keyof Inputs>(key: K, value: Inputs[K]) {
    touch(key);
    setInputs((p) => ({ ...p, [key]: value }));
  }

  const isEv = inputs.vehicleType === "EV";
  const leaseFbtCategory = getLeaseFbtCategory(inputs);
  const needsUsedEligibilityChecks = usedEvHistoryTestsApply(inputs);
  const usedEligibilityChecksOk = !needsUsedEligibilityChecks || (inputs.usedCarFirstHeldAfterJul2022 && inputs.usedCarLctNeverPayable);
  const effectiveLctThreshold = getEvLctThresholdForLeaseStart(inputs.leaseStartDate);

  const fbtCategoryLabel =
    leaseFbtCategory === "EV_FBT_EXEMPT" ? "FBT-exempt" : leaseFbtCategory === "EV_FBT_DISCOUNTED" ? "25% FBT discount (75% of FBT applies)" : "FBT-applicable";
  const fbtCategoryColor = leaseFbtCategory === "EV_FBT_EXEMPT" ? "var(--nlc-acc-green)" : leaseFbtCategory === "EV_FBT_DISCOUNTED" ? "var(--nlc-acc-brown)" : "var(--nlc-acc-red)";

  // Lease start date milestone checks (for the May-2026 phase-out info banner) —
  // mirrors v1 InputsPanel.tsx (~lines 369-402, 648-663).
  const leaseStartMs = new Date(inputs.leaseStartDate + "T00:00:00Z").getTime();
  const isTransitionalLease = leaseStartMs >= Date.UTC(2027, 3, 1) && leaseStartMs < Date.UTC(2029, 3, 1);
  const isPostPhaseoutLease = leaseStartMs >= Date.UTC(2029, 3, 1);

  return (
    <>
      <div style={{ display: "flex", alignItems: "flex-start", justifyContent: "space-between", flexWrap: "wrap", rowGap: 8, columnGap: 12, marginBottom: 12 }}>
        <div style={{ fontWeight: 700, fontSize: 17, lineHeight: 1.1, paddingTop: 4, letterSpacing: "-0.02em" }}>Inputs</div>
        <Button
          size="sm"
          onClick={() => {
            touch("reset");
            setNeedsLeaseRequote(false);
            props.onResetDefaults?.();
          }}
        >
          Reset
        </Button>
      </div>

      <Section title="Vehicle & FBT eligibility" description="Determines whether the EV FBT exemption (or the 2027-29 phase-out discount) applies." defaultOpen>
        <PillGroup
          label="Vehicle type"
          value={inputs.vehicleType}
          onChange={(v: Inputs["vehicleType"]) => set("vehicleType", v)}
          options={[
            { value: "EV", label: "Electric" },
            { value: "Non-EV", label: "Petrol / diesel / hybrid" },
          ]}
          tooltip={<InfoTooltip text="The FBT exemption applies only to eligible zero-emission cars (battery electric or hydrogen fuel cell). Plug-in hybrids no longer qualify for the FBT exemption where the lease starts on or after 1 April 2025 — they can still be novated leased, just without the exemption — so choose 'Petrol / diesel / hybrid' for a PHEV. For leases starting before 1 April 2027, the car must also be below the fuel-efficient LCT threshold at first retail sale, first held and used on or after 1 July 2022, and never subject to Luxury Car Tax. For leases starting from 1 April 2027 the introduced bill proposes phase-out rules instead: the car's price when your novated lease starts must be within the fuel-efficient LCT threshold, and the 2022 and LCT-history tests no longer apply." />}
        />

        <SelectField
          label="Vehicle condition"
          value={inputs.vehicleCondition}
          onChange={(v: Inputs["vehicleCondition"]) => {
            touch("vehicleCondition");
            setInputs((p) => ({
              ...p,
              vehicleCondition: v,
              usedCarFirstHeldAfterJul2022: v === "New" ? false : p.usedCarFirstHeldAfterJul2022,
              usedCarLctNeverPayable: v === "New" ? false : p.usedCarLctNeverPayable,
            }));
          }}
          options={[
            { value: "New", label: "New" },
            { value: "Used – dealer sale (GST inc)", label: "Used – dealer sale (GST inc)" },
            { value: "Used – private sale (no GST)", label: "Used – private sale (no GST)" },
          ]}
          tooltip={<InfoTooltip text="Determines FBT-exemption eligibility as well as GST treatment for initial purchase." />}
        />

        {isEv && inputs.vehicleCondition !== "New" && !needsUsedEligibilityChecks && (
          <div style={{ fontSize: 12, color: "var(--nlc-text-muted)", marginBottom: 12, lineHeight: 1.45 }}>
            <DraftTag />
            Used EV, lease starting from 1 April 2027: under the introduced{" "}
            <a href="/special-and-policy/ev-fbt-exemption-phase-out-budget-2026/#eligibility-under-the-new-rules-used-evs" target="_blank" rel="noopener">
              bill
            </a>
            , the 1 July 2022 and LCT-history tests are omitted. The car must still meet the base-value limit and other conditions. Not yet law.
          </div>
        )}

        {isEv && needsUsedEligibilityChecks && (
          <div style={{ display: "grid", gap: 8, marginBottom: 16, fontSize: 13 }}>
            <label style={{ display: "flex", gap: 8, alignItems: "flex-start" }}>
              <input type="checkbox" checked={inputs.usedCarFirstHeldAfterJul2022} onChange={(e) => set("usedCarFirstHeldAfterJul2022", e.target.checked)} style={{ marginTop: 2 }} />
              <span>The car was first held and used after <b>1 July 2022</b></span>
            </label>
            <label style={{ display: "flex", gap: 8, alignItems: "flex-start" }}>
              <input type="checkbox" checked={inputs.usedCarLctNeverPayable} onChange={(e) => set("usedCarLctNeverPayable", e.target.checked)} style={{ marginTop: 2 }} />
              <span><b>Luxury Car Tax (LCT)</b> was never payable for this car</span>
            </label>
          </div>
        )}

        <div style={{ fontSize: 12, fontWeight: 800, color: fbtCategoryColor, marginBottom: 12 }}>
          {isEv && (isTransitionalLease || isPostPhaseoutLease) && <DraftTag />}
          {fbtCategoryLabel}
        </div>

        {isEv && (isTransitionalLease || isPostPhaseoutLease) && (
          <NoteBox color="var(--nlc-blue)" mt={-8}>
            <div style={{ fontWeight: 800, marginBottom: 3 }}>
              <DraftTag />
              Proposed FBT phase-out tier for this lease start date (bill not yet law)
            </div>
            <div style={{ opacity: 0.9 }}>
              {isTransitionalLease ? (
                <>
                  Leases starting <b>1 Apr 2027 – 31 Mar 2029</b>: 100% FBT discount (no FBT) only for cars ≤ $
                  {EV_TRANSITIONAL_FULL_EXEMPT_CAP.toLocaleString("en-AU")}; cars ${(EV_TRANSITIONAL_FULL_EXEMPT_CAP + 1).toLocaleString("en-AU")}–$
                  {effectiveLctThreshold.toLocaleString("en-AU")} get a 25% FBT discount (75% of FBT applies); above the LCT threshold, full FBT applies.
                </>
              ) : (
                <>
                  Leases starting <b>from 1 Apr 2029</b>: the full exemption is no longer available. Cars at or below the LCT threshold
                  (${effectiveLctThreshold.toLocaleString("en-AU")}) get a 25% FBT discount (75% of FBT applies); above the LCT threshold, full FBT applies.
                </>
              )}{" "}
              <a href="/special-and-policy/ev-fbt-exemption-phase-out-budget-2026/" target="_blank" rel="noopener">
                Read more about the phase-out rules
              </a>
              . Extra grandfathering under a future ministerial instrument is not assumed.
            </div>
          </NoteBox>
        )}
      </Section>

      <Section title="Vehicle details" defaultOpen>
        {isEv && leaseFbtCategory === "EV_FBT_APPLICABLE" && (
          <NoteBox color="var(--nlc-acc-red)" mb={14}>
            <div style={{ fontWeight: 800, marginBottom: 4 }}>This vehicle may not be eligible for FBT-exempt (EV) novated leasing.</div>
            <div style={{ opacity: 0.92 }}>
              {!usedEligibilityChecksOk ? (
                <>
                  For used vehicles, you must confirm the vehicle was first held and used after <b>1 July 2022</b>, and that{" "}
                  <b>Luxury Car Tax (LCT)</b> was never payable. Please tick both checkboxes in the Vehicle &amp; FBT eligibility
                  section above, otherwise this will be treated as an <b>FBT-applicable</b> lease.
                </>
              ) : (
                <>
                  Your vehicle dutiable value appears to exceed the EV Luxury Car Tax threshold (${effectiveLctThreshold.toLocaleString("en-AU")}).
                  This will be treated as an <b>FBT-applicable</b> lease.
                </>
              )}
            </div>
          </NoteBox>
        )}
        <CurrencyField
          label="FBT base value (as on your quote)"
          value={inputs.vehicleBaseValue}
          onChange={(v) => set("vehicleBaseValue", v)}
          tooltip={
            <InfoTooltip
              text={
                "Listed on the car invoice prior to stamp duty, rego, and CTP insurance. Many invoices label this vehicle subtotal.\n\n" +
                "Not on your quote? Take the drive-away price and subtract stamp duty, rego and CTP. The dealer's price breakdown usually lists them.\n\n" +
                `Quote shows a GST credit or GST saving on the car? Multiply it by 11. Doesn't work if it's $${GST_EXEMPT_CAP.toLocaleString("en-AU")}, the most allowed.\n\n` +
                "✅ Included: the car's RRP, GST on the car, delivery fee, optional add-ons (e.g. floor mats, tow bar), and any Luxury Car Tax (LCT) if payable.\n\n" +
                "❌ Not included: compulsory third party (CTP) insurance, registration, stamp duty."
              }
            />
          }
        />
        <CurrencyField
          label="Drive-away cost"
          value={inputs.driveawayCost}
          onChange={(v) => set("driveawayCost", v)}
          tooltip={<InfoTooltip text="Total price you'd pay to drive away if paying cash." />}
        />
        <CurrencyField
          label="Estimated market value after 5 years"
          value={inputs.estimatedMarketValueAtEnd}
          onChange={(v) => set("estimatedMarketValueAtEnd", v)}
          hint={
            <>
              {fiveYearNote(inputs.leaseDurationYears) ?? "Auto-filled at about 40% of the drive-away cost."}
              {leaseEndValueNote(inputs)}
            </>
          }
        />
        <NumberField label="Annual mileage" value={inputs.annualMileageKm} onChange={(v) => set("annualMileageKm", v)} suffix="km/yr" step={500} decimals={0} />
      </Section>

      <Section title="Financials" defaultOpen>
        <CurrencyField
          label="Total taxable income"
          value={inputs.totalTaxableIncome}
          onChange={(v) => set("totalTaxableIncome", v)}
          tooltip={<InfoTooltip text="Your current taxable income before any novated lease deduction: the sum of ALL income minus deductions — not just the salary from the employer arranging this lease." />}
        />
        <PercentField
          label="Home loan offset interest rate"
          value={inputs.homeLoanOffsetInterestRate}
          onChange={(v) => set("homeLoanOffsetInterestRate", v)}
          decimals={2}
          tooltip={
            <InfoTooltip
              width={440}
              text={
                "The spirit of this question: what is the opportunity cost of your cash — i.e. what would it otherwise be earning if it wasn't spent on buying the car outright?\n\n" +
                "If your cash sits in your home loan offset account, use that loan's interest rate directly — the benefit (interest avoided) isn't taxable, so no adjustment is needed.\n\n" +
                "If you don't have a home loan, use the next-best alternative you'd otherwise use, e.g. a High-Interest Savings Account (HISA). Because HISA interest (and interest avoided in an investment property's loan offset) is taxable, convert it to the post-tax equivalent: rate × (1 − your marginal tax rate incl. Medicare levy). Example: a 6% rate at a 45% + 2% Medicare marginal rate → 6% × (1 − 0.47) = 6% × 0.53 = 3.18%.\n\n" +
                "Set to 0 if the cash would otherwise sit in a non-income-producing account."
              }
            />
          }
        />
        <YesNoToggle
          label="Employer super based on your pre-lease salary"
          value={inputs.superFromPreNlIncome}
          onChange={(v) => set("superFromPreNlIncome", v)}
          tooltip={
            <InfoTooltip
              text={
                "Usually Yes, but in ~10% of cases the employer calculates SG on the post-NL amount — check with payroll, it has a significant impact.\n\n" +
                "[Read more about how novated leases affect your Super Guarantee](https://novatedlease.guide/special-and-policy/super-guarantee/)"
              }
            />
          }
        />
      </Section>

      <Section title="Lease details" defaultOpen>
        <CurrencyField label="Lease documentation fee" value={inputs.leaseDocFee} onChange={(v) => set("leaseDocFee", v)} hint="One-off fees financed with the car (establishment, set-up, PPSR), excluding GST. 0 if none." />
        <CurrencyField
          label="Extras financed with the car"
          value={inputs.financedExtras ?? 0}
          onChange={(v) => set("financedExtras", Math.max(0, v))}
          hint="Anything else the finance repays besides the car and its fees: first-year insurance, lease protection, small damage repair and similar, as printed. Counted in the effective rate. Not the provider's brokerage or commission: that's a cost of the finance, so leave it out. 0 if none."
        />
        <CurrencyField
          label="Of that, first-year insurance"
          value={inputs.insuranceFinancedFirstYear ?? 0}
          onChange={(v) => set("insuranceFinancedFirstYear", v)}
          hint="0 unless the extras above include first-year comprehensive insurance. Use the same GST basis as annual Insurance below (Guided converts it when needed). It takes one year's premium out of the lease running-cost budget; cash keeps full annual insurance."
        />
        <DateField
          label="Lease start date"
          value={inputs.leaseStartDate}
          onChange={(v) => set("leaseStartDate", v)}
          hint="When the car is delivered and the lease begins."
          tooltip={
            <InfoTooltip
              text={
                <>
                  Also sets the{" "}
                  <a href="/special-and-policy/ev-fbt-exemption-phase-out-budget-2026/" target="_blank" rel="noopener">
                    EV FBT phase-out tier
                  </a>
                  . Under the introduced bill (not yet law), the phase-out may instead follow when the lease becomes a binding financial commitment, which is still a grey area. If that's near 1 April 2027, ask your provider when it's binding.{" "}
                  <a href="/special-and-policy/ev-fbt-exemption-phase-out-budget-2026/#its-the-commitment-date-that-counts" target="_blank" rel="noopener">
                    How the commitment date works
                  </a>
                </>
              }
            />
          }
        />
        {isEv && leaseFbtCategory === "EV_FBT_DISCOUNTED" && (
          <div
            style={{
              padding: "6px 10px",
              borderRadius: 10,
              border: "1px solid color-mix(in srgb, var(--nlc-warn) 40%, transparent)",
              background: "var(--nlc-warn-light)",
              fontSize: 12,
              fontWeight: 800,
              color: "var(--nlc-warn-dark)",
              marginBottom: 12,
            }}
          >
            <DraftTag />
            25% FBT discount (75% of FBT applies, per the introduced bill, not yet law) —{" "}
            <a href="/special-and-policy/ev-fbt-exemption-phase-out-budget-2026/" target="_blank" rel="noopener" style={{ color: "inherit" }}>
              phase-out rules
            </a>{" "}
            apply to this lease start date
          </div>
        )}
        <NumberField label="Lease duration" value={inputs.leaseDurationYears} onChange={(v) => set("leaseDurationYears", Math.max(1, Math.min(5, Math.round(v))))} onFocusChange={setEditingLeaseDuration} suffix="years" min={1} max={5} decimals={0} />
        {needsLeaseRequote && !editingLeaseDuration && (
          <NoteBox color="var(--nlc-acc-red)" mb={14}>
            <div style={{ fontWeight: 800, marginBottom: 4 }}>Heads up: changing lease duration usually changes your per-fortnight lease quote.</div>
            <div style={{ opacity: 0.92 }}>
              Please update <b>Vehicle finance</b> (and <b>all other quote-dependent fields</b>) to match the new duration, otherwise the outputs may be misleading.
            </div>
            <div style={{ marginTop: 8, display: "flex", justifyContent: "flex-end" }}>
              <Button size="sm" onClick={() => setNeedsLeaseRequote(false)}>
                I've updated the quote
              </Button>
            </div>
          </NoteBox>
        )}
        {/* Asked before the finance box: it sets whether that payment is entered inc or ex GST. */}
        <YesNoToggle
          label="GST saving passed on to you"
          value={inputs.gstSavingPassedOn}
          onChange={(v) => set("gstSavingPassedOn", v)}
          hint={inputs.gstSavingPassedOn === "Yes" ? "Enter the vehicle finance and running costs excluding GST." : "Enter the vehicle finance and running costs including GST: you pay the GST on both."}
          tooltip={
            <InfoTooltip
              text={
                "Usually Yes, but some employers (Victorian hospitals in particular) do not pass on the GST saving — check.\n\n" +
                "[Read more about what happens if the GST saving isn't passed on](https://novatedlease.guide/running-costs/failure-to-pass-gst-saving/)"
              }
            />
          }
        />
        <LeaseRateGuard
          inputs={inputs}
          setInputs={setInputs}
          vehicleLeasePeriodMode={vehicleLeasePeriodMode}
          onVehicleLeasePeriodModeChange={onVehicleLeasePeriodModeChange}
          onNavigateToDetails={props.onNavigateToDetails}
        />
        <CurrencyField
          label={
            <div>
              <div>Residual value</div>
              <div className="nlc-pill-group" role="group" aria-label="Residual GST basis" style={{ marginTop: 6 }}>
                {(["exGst", "incGst"] as const).map((mode) => (
                  <button
                    key={mode}
                    type="button"
                    className="nlc-pill-group__btn"
                    aria-pressed={residualGstMode === mode}
                    onClick={() => setResidualGstMode(mode)}
                    style={{ padding: "4px 12px", fontSize: 12 }}
                  >
                    {mode === "exGst" ? "Excluding GST" : "Including GST"}
                  </button>
                ))}
              </div>
            </div>
          }
          value={residualGstMode === "incGst" ? inputs.residualValueExGst * (1 + GST_RATE) : inputs.residualValueExGst}
          onChange={(v) => set("residualValueExGst", residualGstMode === "incGst" ? v / (1 + GST_RATE) : v)}
          hint="Match your quote: most print the residual including GST. Auto-filled from the ATO minimum until you change it."
        />
        <CurrencyField
          label="Luxury vehicle adjustment (per fortnight)"
          value={inputs.luxuryVehicleAdjPerFn}
          onChange={(v) => set("luxuryVehicleAdjPerFn", v)}
          hint="Pre-tax. 0 if not applicable."
          tooltip={
            <InfoTooltip
              text={
                "Only applies to vehicles costing more than the ATO car limit ($69,883 for FY2026-27, indexed each July), due to complex employer accounting reasons (a separate concept from the Luxury Car Tax (LCT) threshold). Listed separately on some quotes.\n\n" +
                "[Read sgfleet's explainer on the luxury vehicle adjustment](https://www.sgfleet.com/docs/australialibraries/novated/novated-support/7-sgf-oct2024-luxury-vehicle-adjustment.pdf)"
              }
            />
          }
        />
        <CurrencyField label="Financed amount reported in your quote" value={inputs.financedAmountForInterestCalcExGst} onChange={(v) => set("financedAmountForInterestCalcExGst", v)} hint={financedAmountHint(inputs)} />
        <NumberField label="Months until first finance payment" value={inputs.monthsDeferred} onChange={(v) => set("monthsDeferred", Math.max(0, Math.round(v)))} hint="Typically 2 months, occasionally 1." decimals={0} />
      </Section>

      <Section title={`Annual packaged running cost (${inputs.gstSavingPassedOn === "Yes" ? "ex GST" : "inc GST"})`} defaultOpen>
        <div className="nlc-field__hint" style={{ marginBottom: 12 }}>
          {inputs.gstSavingPassedOn === "Yes" ? "Use ex-GST figures in the fields below." : "Use inc-GST figures in the fields below."} Set by
          “GST saving passed on to you” under Lease details.
        </div>
        <CurrencyField label="Service / maintenance / tyres" value={inputs.serviceMaintTyresAnnual} onChange={(v) => set("serviceMaintTyresAnnual", v)} hint="Annual figure." />
        <CurrencyField
          label="NSW Health employer share"
          value={inputs.saveShareAnnual}
          onChange={(v) => set("saveShareAnnual", v)}
          hint="Leave as 0 unless you're an NSW Health employee subject to the employer share."
          tooltip={
            <InfoTooltip
              text={
                "Some NSW Health staff (notably doctors and nurses) must surrender roughly half of the tax saving from their salary packaging — including novated leases — back to their employer under a policy dating to 2002. Enter the annual dollar amount NSW Health retains here; it's added as an extra pre-tax cost, reducing your net benefit.\n\n" +
                "[Read more about the NSW Health employer share](https://novatedlease.guide/special-and-policy/nsw-health-employer-share/)"
              }
            />
          }
        />
        <CurrencyField label="Registration" value={inputs.registrationAnnual} onChange={(v) => set("registrationAnnual", v)} />
        {isEv ? (
          <CurrencyField
            label="Electricity budget in the lease"
            value={inputs.electricityAnnual}
            onChange={(v) => set("electricityAnnual", v)}
            hint="The packaged claim amount (ATO shortcut: 5.47c/km) — not your actual charging cost, which goes in the Electricity section below."
          />
        ) : (
          <CurrencyField label="Fuel" value={inputs.fuelAnnual} onChange={(v) => set("fuelAnnual", v)} hint="Expected annual petrol/diesel cost. Auto-estimated from annual kilometres until you override it." />
        )}
        <CurrencyField label="Insurance" value={inputs.insuranceAnnual} onChange={(v) => set("insuranceAnnual", v)} hint="Comprehensive insurance — shop around and compare with your provider's quote." />
        <CurrencyField label="Management fees" value={inputs.managementFeesAnnual} onChange={(v) => set("managementFeesAnnual", v)} hint="Sum of all novated lease membership/management fees." />
      </Section>

      {isEv && (
        <Section title="Electricity" defaultOpen>
          <CurrencyField label="Electricity price per kWh" value={inputs.avgAudPerKwh} onChange={(v) => set("avgAudPerKwh", v)} decimals={2} hint="~0.08 off-peak, ~0.30 regular tariff, ~0.40–0.60 public chargers." />
          <NumberField label="Car's energy use (Wh per km)" value={inputs.avgWhPerKm} onChange={(v) => set("avgWhPerKm", Math.round(v))} hint="Typically 120–200 Wh/km." decimals={0} />
          <CurrencyField
            label="Annual charging expense override"
            value={inputs.overrideAnnualChargingExpense ?? 0}
            onChange={(v) => set("overrideAnnualChargingExpense", v === 0 ? undefined : v)}
            hint="Only set this if you have a better real-world estimate (e.g. frequent public charging). Leave at 0 to use the calculated figure."
          />
        </Section>
      )}

      <div data-tour-id="extra-comparisons" style={{ marginTop: "var(--nlc-space-4)" }}>
        <Section title="Compare with car loan" description="Turn on to add a car-loan pathway to the comparison." defaultOpen>
          <YesNoToggle label="Enable car loan comparison" value={inputs.compareWithCarLoan ? "Yes" : "No"} onChange={(v) => set("compareWithCarLoan", v === "Yes")} />
          {inputs.compareWithCarLoan && (
            <>
              <CurrencyField label="Initial deposit amount" value={inputs.carLoanInitialDeposit} onChange={(v) => set("carLoanInitialDeposit", v)} />
              <div style={{ fontSize: 12, color: "var(--nlc-text-muted)", marginBottom: 12 }}>
                <b>Loan term</b> is forced to match lease duration ({inputs.leaseDurationYears} years) above. If you want to compare a
                different loan term to the lease term, set up two separate quotes with the lengths you want, save them, and use the{" "}
                <b>Compare</b> tab to juxtapose the outcomes.
              </div>
              <PercentField label="Interest rate" value={inputs.carLoanInterestRatePct} onChange={(v) => set("carLoanInterestRatePct", v)} decimals={2} hint="Use the actual interest rate, not the comparison rate." />
              <CurrencyField label="Monthly fee" value={inputs.carLoanMonthlyFee} onChange={(v) => set("carLoanMonthlyFee", v)} />
            </>
          )}
        </Section>

        <Section title="Compare with keeping current car" description="Turn on to add a keep-current-car pathway to the comparison." defaultOpen>
          <YesNoToggle label="Enable keep-current-car comparison" value={inputs.compareWithCurrentCar ? "Yes" : "No"} onChange={(v) => set("compareWithCurrentCar", v === "Yes")} />
          {inputs.compareWithCurrentCar && (
            <>
              <CurrencyField label="Current market value" value={inputs.currentCarMarketValueNow} onChange={(v) => set("currentCarMarketValueNow", v)} hint="Look up carsales.com.au or similar." />
              <CurrencyField label="Estimated market value after 5 years" value={inputs.currentCarMarketValueAtEnd} onChange={(v) => set("currentCarMarketValueAtEnd", v)} hint={fiveYearNote(inputs.leaseDurationYears) ?? undefined} />
              <div style={{ fontSize: 12, fontWeight: 700, color: "var(--nlc-text-muted)", marginBottom: 10 }}>Annual running cost (inc GST)</div>
              <CurrencyField label="Service / maintenance / tyres" value={inputs.currentServiceMaintTyresAnnual} onChange={(v) => set("currentServiceMaintTyresAnnual", v)} />
              <CurrencyField label="Registration" value={inputs.currentRegistrationAnnual} onChange={(v) => set("currentRegistrationAnnual", v)} />
              <CurrencyField label="Fuel" value={inputs.currentFuelAnnual} onChange={(v) => set("currentFuelAnnual", v)} />
              <CurrencyField label="Insurance" value={inputs.currentInsuranceAnnual} onChange={(v) => set("currentInsuranceAnnual", v)} />
            </>
          )}
        </Section>
      </div>
    </>
  );
}
