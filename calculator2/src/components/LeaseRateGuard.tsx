import { useEffect, useRef, useState } from "react";
import type { Inputs } from "@engine/types";
import {
  effectiveAnnualRateFromFortnightlyLease,
  financedForRateExGst,
  fortnightlyLeaseFromEffectiveAnnualRate,
} from "@engine/effectiveinterest";
import { CurrencyField } from "./ui/Field";
import { InfoTooltip } from "./ui/InfoTooltip";
import { LeaseAdjustModal } from "./LeaseAdjustModal";
import { GST_NOT_PASSED_ARTICLE, PAYMENT_TIMING_NOTE, gstNotPassedOn, leaseRates, paymentGstMult } from "../financeRate";
import { trackEvent, trackOncePerSession } from "../utils/analytics";
import { articleForPct } from "../utils/format";
import { noteInputChange } from "../state/engagement";
import { HIGH_RATE_WARN } from "../assumptions";

function formatMoney(x: number): string {
  return `$ ${x.toLocaleString("en-AU", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
}
function formatPct(x: number): string {
  return Number.isFinite(x) ? `${(x * 100).toFixed(2)}%` : "—";
}

/**
 * Pure guard-bounds calculation, exported for direct unit testing (see
 * tests/lease-rate-guard.test.ts) — the plausible fortnightly-payment range
 * (0.1%-30% p.a. effective rate) and the live rate implied by the current
 * vehicleLeasePerFn. When GST isn't passed on, vehicleLeasePerFn is inc GST:
 * the rate comes from the ex GST payment and the bounds are given inc GST, like
 * the field (see financeRate.ts).
 */
export function computeLeaseGuardBounds(inputs: Inputs): { minFn: number; maxFn: number; liveRate: number } {
  const leaseYears = Math.max(1, Math.min(5, Math.round(inputs.leaseDurationYears)));
  const deferMonths = Math.max(0, Math.round(inputs.monthsDeferred));
  const financedExGst = financedForRateExGst(inputs);
  const residualExGst = inputs.residualValueExGst;
  const mult = paymentGstMult(inputs);

  const liveRate = (() => {
    try {
      return effectiveAnnualRateFromFortnightlyLease({
        financedAmountExGst: financedExGst,
        residualValueExGst: residualExGst,
        leaseYears,
        deferMonths,
        fortnightlyLeasePayment: Math.max(0, inputs.vehicleLeasePerFn) / mult,
      });
    } catch {
      return NaN;
    }
  })();

  const minFn = (() => {
    try {
      return mult * fortnightlyLeaseFromEffectiveAnnualRate({ financedAmountExGst: financedExGst, residualValueExGst: residualExGst, leaseYears, deferMonths, effectiveAnnualRate: 0.001 });
    } catch {
      return NaN;
    }
  })();
  const maxFn = (() => {
    try {
      return mult * fortnightlyLeaseFromEffectiveAnnualRate({ financedAmountExGst: financedExGst, residualValueExGst: residualExGst, leaseYears, deferMonths, effectiveAnnualRate: 0.3 });
    } catch {
      return NaN;
    }
  })();

  return { minFn, maxFn, liveRate };
}

/**
 * Next rate on the 0.1% grid in `dir`'s direction, clamped to 0.1%-30%. The solver behind
 * liveRate stops within $0.001 of the payment, which on a small loan leaves the rate up to
 * ~0.0003% off the grid (e.g. 9.8004%). The tolerance must exceed that, or a rate just above
 * a grid point steps back onto itself and the arrow appears stuck. 0.005% is still well
 * below the 0.01% the display shows.
 */
export function nextNudgeRate(liveRate: number, dir: 1 | -1): number {
  const curTimes10 = liveRate * 1000;
  const EPS = 0.05;
  const nearest = Math.round(curTimes10);
  const onGrid = Math.abs(curTimes10 - nearest) < EPS;
  const baseTimes10 = onGrid ? nearest : dir > 0 ? Math.floor(curTimes10) : Math.ceil(curTimes10);
  return Math.max(0.1, Math.min(30, (baseTimes10 + dir) / 10)) / 100;
}

/**
 * The vehicleLeasePerFn one rate step away, or null if the live rate can't be computed.
 * liveRate is solved from vehicleLeasePerFn alone, so the luxury vehicle adjustment is not
 * subtracted here (doing so made each step jump ~2% when an adjustment was entered).
 */
export function nudgedVehicleLeasePerFn(inputs: Inputs, dir: 1 | -1): number | null {
  const { liveRate } = computeLeaseGuardBounds(inputs);
  if (!Number.isFinite(liveRate)) return null;
  try {
    return Math.max(
      0,
      paymentGstMult(inputs) * fortnightlyLeaseFromEffectiveAnnualRate({
        financedAmountExGst: financedForRateExGst(inputs),
        residualValueExGst: inputs.residualValueExGst,
        leaseYears: Math.max(1, Math.min(5, Math.round(inputs.leaseDurationYears))),
        deferMonths: Math.max(0, Math.round(inputs.monthsDeferred)),
        effectiveAnnualRate: nextNudgeRate(liveRate, dir),
      }),
    );
  } catch {
    return null;
  }
}

/**
 * Ported from calculator/src/App.tsx's "lease quote safeguard" (lines ~800-919)
 * and the matching display block in InputsPanel.tsx (~lines 905-1083): rejects a
 * fortnightly lease payment that implies an effective rate outside 0.1%-30% p.a.
 * (almost certainly a typo or unit mistake — e.g. entering the monthly amount
 * instead of fortnightly), and separately flags rates above 10% as "worth
 * checking whether a BYO lease is available" even when accepted. Also ports the
 * ±0.1% rate-nudge steppers (v1 InputsPanel.tsx ~110-156, 948-1051 + App.tsx's
 * recompute handler ~949-1010) — implemented locally here rather than via v1's
 * cross-component CustomEvent, since this component already owns both the rate
 * display and setInputs.
 */
export function LeaseRateGuard(props: {
  inputs: Inputs;
  setInputs: React.Dispatch<React.SetStateAction<Inputs>>;
  vehicleLeasePeriodMode: "perFn" | "perMonth";
  onVehicleLeasePeriodModeChange: (mode: "perFn" | "perMonth") => void;
  onNavigateToDetails?: (anchorId?: string) => void;
}) {
  const { inputs, setInputs, vehicleLeasePeriodMode, onVehicleLeasePeriodModeChange } = props;
  const [guardMsg, setGuardMsg] = useState("");
  const [editingPayment, setEditingPayment] = useState(false);
  const isMonthly = vehicleLeasePeriodMode === "perMonth";

  const { minFn, maxFn, liveRate } = computeLeaseGuardBounds(inputs);
  const noGst = gstNotPassedOn(inputs);
  const asIfRate = leaseRates(inputs).asIfPassedOn;

  // If the guard basis changes (lease term, defer months, financed amount...), refresh a
  // currently-shown rejection message so it doesn't quote a stale plausible range.
  useEffect(() => {
    setGuardMsg((prev) => {
      if (!prev || !prev.startsWith("Rejected:")) return prev;
      if (!Number.isFinite(minFn) || !Number.isFinite(maxFn)) return "";
      return `Rejected: outside plausible range (${formatMoney(minFn)} to ${formatMoney(maxFn)}) given 0.1%–30% effective rate.`;
    });
  }, [minFn, maxFn]);

  // Shared commit path for both direct field edits and rate-nudge steps — `perFn` is always
  // in canonical per-fortnight units by this point.
  function commitPerFn(perFn: number) {
    const clamped = Math.max(0, perFn);
    trackOncePerSession("calculator_started", "calculator_started", { field: "vehicleLeasePerFn" });
    trackEvent("input_changed", { field: "vehicleLeasePerFn" });
    noteInputChange("vehicleLeasePerFn");

    if (!Number.isFinite(minFn) || !Number.isFinite(maxFn)) {
      setInputs((p) => ({ ...p, vehicleLeasePerFn: clamped }));
      setGuardMsg("");
      return;
    }

    if (clamped < minFn || clamped > maxFn) {
      setGuardMsg(`Rejected: outside plausible range (${formatMoney(minFn)} to ${formatMoney(maxFn)}) given 0.1%–30% effective rate.`);
      return;
    }

    setInputs((p) => ({ ...p, vehicleLeasePerFn: clamped }));
    setGuardMsg("");
  }

  // `next` arrives in whichever period the field is currently displaying — convert to the
  // canonical per-fortnight figure (12 months = 26 fortnights) before validating/storing.
  function handleChange(next: number) {
    commitPerFn(isMonthly ? (next * 12) / 26 : next);
  }

  // ── Rate-nudge steppers (±0.1%) ──────────────────────────────────────────
  const [hoveredArrow, setHoveredArrow] = useState<"up" | "down" | null>(null);
  const nudgeTimeoutRef = useRef<number | null>(null);
  const nudgeIntervalRef = useRef<number | null>(null);
  const guardSnapRef = useRef({ liveRate, minFn, maxFn, inputs });
  guardSnapRef.current = { liveRate, minFn, maxFn, inputs };

  function clearNudgeTimers() {
    if (nudgeTimeoutRef.current !== null) {
      window.clearTimeout(nudgeTimeoutRef.current);
      nudgeTimeoutRef.current = null;
    }
    if (nudgeIntervalRef.current !== null) {
      window.clearInterval(nudgeIntervalRef.current);
      nudgeIntervalRef.current = null;
    }
  }

  // Steps the live rate to the next 0.1% grid point in `dir`'s direction and recomputes
  // vehicleLeasePerFn from it (see nudgedVehicleLeasePerFn).
  function nudgeRate(dir: 1 | -1) {
    const next = nudgedVehicleLeasePerFn(guardSnapRef.current.inputs, dir);
    if (next !== null) commitPerFn(next);
  }

  function startNudgeRepeat(dir: 1 | -1) {
    nudgeRate(dir);
    clearNudgeTimers();
    nudgeTimeoutRef.current = window.setTimeout(() => {
      nudgeIntervalRef.current = window.setInterval(() => nudgeRate(dir), 110);
    }, 320);
  }

  function stopNudgeRepeat() {
    clearNudgeTimers();
    setHoveredArrow(null);
  }

  useEffect(() => () => clearNudgeTimers(), []);

  const displayValue = isMonthly ? (inputs.vehicleLeasePerFn * 26) / 12 : inputs.vehicleLeasePerFn;
  const [leaseAdjModalOpen, setLeaseAdjModalOpen] = useState(false);

  return (
    <div>
      <CurrencyField
        label={
          <div>
            <div>Vehicle finance ({noGst ? "inc GST" : "ex GST"})</div>
            <div className="nlc-pill-group" role="group" aria-label="Vehicle finance period" style={{ marginTop: 6 }}>
              {(["perFn", "perMonth"] as const).map((mode) => (
                <button
                  key={mode}
                  type="button"
                  className="nlc-pill-group__btn"
                  aria-pressed={vehicleLeasePeriodMode === mode}
                  onClick={() => onVehicleLeasePeriodModeChange(mode)}
                  style={{ padding: "4px 12px", fontSize: 12 }}
                >
                  {mode === "perFn" ? "Per fortnight" : "Per month"}
                </button>
              ))}
            </div>
          </div>
        }
        tooltip={
          <InfoTooltip
            text={
              (noGst
                ? "Pre-tax, inc-GST amount: your employer doesn't pass on GST (set under running costs), so you pay the GST on the finance too. "
                : "Pre-tax, ex-GST amount. ") +
              "Include ONLY the vehicle finance/lease portion of your quote — not the total packaged amount, which also includes running costs (fuel/electricity, insurance, rego, servicing, management fees, etc).\n\n" +
              "Enter the figure per fortnight or per month, whichever matches your quote — the conversion (12 months = 26 fortnights) is applied automatically."
            }
          />
        }
        value={displayValue}
        onChange={handleChange}
        onFocusChange={setEditingPayment}
        error={editingPayment ? undefined : guardMsg || undefined}
      />
      <div style={{ display: "flex", justifyContent: "flex-end", marginTop: -10, marginBottom: 10 }}>
        <button
          type="button"
          onClick={() => setLeaseAdjModalOpen(true)}
          style={{ padding: 0, border: "none", background: "transparent", cursor: "pointer", fontSize: 10, color: "var(--nlc-text-muted)", opacity: 0.7, textDecoration: "underline", textUnderlineOffset: 2, fontWeight: 500 }}
        >
          Smart Leasing / MillarX customer?
        </button>
      </div>
      {leaseAdjModalOpen && (
        <LeaseAdjustModal
          leaseDurationYears={inputs.leaseDurationYears}
          initialDeferMonths={inputs.monthsDeferred}
          gstNotPassedOn={noGst}
          onClose={() => setLeaseAdjModalOpen(false)}
          onApply={(adjustedFn) => {
            commitPerFn(adjustedFn);
            setLeaseAdjModalOpen(false);
          }}
        />
      )}
      <div
        style={{
          marginTop: -8,
          marginBottom: 16,
          padding: "8px 10px",
          borderRadius: "var(--nlc-radius-md)",
          border: guardMsg && !editingPayment ? "1px solid var(--nlc-bad)" : "1px solid var(--nlc-border-mid)",
          background: guardMsg && !editingPayment ? "var(--nlc-bad-light)" : "var(--nlc-bg-sunken)",
          fontSize: 12,
          lineHeight: 1.5,
        }}
      >
        <div style={{ display: "flex", alignItems: "center", gap: 6, flexWrap: "wrap" }}>
          {props.onNavigateToDetails ? (
            <button
              type="button"
              onClick={() => props.onNavigateToDetails!("details-section-3-effective-interest-rate")}
              style={{ padding: 0, border: "none", background: "none", cursor: "pointer", font: "inherit", fontWeight: 700, color: "inherit", textDecoration: "underline" }}
            >
              Effective interest rate:
            </button>
          ) : (
            <span style={{ fontWeight: 700 }}>Effective interest rate:</span>
          )}
          <span style={{ fontWeight: 800 }}>{formatPct(liveRate)}</span>
          <InfoTooltip
            width={440}
            text={
              "Calculation caveats:\n\n" +
              "1. Extras financed with the car: this rate assumes the amount financed is just the car and its fees. If your quote also finances lease protection, small damage repair or other extras, enter them in “Extras financed with the car”; first-year insurance goes with the documentation fee. Left out, they make the rate here read too high. Guided mode asks for these on the providers we've reviewed (e.g. Maxxia, Oly, RemServ, Autopia, Smart Leasing). Comparing with another quote is only fair if both finance the same extras.\n\n" +
              "2. Residual value method mismatch: the two common residual value methods (Method 1: financed amount minus doc fee; Method 2: vehicle base cost before on-road) produce different dollar residuals for the same percentage. This means two financiers quoting the same effective interest rate are not directly comparable if they use different residual methods — a 9% rate under Method 1 is economically different from a 9% rate under Method 2.\n\n" +
              "3. Atypical lease structure (Smart Leasing / MillarX): this calculator assumes averaged payroll deductions across the lease term. Some providers structure quotes differently — for example, on a 5-year term there may be 59 actual lease rentals but 60 payroll deductions, with the extra deduction held as a refundable budget reserve for running costs. Entering the quoted figure directly will produce a misleading effective interest rate. Smart Leasing and MillarX customers: use the \"Smart Leasing / MillarX customer?\" adjustment link just below the lease input — it scales your quoted figure to the finance-only amount this calculator expects.\n\n" +
              "4. Payment timing: " + PAYMENT_TIMING_NOTE
            }
          />

          <span className="nlc-rate-stepper" title="Adjust the rate; the lease payment updates to match">
            <button
              type="button"
              className="nlc-rate-step"
              data-active={hoveredArrow === "down" || undefined}
              onPointerDown={(e) => {
                e.preventDefault();
                try {
                  e.currentTarget.setPointerCapture(e.pointerId);
                } catch {
                  // ignore
                }
                setHoveredArrow("down");
                startNudgeRepeat(-1);
              }}
              onPointerUp={stopNudgeRepeat}
              onPointerCancel={stopNudgeRepeat}
              onPointerLeave={stopNudgeRepeat}
              onKeyDown={(e) => {
                if (e.key === "Enter" || e.key === " ") {
                  e.preventDefault();
                  nudgeRate(-1);
                }
              }}
              onContextMenu={(e) => e.preventDefault()}
              title="Decrease effective interest rate by 0.1%"
              aria-label="Decrease effective interest rate by 0.1%"
            >
              −
            </button>
            <button
              type="button"
              className="nlc-rate-step"
              data-active={hoveredArrow === "up" || undefined}
              onPointerDown={(e) => {
                e.preventDefault();
                try {
                  e.currentTarget.setPointerCapture(e.pointerId);
                } catch {
                  // ignore
                }
                setHoveredArrow("up");
                startNudgeRepeat(1);
              }}
              onPointerUp={stopNudgeRepeat}
              onPointerCancel={stopNudgeRepeat}
              onPointerLeave={stopNudgeRepeat}
              onKeyDown={(e) => {
                if (e.key === "Enter" || e.key === " ") {
                  e.preventDefault();
                  nudgeRate(1);
                }
              }}
              onContextMenu={(e) => e.preventDefault()}
              title="Increase effective interest rate by 0.1%"
              aria-label="Increase effective interest rate by 0.1%"
            >
              +
            </button>
          </span>
        </div>

        {asIfRate !== null && Number.isFinite(liveRate) && (
          <div style={{ marginTop: 4, display: "flex", alignItems: "center", gap: 6, flexWrap: "wrap" }}>
            <span>GST not passed on: you pay what {articleForPct(asIfRate)}</span>
            <span style={{ fontWeight: 800 }}>{formatPct(asIfRate)}</span>
            <span>lease costs elsewhere</span>
            <InfoTooltip
              width={360}
              text={
                `Your finance rate is ${formatPct(liveRate)}: that is what the financier charges, worked out from your payment without GST. ` +
                `Your employer doesn't pass on GST, so you also pay the GST on each payment. ` +
                `Someone whose employer does pass on GST would pay as much as you only on a ${formatPct(asIfRate)} lease for the same car.\n\n` +
                `[Read more](${GST_NOT_PASSED_ARTICLE})`
              }
            />
          </div>
        )}

        {!editingPayment && Number.isFinite(liveRate) && liveRate > HIGH_RATE_WARN && (
          <div style={{ marginTop: 6, color: "var(--nlc-warn)", fontWeight: 600 }}>
            High rate — it may be worth checking whether your employer supports a{" "}
            <a href="/tools/byo-employer-check/" target="_blank" rel="noopener">
              self-managed (BYO) novated lease
            </a>
            , which typically carries a lower effective rate.
          </div>
        )}
      </div>
    </div>
  );
}
