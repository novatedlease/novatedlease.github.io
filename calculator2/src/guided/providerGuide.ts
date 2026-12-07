import type { QuoteKey } from "./QuoteDiagram";
import { GST_EXEMPT_CAP } from "@engine/ato";
import quoteImages from "../../../docs/assets/images/quote-guide/manifest.json";

/**
 * Optional "Who is your quote from?" answer and the dated, per-field pointers shown for it.
 * Design: notes/archive/PROVIDER_PICKER_DESIGN_2026-11.md (issue 16). Reviewed providers can show
 * redacted quote-page previews; all customer values and identifying details are removed.
 */
export const PROVIDERS = [
  { id: "smartleasing", label: "Smart Leasing" },
  { id: "sgfleet", label: "SG Fleet" },
  { id: "maxxia", label: "Maxxia" },
  { id: "paywise", label: "Paywise" },
  // Smartsalary and Smart Leasing are one company ("Smart") with one quote layout: picking it gives
  // Smart Leasing's guidance (GuidedMode maps it on selection). Kept so readers find the name.
  { id: "smartsalary", label: "Smartsalary (Smart)" },
  { id: "alliance", label: "Alliance Leasing" },
  { id: "autopia", label: "Autopia" },
  { id: "carbon", label: "CarBon" },
  { id: "clearlease", label: "Clear Lease" },
  { id: "customfleet", label: "Custom Fleet" },
  { id: "driva", label: "Driva" },
  { id: "easi", label: "Easi (EasiFleet)" },
  { id: "eziway", label: "Eziway" },
  { id: "fingo", label: "Fingo" },
  { id: "flare", label: "Flare" },
  { id: "fleetpartners", label: "FleetPartners" },
  { id: "insideedge", label: "Inside Edge" },
  { id: "kooya", label: "Kooya" },
  { id: "leaseexpress", label: "LeaseExpress" },
  { id: "leaselab", label: "LeaseLab" },
  { id: "leaseplus", label: "LeasePLUS" },
  { id: "lendly", label: "Lendly" },
  { id: "millarx", label: "MillarX" },
  { id: "nla", label: "Novated Lease Australia (NLA)" },
  { id: "oly", label: "Oly" },
  { id: "orix", label: "ORIX" },
  { id: "positive", label: "Positive Salary Packaging" },
  { id: "remserv", label: "RemServ" },
  { id: "remunerator", label: "Remunerator" },
  { id: "simplygreen", label: "Simplygreen" },
  { id: "spa", label: "Salary Packaging Australia (S.P.A.)" },
  { id: "statewide", label: "Statewide Novated Leasing" },
  { id: "toyotafleet", label: "Toyota Fleet Management" },
  { id: "vehiclesolutions", label: "Vehicle Solutions" },
  { id: "other", label: "Other / not listed" },
] as const;

export type ProviderId = (typeof PROVIDERS)[number]["id"];

/**
 * The providers whose quotes appear most in the Reddit archive, repeated at the top of the list:
 * posts with the provider named in a quote image (Nov 2026) were SG Fleet 132, Smart Leasing 108
 * and Maxxia 84, then a near tie of Flare 32, Paywise 26 and FleetPartners 26. Only the three
 * clear leaders are listed (owner, 15 Nov 2026); picking two from the tie would overstate it.
 */
export const POPULAR: ProviderId[] = ["smartleasing", "sgfleet", "maxxia"];

/** Names that are another provider's quote layout: choosing one selects that provider. */
export const PROVIDER_ALIAS: Partial<Record<ProviderId, ProviderId>> = { smartsalary: "smartleasing" };

/** Providers with a guide of their own: everyone except "Other" and the aliases above. */
export const GUIDED_PROVIDERS = PROVIDERS.filter((p) => p.id !== "other" && !PROVIDER_ALIAS[p.id]);

/** The reviewed layouts give a printed drive-away total or a clear sum of printed lines. */
const DRIVEAWAY_QUOTE_METHOD = new Set<ProviderId>([
  "sgfleet", "millarx", "flare", "kooya", "maxxia", "fleetpartners", "alliance",
  "easi", "autopia", "clearlease", "customfleet", "spa", "driva", "fingo",
  "toyotafleet", "simplygreen", "vehiclesolutions", "lendly", "leaselab", "nla",
  "insideedge", "statewide", "positive", "eziway",
  // ORIX: the drive-away is the sum of its price rows (see its pointer). Its residual is set on the capital cost *including* the fee,
  // so backing the drive-away out of the residual would count the fee twice (owner decision 2026-12-01).
  "orix",
]);

export function showResidualDriveawayHelper(provider: ProviderId | null): boolean {
  return !(provider && DRIVEAWAY_QUOTE_METHOD.has(PROVIDER_ALIAS[provider] ?? provider));
}

export function providerLabel(id: ProviderId): string {
  return PROVIDERS.find((p) => p.id === id)?.label ?? id;
}

/** "a" or "an" before a provider name: acronyms are read letter by letter ("an SG Fleet", "an ORIX"). */
export function articleFor(label: string): "a" | "an" {
  if (/^[A-Z]{2}/.test(label)) return /^[AEFHILMNORSX]/.test(label) ? "an" : "a";
  return /^[AEIOU]/i.test(label) ? "an" : "a";
}

/**
 * Lower GST-reduced price labels that can be mistaken for a drive-away total. The amber drive-away
 * pointer for each of these providers says which line to use instead; the red check points to it.
 */
export const DRIVEAWAY_TRAP_LABELS: Partial<Record<ProviderId, { wrong: string }>> = {
  flare: { wrong: "Vehicle cost — Flare Cars driveaway cost" },
  oly: { wrong: "Oly driveaway price" },
  fingo: { wrong: "Your car price (drive away price when financed)" },
  spa: { wrong: "Novated lease purchase price (excluding GST)" },
  driva: { wrong: "Effective novated vehicle price" },
  lendly: { wrong: "Total Price (ex. GST)" },
  kooya: { wrong: "Price (ex. GST)" },
  clearlease: { wrong: "Vehicle Finance Amount" },
};

/** True for the two providers whose per-pay figure needs the budget-reserve correction. */
export function isSmartOrMillarx(id: ProviderId | null): boolean {
  return id === "smartleasing" || id === "millarx";
}

/** A provider we know, as opposed to skipping the question or "Other / not listed". */
export function isNamedProvider(id: ProviderId | null): id is ProviderId {
  return id !== null && id !== "other";
}

/** "mileage" has a marked crop and a text line (mileageLine.ts) but no written pointer in the guides. */
export type GuideField = QuoteKey | "insurance" | "fees" | "mileage" | "financedInsurance" | "amountFinanced" | "brokerage" | "financedCovers";

export type Pointer = {
  field: GuideField;
  kind?: "trap" | "locate" | "missing";
  /** One or two short sentences, worded "If you see X, …". Plain text. */
  text: string;
  /** Optional nuance, shown in a tooltip. */
  more?: string;
  /** The field isn't on the provider's example, so there's no picture to show. */
  notShown?: boolean;
  /**
   * The same sentence for every provider, repeating a control already on screen ("Not sure",
   * "no fee ($0)"). Articles list it; Guided leaves it out (UX review 14 Nov 2026, item 15).
   */
  boilerplate?: boolean;
  /** A marked picture for a not-shown line, e.g. a line to work the figure out from. */
  example?: FieldExample;
};

/** Specific entries where a plausible quote figure would mislead the calculator. */
export const TRAP_FIELDS: Partial<Record<ProviderId, GuideField[]>> = {
  sgfleet: ["payment", "baseValue", "docFee"],
  millarx: ["payment"], smartleasing: ["payment"],
  flare: ["driveaway"], oly: ["driveaway"],
  fleetpartners: ["docFee"],
  alliance: ["driveaway"],
  remunerator: ["driveaway", "payment"], easi: ["payment"],
  autopia: ["baseValue"], leaselab: ["driveaway"],
  spa: ["driveaway", "baseValue"],
  driva: ["driveaway"], fingo: ["driveaway"],
  leaseexpress: ["driveaway"], lendly: ["driveaway"],
  insideedge: ["driveaway", "docFee"],
  nla: ["payment", "fees"],
  carbon: ["payment"],
  statewide: ["payment"],
  leaseplus: ["driveaway", "payment"],
  positive: ["payment"],
  eziway: ["payment"],
  orix: ["baseValue", "driveaway"],
  kooya: ["driveaway", "payment"],
  clearlease: ["driveaway", "payment"],
  remserv: ["financedInsurance"],
  maxxia: ["driveaway"],
};

function withKind(id: ProviderId, pointer: Pointer): Pointer {
  return { ...pointer, kind: pointer.kind ?? (pointer.notShown ? "missing" : TRAP_FIELDS[id]?.includes(pointer.field) ? "trap" : "locate") };
}

/** Payment pointers never state a GST basis: it can differ between employers on one provider's quotes. */
const PAYMENT_GST_NOTE =
  "Whether the payment includes GST can depend on your employer. Check the headings and footnotes on your own quote.";

export type ProviderGuide = {
  id: ProviderId;
  /** Month of the newest quote layout these pointers were checked against, "YYYY-MM". */
  seen: string;
  /** Reddit post ids the pointers were checked against. Kept out of the UI. */
  sources: string[];
  /** Includes a private, representative-supplied layout when greater than Reddit sources. */
  sourceCount?: number;
  pointers: Pointer[];
};

export const GUIDES: ProviderGuide[] = [
  {
    id: "sgfleet",
    seen: "2026-11",
    sources: ["1xrc93u", "1xp7rio", "1xoemj6"],
    pointers: [
      {
        field: "payment",
        text: "Use “Lease rental” per pay. Don't use “Monthly lease rental”: it may cover fewer payments than the lease has months.",
        more: `The per-pay “Lease rental” spreads the same total over the whole lease, which is how the calculator reads every payment.\n\n${PAYMENT_GST_NOTE}`,
      },
      {
        field: "defer",
        text: "If you see “payable as 34 payments” on a 36-month lease, that's a 2-month deferral (36 − 34).",
      },
      {
        field: "baseValue",
        text: "Look for “FBT Base Value” in the FBT section, which may be on a later page. Don't use “Vehicle on-road cost”.",
        more: "If your quote does not show the FBT line, ask SG Fleet for its FBT base value.",
      },
      {
        field: "driveaway",
        text: "Use “Vehicle on-road cost (incl. GST)” under “Lease details”, plus “Accessories (incl. GST)” if shown.",
        more: "Use the full on-road price. “FBT Base Value” and “Total amount financed” are different figures.",
      },
      {
        field: "docFee",
        text: "Add the MDR membership, establishment and PPSR fees under “Lease details”, then divide by 1.1: they are printed including GST.",
        more: "On older quotes these are the “Plus …” lines under “Finance breakdown”. They're financed with the car, so leaving them out understates the amount financed and overstates the rate.\n\nThe “GST” line takes the GST off these fees as well as the car, which is why you divide by 1.1.\n\nTo check: drive-away + the fees as printed − “GST” should equal “Total amount financed”.\n\nIf you'd buy the MDR membership anyway when paying cash, add it to the drive-away price instead. The rate is the same either way; only the cash comparison changes.",
      },
      {
        field: "luxAdj",
        text: "If you see “Luxury levy” or “Luxury vehicle adjustment”, that's this line.",
      },
      {
        field: "running",
        text: "The package lines are per pay. Choose your pay frequency.",
      },
    ],
  },
  {
    id: "millarx",
    seen: "2026-10",
    sources: ["1xcd4xa", "1xj7w9y", "1x6ikxh"],
    pointers: [
      { field: "driveaway", text: "Use “DRIVE AWAY” on the cover. You can also check “On-road price” under “What you’re financing”." },
      {
        field: "defer",
        text: "If you see “$X/mth × 58” on a 60-month lease, that's a 2-month deferral (60 − 58). “× 59” means 1.",
      },
      {
        field: "payment",
        text: "Use the fortnightly payment or “$X/mth × N” with its matching period, then run the correction tool.",
        more: "If your quote says “Finance + fee”, subtract the management fee first. The fortnightly amount spreads the monthly figure over the whole term; the correction tool removes the extra.",
      },
      {
        field: "docFee",
        text: "If you see “Setup fee” under “What you're financing”, that's this fee.",
      },
      {
        field: "residual",
        text: "If you see “Balloon (ex GST)”, choose Excluding GST.",
      },
    ],
  },
  {
    id: "smartleasing",
    seen: "2026-11",
    sources: ["1xsbbfa", "1xp1cee", "1xocshn", "1xs7vho"],
    pointers: [
      {
        field: "driveaway",
        text: "Smart Leasing quotes don't show a drive-away total. Get it from your car invoice, or work it out from the residual.",
        more: "Use the dealer's full on-road price including GST. Do not substitute FBT base value, a GST saving or a lease payment.",
        notShown: true,
      },
      {
        field: "payment",
        text: "Use “Lease payment” or “Lease per month”, then run the correction tool. Both need it.",
        more: "Smart Leasing collects the fortnightly figure as though there were 60 monthly payments while 58 go to the financier.",
      },
      {
        field: "defer",
        text: "If you see “Months deferred”, use that number.",
      },
      {
        field: "docFee",
        text: "Look for “documentation fee” on the terms page. If it includes GST, divide by 1.1.",
        more: "The same clause states the total amount financed. Enter that in the next box, not here.",
      },
      {
        field: "amountFinanced",
        text: "Find “total amount financed” at the start of the same terms clause.",
        boilerplate: true,
        more: "Optional but worth entering. It can include accessories and covers that aren't itemised on the quote, and Smart's own brokerage. We work out how much sits above the car and fee, then ask how much of it is brokerage. Leave it blank if you can't find it.",
      },
      {
        field: "residual",
        text: "If you see “Residual ex GST” and “Residual inc GST”, use either and choose the matching answer.",
      },
      {
        field: "luxAdj",
        text: "If you see “Add: Luxury Adjustment (LVA)” under “Running Cost Budgets”, that's this line.",
        more: "It is a small amount, below “Add: Fringe Benefits Tax”. Use the Monthly or Annually figure, and choose the matching frequency.",
      },
    ],
  },
  {
    id: "flare",
    seen: "2026-11",
    sources: ["1xrpgvb", "1xptqzg"],
    pointers: [
      {
        field: "driveaway",
        text: "If you see “Vehicle cost — Flare Cars driveaway cost”, don't use it: it has the GST saving taken off. Use “Total on-road price”.",
      },
      {
        field: "payment",
        text: "Use “Finance” under “Budgeted running costs”. The period is the “Pay frequency”: weekly, fortnightly or monthly.",
        more: PAYMENT_GST_NOTE,
      },
    ],
  },
  {
    id: "insideedge",
    seen: "2026-05",
    sources: ["1p2wqvv", "1t2cg4z", "1t9nkbk"],
    pointers: [
      { field: "baseValue", text: "Use “FBT Base Value” under “Car & lease details” on The Details page." },
      { field: "driveaway", text: "Use “Purchase Price” on The Basics page. Check it includes on-road costs. Don't use “Purchase Price (ex GST)” on The Details page.", more: "On the quotes checked, the Basics purchase price matched the on-road price. If yours has a discount or differs from “RRP (inc On-Roads)”, confirm the final amount with Inside Edge." },
      { field: "term", text: "Use “Lease Term” on either The Basics or The Details page." },
      { field: "residual", text: "Use “Residual Value (ex GST)” on The Details page and choose Excluding GST. The Basics page also shows a residual without a GST label." },
      { field: "payment", text: "Use “Lease Rental” under “What are my running costs?” on The Basics page. Match the period and GST basis to your quote's heading.", more: PAYMENT_GST_NOTE },
      { field: "running", text: "Use the budget lines under “Car Running Costs” on The Basics page. Match the period and GST basis to its heading. Leave out totals." },
      { field: "fees", text: "Add “Management Fee” and recurring “Finance Documentation” from The Basics page. Both sit under its running-cost heading." },
      { field: "docFee", text: "If “Finance Documentation” is monthly, add it to management fees. Enter a one-off documentation fee only if listed separately." },
    ],
  },
  {
    id: "carbon",
    seen: "2026-11",
    sources: ["1s8dvmb", "1tglqjr", "1xgrene"],
    sourceCount: 4,
    pointers: [
      { field: "driveaway", text: "Newer quote: use “Drive-Away Price” after “Effective Interest Rate”. It says “on-road, incl. GST”.", example: {
        image: "/assets/images/quote-guide/carbon/field-driveaway-nov2026.webp",
        fullPage: "/assets/images/quote-guide/carbon/redacted-quote-nov2026.webp",
        alt: "Redacted newer CarBon quote with Drive-Away Price marked as field 2",
        caption: "Field 2 marks Drive-Away Price on the newer CarBon quote. Figures and identifying details removed.",
      } },
      { field: "driveaway", text: "Older quote: use “Drive away cost” beside the vehicle details, if printed. If neither line appears, work it out from the residual.", example: {
        image: "/assets/images/quote-guide/carbon/field-driveaway.webp",
        fullPage: "/assets/images/quote-guide/carbon/redacted-quote.webp",
        alt: "Redacted older CarBon quote with Drive away cost marked as field 2",
        caption: "Field 2 marks Drive away cost on an older CarBon quote.",
      } },
      { field: "term", text: "Use the term in the first line: “based on a term of … months”." },
      { field: "residual", text: "Use “Residual Value inc GST” and choose Including GST. Its percentage is in brackets." },
      { field: "payment", text: "Use “Finance” in “Budgeted Running Costs (Excluding GST)”, not “Lease payment”. The period is the “Payroll Cycle”.", more: "“Lease payment” adds the running costs to the finance. The table's heading says Excluding GST, so choose Excluding GST. “GST (ITC)” below it is the GST credit, not part of the payment.", example: {
        image: "/assets/images/quote-guide/carbon/field-payment-nov2026.webp",
        fullPage: "/assets/images/quote-guide/carbon/redacted-quote-nov2026.webp",
        alt: "CarBon quote with Finance marked 7 and Lease payment marked with a red cross",
        caption: "Copy Finance (7). The red cross marks Lease payment, which also includes running costs.",
      } },
      { field: "luxAdj", text: "Use “Luxury Car Adjustment” under “Salary Breakdown”, in the Novated column." },
      { field: "running", text: "Use the lines after “Finance” in “Budgeted Running Costs (Excluding GST)”. Choose Excluding GST, per “Payroll Cycle”.", more: "Anything listed under “Exclusions” isn't budgeted in the lease: enter what you'd expect to spend. The Fuel/Charging budget can include a monthly fleet card fee." },
      { field: "fees", text: "Use “Management Fee” in the running-cost table. If it's $0 or listed under “Exclusions”, ask who will manage the lease and what they charge.", more: "On one reviewed quote, CarBon said the fee was $0 because another company would manage the lease. A “Finance Management Fee” under Exclusions isn't in the budget; ask CarBon whether it's charged elsewhere." },
    ],
  },
  {
    id: "statewide",
    seen: "2026-11",
    sources: ["1y9opr0", "1syit9a"],
    pointers: [
      { field: "driveaway", text: "Use “Drive Away Price” on the first page. It already includes stamp duty and registration." },
      { field: "baseValue", text: "Use “FBT/Capital Value for quoting purposes” on the first page.", more: "The Queensland Government summary table calls the same figure “FBT Base Value”." },
      { field: "term", text: "Use “Lease Term” on the first page." },
      { field: "defer", text: "“34 monthly lease payments” on a 36-month lease means 2 months deferred (36 − 34).", more: "Note 11 on the Details page says the monthly payment is on a two month deferred structure." },
      { field: "docFee", text: "Use “Our Application Fee” in note 3 on the Details page. It's printed excluding GST.", more: "Stamp duty and registration in the same note are already in the drive-away price. If a Financiers Fee, Gap Insurance or Loan Protection there isn't $0, it's financed too: add it, divided by 1.1 if it includes GST." },
      { field: "residual", text: "Use “Residual Value” on the first page and choose Including GST, as printed beside it." },
      {
        field: "payment",
        text: "Use “Lease Payment” in the “fortnightly without GST” column on the Details page. Don't use the monthly payment.",
        more: "The monthly payment is made 34 times on a 36-month lease. The fortnightly figure spreads the same total over the whole lease, which is how the calculator reads every payment. The first page's “Lease payment” box shows the same fortnightly figure.\n\nThe column is headed “without GST”, so choose Excluding GST.",
      },
      { field: "running", text: "Use the lines after “Lease Payment” in the “fortnightly without GST” column. Choose Excluding GST, per fortnight.", more: "“Electricity allowance” is the charging budget. “Other Running Costs” (car wash, battery) is a buffer with no box of its own: add it to servicing if you count it as a real cost. Any unused amount is paid back to you through your pay, taxed as normal." },
      { field: "fees", text: "Use “Statewide Administration Fee” in the “fortnightly without GST” column.", more: "Queensland Government staff also pay a fortnightly salary packaging fee to RemServ or Smartsalary. Statewide's figures leave it out: add it if you know it." },
    ],
  },
  {
    id: "leaseplus",
    seen: "2026-11",
    sources: ["1y81hte", "1xxok5r", "1x5ywt5", "1wms0k6", "1wjfsdd", "1uxpda3", "1ss94dq", "1s34sgi", "1q1013a"],
    pointers: [
      { field: "baseValue", text: "Use “FBT capital value” under “Your Novated Lease” on the first page." },
      {
        field: "driveaway",
        text: "No drive-away price is printed. Add “Financed amount” and “GST saving on the car”, both on the first page, and enter the total.",
        more: "LeasePLUS finances the car less its GST saving, so adding the saving back gives the drive-away price the calculator starts from. Any fee financed with the car is already in “Financed amount”, so leave the documentation fee at $0.",
      },
      { field: "term", text: "Use “Lease term” under “Your Novated Lease”." },
      { field: "defer", text: "“60 months (58 Payments)”, or a note saying “two-month deferral basis”, means 2 months deferred." },
      { field: "residual", text: "Use “Residual inc. Gst” and choose Including GST." },
      {
        field: "payment",
        text: "Use “Lease Payment” in the Fortnightly column of “Estimated Running Costs”. Don't use the monthly payment in its note.",
        more: "The monthly payment is made fewer times than the lease has months (58 on a 60-month lease). The fortnightly figure spreads the same total over the whole lease, which is how the calculator reads every payment.\n\nThe table's total is labelled “excluding GST”.",
      },
      {
        field: "running",
        text: "Use the Fortnightly lines from “Registration & CTP” to “Other Budgeted Costs”. The table's total is labelled “excluding GST”.",
        more: "“(own)” beside roadside or insurance means you arrange it yourself, so the budget is $0. Enter what you expect to pay if you count it as a lease cost.",
      },
      { field: "fees", text: "Use “Management Fee (fixed)” in the Fortnightly column." },
    ],
  },
  {
    id: "eziway",
    seen: "2026-12",
    sources: ["1ycg3r3", "1wuxs4g", "1shfl10"],
    pointers: [
      { field: "baseValue", text: "Use “FBT VALUE” under “Your car”. Older quotes print “FBT Value” under “Your Finance”." },
      {
        field: "driveaway",
        text: "Use “TOTAL COST (inc GST)” under “Your car”. On older quotes, use “Total Cost” at the top, beside the car.",
        more: "Don't use “NET AMOUNT FINANCED” (older quotes: “Financed Amount”): it has the GST saving taken off.",
      },
      { field: "term", text: "Use “LEASE TERM” under “Your car” (older quotes: “Term of Lease”)." },
      { field: "residual", text: "Use “RESIDUAL VALUE (inc GST)” and choose Including GST." },
      {
        field: "payment",
        text: "Use “Finance” in “Your pay cycle budget”, per pay cycle. Don't use “Pre tax novated lease payment” or “Estimated effective pay cycle cost”.",
        more: "“Pre tax novated lease payment” is the whole budget: finance, running costs, fees and GST. “Estimated effective pay cycle cost” is what the lease costs you after the tax saving.\n\nOlder quotes call the budget “Itemised Budget Per Pay Cycle”. Use its “Finance” line, not “Finance Only Option”.\n\nIn the budget, the lines add up to “Net cost”, and a separate “GST” line follows.",
      },
      {
        field: "running",
        text: "Use the lines from “Fuel” to “Comprehensive insurance” in the pay cycle budget. A separate “GST” line follows them.",
        more: "“Misc” isn't explained on the quote. Ask Eziway what it covers before deciding where it goes.",
      },
      {
        field: "fees",
        text: "Use “Admin fee” in the pay cycle budget.",
        more: "On older quotes, “Eziway Admin Fee” under “Salary Packaging Snapshot” is a different amount. Use the budget's “Admin fee”, the one added into “Net cost”.",
      },
    ],
  },
  {
    id: "positive",
    seen: "2026-10",
    sources: ["1xbhgat", "1w41xta", "1vuc9k3", "oz11qm4", "1rx1tea", "1nhhael", "1nj42x0"],
    pointers: [
      { field: "baseValue", text: "Use “FBT base value” under “Taxation & Finance” on the second page." },
      { field: "driveaway", text: "Use “Total (drive way)” under “Vehicle Details”. It includes GST, stamp duty and rego." },
      { field: "term", text: "Use “Term (months)” under “Customer”." },
      { field: "defer", text: "Item 3 of the employee authorisation says the payment is “based on a 2-month deferred lease structure”: choose 2." },
      { field: "residual", text: "Use “Residual value inc GST” and choose Including GST." },
      {
        field: "payment",
        text: "Use “Lease payment” per paycycle in “Total Running Costs”, not the “Finance” box. Your pay cycle is beside “Employer pay cycle”.",
        more: "On older quotes the “Finance” box in the cost breakdown includes GST, so it's higher than the lease payment. Newer quotes label it “Finance (ex GST)”.\n\nIn “Total Running Costs”, a separate “GST” line follows the payment and budgets.",
      },
      {
        field: "running",
        text: "Use the per-paycycle lines from “Service & maintenance” to “Rego & CTP”. A separate “GST” line follows them.",
        more: "“Pretax deduction (ex. GST)” in the payroll calculation is the lease payment, these budgets and the administration fee added together.",
      },
      { field: "fees", text: "Use “Administration fee” per paycycle in “Total Running Costs”." },
      { field: "luxAdj", text: "Use “Luxury car adjustment” under “Payroll Calculation (paycycle)”." },
      {
        field: "financedInsurance",
        text: "“Comprehensive first year funded: No” means No. If yours says Yes, answer Yes and enter the “Comprehensive insurance” amount.",
        more: "Every Positive quote we checked said No. If yours says Yes, confirm with Positive that the first year's premium is added to the amount financed.",
      },
    ],
  },
  {
    id: "kooya",
    seen: "2026-08",
    sources: ["1vg13w1", "1unt2tj", "1st7ozz"],
    pointers: [
      {
        field: "driveaway",
        text: "Use “Total (drive way)”. Don't use “Price (ex. GST)”: it has the GST saving taken off.",
        more: "On the quotes we checked, “Price (ex. GST)” plus the “GST” line below it added up to “Total (drive way)”.",
      },
      {
        field: "baseValue",
        text: "Look for “FBT base value” under “Taxation & finance”, near the end of the quote.",
      },
      {
        field: "payment",
        text: "Use “Lease payment” under “Total running costs”. Don't use the “Finance” tile on page 1: it's a different figure.",
        more: `“Per paycycle” follows “Employer pay cycle” near the top. It was monthly on one quote we checked and fortnightly on another. On the quotes we checked, the tile was about a tenth higher than “Lease payment”.\n\n${PAYMENT_GST_NOTE}`,
      },
      {
        field: "defer",
        text: "If you see “based on a 2-month deferred lease structure” under “Employee authorisation”, choose 2 months.",
        more: "Only one of the quotes we checked included this section. If yours doesn't, choose “Not sure”.",
      },
      { field: "residual", text: "If you see “Residual value inc GST”, choose Including GST." },
      { field: "luxAdj", text: "If you see “Luxury car adjustment” under “Payroll calculation”, that's this line." },
      {
        field: "running",
        text: "Use the “Per paycycle” lines under “Total running costs”, not the tiles on page 1. Choose the period shown in “Employer pay cycle”.",
        more: "The table lists GST on its own line. If yours does too, choose Excluding GST.",
      },
    ],
  },
  {
    id: "oly",
    seen: "2026-11",
    sources: ["1xq2wcg", "1vfxcqr"],
    pointers: [
      {
        field: "financedInsurance",
        text: "Use “First year Comprehensive Insurance” under “Car finance”, beside the establishment fee. Don't use the renewal budget.",
      },
      {
        field: "driveaway",
        text: "Don’t use “Oly driveaway price”: it has the GST saving taken off. Use “Recommended retail price” if it includes all on-road charges.",
        more: "On the quote we checked, it matched the full on-road price including GST. If yours doesn't include on-road charges, ask the dealer for the full drive-away price.",
      },
      {
        field: "insurance",
        text: "Enter “Comprehensive Insurance” under “Registration and car insurances” as printed.",
        more: "It budgets the renewals only: the first year is in the amount financed. Answer Yes to the first-year insurance question on the lease screen and the calculator adds it back.",
      },
      {
        field: "docFee",
        text: "Enter “Financier's Establishment fee” under “Car finance”. Add-on insurances go in the next box.",
        more: "First-year comprehensive insurance has its own question, so don't add it here: both enter the rate calculation, but the insurance is counted only once in the lease total.",
      },
      {
        field: "financedCovers",
        text: "Add the “Add-on lease insurances you've chosen” under “Car finance”. Leave this blank if you have none.",
        more: "Enter each as printed and add them together. To check: the lines under “Car finance” add up to “Your total amount financed”.",
      },
      {
        field: "residual",
        text: "Look for “Your total residual value (after lease term)” near the end of the estimate, and choose Including GST.",
        more: "It included GST on both Oly quotes we checked (Apr and Aug 2026): it matched the ATO minimum on Oly's ex-GST price, plus GST.",
      },
    ],
  },
  {
    id: "maxxia",
    seen: "2026-12",
    sources: ["1xt3of3", "1xs8shk", "1ydaomf"],
    pointers: [
      { field: "luxAdj", text: "If you see “Luxury car depreciation allowance” under “Tax implications & other charges”, that's this line." },
      {
        field: "financedInsurance",
        text: "Use “1st year Comprehensive Insurance” beside the establishment fee, if shown. Don't use the renewal budget.",
      },
      {
        field: "driveaway",
        text: "If “Total amount financed” starts with “Car price (Based on on roads, GST…)”, that's the drive-away price.",
      },
      {
        field: "driveaway",
        text: "If it starts with “Maxxia drive away price”, don't use that: it has the GST taken off. Add “Subtotal (excl GST)” and “GST”.",
        more: "Both lines are under “Your Maxxia Novated Leasing Price”. That price and “Maxxia drive away price” are the same figure, with the GST saving already taken off. The calculator takes the GST off itself, so it needs the price before that.",
        example: {
          image: "/assets/images/quote-guide/maxxia/field-driveaway-dec2026.webp",
          fullPage: "/assets/images/quote-guide/maxxia/redacted-quote-dec2026.webp",
          alt: "Redacted Maxxia quote with Subtotal (excl GST) and GST marked as field 2, and Your Maxxia Novated Leasing Price marked with a red cross",
          caption: "Add Subtotal (excl GST) and GST (2). The red crosses mark the prices with the GST already taken off. Figures removed.",
        },
      },
      {
        field: "residual",
        text: "If “Total residual value” has no GST label, choose Including GST.",
        more: "It included GST on all 30 Maxxia quotes we checked (Aug 2025 to Nov 2026).",
      },
      {
        field: "insurance",
        text: "Enter “Comprehensive insurance renewal” as printed.",
        more: "It budgets the renewals only: the first year is in the amount financed. Answer Yes to the first-year insurance question on the lease screen and the calculator adds it back.",
      },
      {
        field: "docFee",
        text: "Enter “Financier's Establishment Fee”. Financed optional covers go in the next box.",
        more: "First-year comprehensive insurance has its own question, so don't add it here: both enter the rate calculation, but the insurance is counted only once in the lease total.",
      },
      {
        field: "financedCovers",
        text: "Add any financed optional covers: Lease Protection, Guaranteed Buy Back and Total Loss Assist. Leave blank if none.",
        more: "Enter each as printed and add them together. To check: the lines above them in “Total amount financed” plus these should equal its total.",
      },
    ],
  },
  {
    id: "fleetpartners",
    seen: "2026-11",
    sources: ["1xlqzm8", "1x9tvny"],
    pointers: [
      { field: "luxAdj", text: "If a footnote says “Luxury Car Charge of $… included in pre-tax deduction”, that's this line." },
      {
        field: "baseValue",
        text: "Use the “Vehicle” row in “Your order” → “Price specifications”, Total column, including GST.",
        more: "This subtotal includes options, delivery and discounts, but excludes stamp duty, registration, CTP and other on-road charges. Don't use “Drive-away total” for the FBT base value.",
      },
      {
        field: "driveaway",
        text: "Use “Drive-away total” in the Total column, including GST.",
        more: "On the example we checked, “Vehicle GST” also includes GST on CTP. The calculator estimates the vehicle GST credit from the “Vehicle” subtotal only. Before other financed fees, this can leave its derived financed amount slightly higher by the CTP GST. Keep the drive-away total as printed.",
      },
      {
        field: "docFee",
        text: "If “Lease Establishment Fee” is monthly, add it to management fees instead. Add the one-off PPSR fee and any financed brokerage.",
      },
      {
        field: "defer",
        text: "Use the stated delay before lease payments start, or subtract “Based on” months from the lease term.",
        more: "If your quote has no “Based on” line, choose “Not sure”.",
      },
      {
        field: "payment",
        text: "Use “Finance rental” per month. It's each actual payment, and we spread it over the lease using your months deferred.",
        more: "FleetPartners works each payment out over its “Based on” months, two fewer than the lease term when payments start two months in. The calculator spreads every payment over the whole term, so it adjusts this figure using the months deferred you entered. Older FleetPartners quotes call it “Vehicle finance (monthly)”.",
      },
    ],
  },
  {
    id: "alliance",
    seen: "2026-11",
    sources: ["1xocvn9", "1xnlk94", "1so066a"],
    pointers: [
      { field: "luxAdj", text: "If you see “Luxury car charge” under “Payroll Deduction Information”, that's this line." },
      { field: "driveaway", text: "Use “Total Drive Away Price (Inc GST)” in Purchase Details. Don’t use “Total Amount Financed”." },
      {
        field: "payment",
        text: "Choose “Finance” under “Budgeted Running Costs” on page 2. On this quote, GST has its own line, so choose Excluding GST.",
        more: `The “Finance total” below repeats that figure. Page 3's “Total Lease Payment (Finance Payment)” includes GST under footnote 5. ${PAYMENT_GST_NOTE}`,
      },
      {
        field: "defer",
        text: "If you see “based on two month deferred lease structure”, choose 2 months.",
      },
      {
        field: "docFee",
        text: "If you see “Entry Fee” under “Novated Lease Fees” on page 2, that's this fee.",
        more: "The same page lists the administration and management fees (enter those under lease management fees) and a vehicle price breakdown ending in the drive-away price.",
      },
      {
        field: "running",
        text: "Use the page 2 “Budgeted Running Costs” figures as printed. GST is a separate line, so choose Excluding GST.",
        more: "Page 3 shows GST-inclusive versions under footnote 5, except registration. Check your own quote's GST layout before choosing a basis.",
      },
    ],
  },
  {
    id: "remunerator",
    seen: "2026-11",
    sources: ["1xof9wr", "1xb8dca", "1vr8ncr"],
    pointers: [
      {
        field: "driveaway",
        text: "Use “Vehicle Purchase Price”. Its GST saving is that price ÷ 11, not the FBT value ÷ 11 we use, so our rate can show up to half a point low.",
        more: "Stamp duty and rego carry no GST, so Remunerator's saving is a few hundred dollars too high, and its residual and payment are set on the price less that saving. Your final contract may finance slightly more than quoted, with a slightly higher payment and about the same rate.",
      },
      {
        field: "payment",
        text: "If you see “Lease Payment (excl GST)” under “Annual Car Expenses”, it's a yearly total: choose “Per year (total)”.",
        more: "Yearly on all 7 Remunerator quotes we checked. The per-fortnight and per-month boxes on the summary are the whole salary deduction, including running costs.",
      },
      {
        field: "defer",
        text: "If you see “Number of Lease Payments: 59” on a 60-month term, that's a 1-month deferral.",
      },
    ],
  },
  {
    id: "easi",
    seen: "2026-11",
    sources: ["1xifopq", "1xqceg2", "1so066a"],
    pointers: [
      { field: "driveaway", text: "Use “Drive Away Price”, including GST." },
      {
        field: "payment",
        text: "Use “Lease Per Month” per month or the fortnightly “Lease Rental” tile. Follow the GST heading on your quote.",
        more: "On the reviewed layout, the fortnightly tile equals the monthly ex-GST figure × 12 ÷ 26. Easi says its finance schedule can have fewer, larger instalments after a deferral while payroll contributions run over the full term; the total paid stays the same.",
      },
      {
        field: "defer",
        text: "If you see “Months Deferred” or “Number of Installments”, use it: 58 instalments on 60 months means 2.",
      },
    ],
  },
  {
    id: "autopia",
    seen: "2026-11",
    sources: ["1xq2wcg"],
    pointers: [
      { field: "driveaway", text: "Use “total onroad cost” in vehicle details for the drive-away price." },
      {
        field: "baseValue",
        text: "“Base price” excludes GST. On this layout, use “total onroad cost” minus registration and stamp duty for the FBT base value.",
        more: "This equals base price, options and dealer delivery, less any discount, plus GST and luxury car tax. Subtract CTP too if your quote lists it separately. Ask Autopia if its FBT value differs from this price breakdown.",
      },
      {
        field: "docFee",
        text: "Divide “autopia setup fee” by 1.1 and enter that as the documentation fee: it's printed including GST.",
        more: "On the quotes we've seen it's a round amount plus GST (e.g. $660 = $600 + GST). The calculator wants it excluding GST, like the other figures.",
      },
      {
        field: "financedCovers",
        text: "Add up the prices under “additional products” (small damage repair, lease protection and so on). Leave blank if that list is empty.",
        more: "Their prices cover the whole lease. Nothing is paid upfront and there's no budget line for them, so they're repaid through the finance payment.",
      },
      {
        field: "luxAdj",
        text: "Use “luxury non-deductible” in the ANNUAL column. Choose Per year and enter it as printed.",
      },
    ],
  },
  {
    id: "clearlease",
    seen: "2026-11",
    sources: ["1xvt7sq"],
    pointers: [
      {
        field: "driveaway",
        text: "Use “Price (incl GST)” under “Your Vehicle & Finance”. Don't use “Vehicle Finance Amount”: it has the GST saving taken off.",
        more: "On the quote we checked, “Price (incl GST)” minus “GST Savings” equalled “Vehicle Finance Amount”.",
      },
      { field: "baseValue", text: "Use “Vehicle Base Value” under “FBT Calculation”, on the page headed “The numbers”." },
      {
        field: "docFee",
        text: "Add “Financier Setup Fee” and “Clear Lease Fee” together.",
        more: "“Vehicle Finance Amount” leaves both fees out, but on the quote we checked the payment only matched with both financed.",
      },
      { field: "residual", text: "If you see “Total Residual Payable”, choose Including GST. “Residual amount” is without GST." },
      {
        field: "payment",
        text: "Use “Finance Budget”, per month. Don't use “What it costs you per month” or “Total Cost to You”: they're after tax.",
        more: `Those two figures also include running costs. On the quote we checked, “GST” was a separate line below “Finance Budget”. If yours is too, choose Excluding GST.\n\n${PAYMENT_GST_NOTE}`,
      },
      { field: "luxAdj", text: "If you see “Pre-tax Luxury Car Charge”, that's this line." },
      {
        field: "running",
        text: "Use “Maintenance” to “Comprehensive Insurance” under “Your Budget/ Inclusions per month”, and choose Per month.",
        more: "“GST” is a separate line in the right-hand column. If yours is too, choose Excluding GST.",
      },
      {
        field: "fees",
        text: "Enter “Administration” as the management fee, and add “GAP Insurance (financed)” to it.",
        more: "A cash buyer wouldn't pay it, so it's counted with the lease-only fees.",
      },
    ],
  },
  {
    id: "customfleet",
    seen: "2026-11",
    sources: ["1xp2oq9"],
    pointers: [
      { field: "driveaway", text: "Use “Total on road cost (incl. GST)” near the top of “My Lease Package”." },
      {
        field: "luxAdj",
        text: "If you see “Non-Deductible Depreciation”, that's the luxury vehicle adjustment.",
      },
      {
        field: "fees",
        text: "If you see both “Lease Management Fee” and “Salary Packaging Fee”, include both in lease management fees.",
      },
    ],
  },
  {
    id: "leaselab",
    seen: "2026-11",
    sources: ["1xrv7kd"],
    pointers: [
      {
        field: "driveaway",
        text: "On page 1, add “GST Saved on Car Price” to “Novated Vehicle Price”, or ask for the full on-road price.",
        more: "The GST saving is in the top-right savings tile. Novated Vehicle Price is lower down in Vehicle Information. Adding them reverses the GST reduction; check against the dealer's full on-road price if available.",
      },
      {
        field: "payment",
        text: "If “Lease” is under “Budgeted Allowance (ex GST)”, choose the period in the heading (Weekly or Fortnightly Allowances) and Excluding GST.",
      },
      {
        field: "running",
        text: "Choose the period in the heading for the running costs too.",
      },
      {
        field: "residual",
        text: "If the residual is labelled ex GST, choose “Excluding GST”.",
      },
    ],
  },
  {
    id: "spa",
    seen: "2026-11",
    sources: ["1xs6pa5"],
    pointers: [
      {
        field: "driveaway",
        text: "Use “Total Drive Away Price” in Purchase Details, including GST. Don’t use “Total Amount Financed” in the same table.",
      },
      {
        field: "baseValue",
        text: "Use “FBT Base Value” in General Details. The “Vehicle Cost” lower down in Purchase Details is the drive-away price.",
      },
      {
        field: "defer",
        text: "If you see “Based on 2-month deferred lease”, choose 2 months deferred.",
      },
    ],
  },
  {
    id: "paywise",
    seen: "2026-11",
    sources: ["1xob46m"],
    pointers: [
      { field: "luxAdj", text: "If you see “Luxury Car Charge” under “Package Inclusions”, that's this line." },
      {
        field: "driveaway",
        text: "Paywise quotes don't show a drive-away total. Get it from your car invoice, or work it out from the residual.",
        more: "Use the dealer's full on-road price including GST. Do not substitute the FBT value, a GST saving or a lease payment.",
        notShown: true,
      },
      { field: "baseValue", text: "If you see “FBT value”, that's the FBT base value." },
      { field: "payment", text: "Use “Lease Payment” under “Package Inclusions (ex. GST) – Fortnightly”, not the package total. If you see “(ex. GST)”, choose Excluding GST.", more: "Enter it per fortnight. The package total adds running costs and fees." },
      { field: "fees", text: "If you see separate “Lease Management” and “Salary Packaging” lines, add both under lease management fees using the quote's period." },
    ],
  },
  {
    id: "driva",
    seen: "2026-11",
    sources: ["1xr5coj", "1w1ejpj", "1vfxcqr"],
    pointers: [
      { field: "driveaway", text: "Use “DriveAway Price” in Vehicle Information, including GST.", more: "Another Driva layout says “Vehicle price (drive away)” and shows a lower “Effective novated vehicle price” after GST savings. Use the drive-away figure." },
      { field: "residual", text: "If you see “Residual Value (ex. GST)”, choose Excluding GST." },
      { field: "payment", text: "If you see “Lease Payment” under “Budget per payroll ex. GST”, enter it excluding GST and choose the payroll period shown." },
    ],
  },
  {
    id: "fingo",
    seen: "2026-11",
    sources: ["1xs3una", "1wvn0x5", "1w9myg1", "1ukkqjp", "1tnstbl", "1qhvr9i", "1p7118k", "1oow1t5", "1mkvm96"],
    pointers: [
      { field: "driveaway", text: "If you see “Your car price (drive away price when financed)”, it has the GST saving taken off. Use the full “Drive away Price” instead." },
      {
        field: "defer",
        text: "Use the footnote: “Lease payments are 1 month(s) deferred” means 1. If it says the first two payments “can be” deferred, choose 0.",
        more: "Most Fingo quotes we've seen are 1 month deferred, set by the employer. When the footnote only offers deferral, the figures shown assume your first payment on delivery day; the deferred option has its own “Deferred Total Monthly Cost”.",
      },
      { field: "payment", text: "Use “Finance Repayment (Fixed)” with the period shown in its column. Check the subtotal for GST." },
    ],
  },
  {
    id: "nla",
    seen: "2026-11",
    sources: ["1xs3una"],
    pointers: [
      { field: "baseValue", text: "If you see “Vehicle base value” in the FBT calculations box, that's the FBT base value." },
      { field: "driveaway", text: "No drive-away total? Add the vehicle price, GST, stamp duty, registration, CTP and any luxury car tax shown." },
      { field: "residual", text: "If you see “Residual payment (ex GST)”, choose Excluding GST." },
      { field: "payment", text: "Use “Lease payment (fixed)” under “Gross fortnightly rental”, per fortnight. Check the GST subtotal before choosing a basis.", more: "On the reviewed quote, GST is 10% of the other rental lines added together. Don't use the take-home-pay reduction: it is after tax and includes running costs." },
      {
        field: "fees",
        text: "“Administration (fixed)” is fortnightly, before GST. For Per year and Including GST, multiply by 26, then 1.10.",
        more: "The annual budgets leave this fee out. If you chose Per year and Excluding GST, multiply by 26 only. If you chose Per fortnight and Excluding GST, enter it as printed. For another period, convert the fortnightly amount to that period, then add GST only if you chose Including GST.",
      },
    ],
  },
  {
    id: "toyotafleet",
    seen: "2026-10",
    sources: ["1x9tvny"],
    pointers: [
      { field: "driveaway", text: "If you see “Vehicle price on-road* (incl GST)”, that's the drive-away price." },
      { field: "docFee", text: "If you see “Est. Fee - financed (exc GST)” and a separate PPSR fee, add both as one-off documentation fees." },
      { field: "residual", text: "If you see “Residual Value (excl GST)”, choose Excluding GST." },
      { field: "payment", text: "If you see “Rent” under a monthly “(excl GST)” heading, enter it per month, excluding GST." },
    ],
  },
  {
    id: "leaseexpress",
    seen: "2026-11",
    sources: ["1xo2r3u"],
    pointers: [
      { field: "luxAdj", text: "If you see “Luxury Depreciation Limit” between “FBT Payable” and “Pre-tax payment”, that's this line." },
      { field: "driveaway", text: "Don’t use “Vehicle finance amount” as the drive-away price. Ask for the full on-road price including GST, or work it out from the residual.", more: "Guided's helper uses the residual value, its percentage and its GST basis." },
      { field: "baseValue", text: "If you see “Value for FBT purposes”, that's the FBT base value." },
      { field: "residual", text: "If “GST on residual” sits beside “Residual value”, enter the residual figure and choose Excluding GST." },
      { field: "payment", text: "If “Lease payments (fortnightly)” has GST in a separate column, enter the payment per fortnight, excluding that GST." },
    ],
  },
  {
    id: "orix",
    seen: "2026-11",
    sources: ["1xp2oq9", "1nnfgrg", "1xo5ufn", "1wb57rl"],
    pointers: [
      { field: "driveaway", text: "No drive-away total? Add stamp duty, rego & CTP, Luxury Car Tax and “GST not recoverable” to the FBT base value, as printed (no × 1.1).", more: "The FBT base value already includes GST on the car, so the four rows (the last of them is “GST not recoverable from Input Tax Credit”) are added as they are. If ORIX printed $0 as the FBT base value, use the figure you worked out for that field instead. Don't use “Capital cost for Vehicle Lease”: it leaves out the GST, so it isn't the drive-away price. As a check, the capital cost plus the FBT base value ÷ 11 should give the same total.", example: {
        image: "/assets/images/quote-guide/orix/field-driveaway-parts.webp",
        fullPage: "/assets/images/quote-guide/orix/redacted-price-breakdown.webp",
        alt: "Redacted ORIX price table with the FBT base value and the four on-road rows above it outlined, and the capital cost crossed out",
        caption: "Drive-away = the FBT base value plus the four outlined rows, as printed. The red cross marks the capital cost, which leaves out GST.",
      } },
      { field: "baseValue", text: "Use printed FBT base (inc GST) if nonzero. If $0, add retail, options and delivery, subtract discounts, then add GST. Confirm.", more: "ORIX incorrectly prints $0 as the FBT base value on some reviewed EV quotes. An FBT exemption does not make the car's cost-based FBT base value zero; a notional taxable value is still calculated for reportable benefits. If the discount is printed as a negative amount, add it with its minus sign instead; do not subtract twice. The pictured car-price rows are ex GST: multiply their net amount by 1.10, and exclude stamp duty and registration/CTP. Ask ORIX to confirm your estimate.", example: {
        image: "/assets/images/quote-guide/orix/field-baseValue-calculation.webp",
        fullPage: "/assets/images/quote-guide/orix/redacted-price-breakdown.webp",
        alt: "Redacted ORIX price table with retail, options, discount and delivery grouped for the FBT base calculation",
        caption: "Add retail, options and delivery; subtract discounts. A negative discount is already signed, so do not subtract it twice. Multiply the net by 1.10 if ex GST. Stamp duty is outside the box.",
      } },
      { field: "docFee", text: "Check the “Other Fees” footnote or fine print for an establishment or dealer fee.", more: "It may already be added to the amount you borrow. A fee hidden in fine print can also explain why the residual base does not reconcile to the printed capital cost." },
      { field: "residual", text: "If you see “Residual value (ex GST)”, choose Excluding GST." },
      { field: "payment", text: "If you see a monthly “Lease Rental”, check its footnote for whether it includes GST." },
      { field: "luxAdj", text: "If you see “Luxury vehicle non-deductible”, that's the luxury vehicle adjustment." },
    ],
  },
  {
    id: "remserv",
    seen: "2026-11",
    sources: ["1xdwkvq", "1rpt6ql", "1t4254u", "1x6eio8", "1qbn7bf"],
    pointers: [
      { field: "baseValue", text: "Use “FBT Base Value” or “Vehicle FBT Base Value” if your full quote prints it.", more: "Only have a short estimate? Multiply “GST savings on car” by 11 unless it is the maximum, $6,353.", example: {
        image: "/assets/images/quote-guide/remserv/field-alt-baseValue.webp",
        fullPage: "/assets/images/quote-guide/remserv/redacted-lease-breakdown.webp",
        alt: "Redacted RemServ lease page with Vehicle FBT Base Value outlined",
        caption: "Field 1 marks the FBT base value on this redacted full quote.",
      } },
      { field: "driveaway", kind: "locate", text: "Summary table: use the bold “Total Vehicle Costs”.", more: "Choose “Total Vehicle Costs” below. A first-year insurance line may appear nearby, but that does not by itself show whether the premium is financed. Guided separates it from the vehicle price only when you confirm Yes on the lease page. Do not use “Total Amount Financed”: it subtracts the residual. Ask RemServ for an itemised explanation if the printed total does not match the visible rows.", example: {
        image: "/assets/images/quote-guide/remserv/field-alt-summary-total.webp",
        fullPage: "/assets/images/quote-guide/remserv/redacted-summary-table.webp",
        alt: "Redacted RemServ summary table with Total Vehicle Costs outlined",
        caption: "Field 2 marks the bold Total Vehicle Costs on this summary table.",
      } },
      { field: "driveaway", kind: "locate", text: "Split summary: “Total Vehicle Costs” is at the top of the next screenshot.", example: {
        image: "/assets/images/quote-guide/remserv/field-alt-compact-total.webp",
        fullPage: "/assets/images/quote-guide/remserv/redacted-net-finance.webp",
        alt: "Redacted RemServ split summary with Total Vehicle Costs outlined",
        caption: "Field 2 marks Total Vehicle Costs above the GST and finance lines.",
      } },
      { field: "driveaway", kind: "locate", text: "Detailed lease page: use “Vehicle purchase price”.", example: {
        image: "/assets/images/quote-guide/remserv/field-alt-driveaway.webp",
        fullPage: "/assets/images/quote-guide/remserv/redacted-lease-breakdown.webp",
        alt: "Redacted RemServ lease page with Vehicle purchase price outlined",
        caption: "Field 2 marks the vehicle purchase price on this redacted full quote.",
      } },
      { field: "docFee", text: "Use “Finance Establishment Fee” or “Financier's Establishment Fee”. Add optional cover financed up front.", more: "Do not add “Supplier Margin” as a separate fee just because it appears on a summary. In one disclosed quote it matches the finance brokerage over the term, suggesting it is already priced into the lease payment. Its note says the financier excludes it, while the printed total formula adds it. Only enter it here if RemServ confirms it is an additional upfront amount financed. “Other Fees” may contain optional cover; count each charge once. Do not copy “Total Amount Financed” into this box.", example: {
        image: "/assets/images/quote-guide/remserv/field-alt-docFee.webp",
        fullPage: "/assets/images/quote-guide/remserv/redacted-lease-breakdown.webp",
        alt: "Redacted RemServ lease page with Finance Establishment Fee outlined",
        caption: "Field 4 marks the establishment fee, separate from first-year insurance.",
      } },
      { field: "financedInsurance", kind: "trap", text: "On a summary, “Not Financed” beside first-year insurance means No. Otherwise choose Not sure until RemServ confirms.", more: "A premium listed in Purchase Details does not prove it was financed. Neither does the summary's “Total Amount Financed”. If RemServ confirms Yes, enter the premium; Guided separates it from “Total Vehicle Costs” when you chose that price source. Keep the renewal budget separate.", example: {
        image: "/assets/images/quote-guide/remserv/field-alt-insurance-not-financed.webp",
        alt: "Redacted RemServ summary with the first-year comprehensive insurance row marked Not Financed",
        caption: "This summary's comment column explicitly says Not Financed, so answer No.",
      } },
      { field: "financedInsurance", kind: "locate", text: "Detailed page: “1st year Comprehensive Insurance” is one of the lines adding up to “Total amount financed”. Answer Yes and enter it.", more: "On the detailed quote reviewed, the listed lines (price less GST saving, establishment fee, first-year insurance and optional covers) add up exactly to “Total amount financed”.", example: {
        image: "/assets/images/quote-guide/remserv/field-alt-financedInsurance.webp",
        fullPage: "/assets/images/quote-guide/remserv/redacted-lease-breakdown.webp",
        alt: "Redacted RemServ lease page with first-year comprehensive insurance outlined",
        caption: "Field 5 marks the first-year premium, one of the lines in Total amount financed.",
      } },
      { field: "residual", text: "If the full quote says “Residual value (inc GST)”, choose Including GST. The summary table's GST footnote also covers residual value.", more: "If you only have a short estimate with no GST label or footnote, choose “I'm not sure” until RemServ confirms it.", example: {
        image: "/assets/images/quote-guide/remserv/field-alt-residual.webp",
        fullPage: "/assets/images/quote-guide/remserv/redacted-lease-breakdown.webp",
        alt: "Redacted RemServ lease page with residual value including GST outlined",
        caption: "Field 3 marks the residual including GST on this redacted full quote.",
      } },
      { field: "payment", text: "Use “FINANCED PAYMENTS” per fortnight on the full deductions page. Choose the “Ex GST” or “Inc GST” column to match what you enter.", more: `On the summary table, use “Lease Payment”. Its footnote says quoted items include GST except registration. The short estimate's “Finance” has no GST label: choose “I'm not sure” unless confirmed. ${PAYMENT_GST_NOTE}`, example: {
        image: "/assets/images/quote-guide/remserv/field-alt-payment.webp",
        fullPage: "/assets/images/quote-guide/remserv/redacted-deductions.webp",
        alt: "Redacted RemServ deductions page with FINANCED PAYMENTS and GST columns outlined",
        caption: "Field 6 marks the finance payment beside two GST columns.",
      } },
      { field: "running", text: "Use the running-cost lines under “RUNNING COSTS & SERVICING” and “REGISTRATION & INSURANCE”. Choose the GST column you copied.", more: "On the summary table, the running costs are fortnightly and footnote 5 says quoted items include GST except vehicle registration. If you have only the short estimate, “Servicing & Incidentals” is one servicing amount.", example: {
        image: "/assets/images/quote-guide/remserv/field-alt-running.webp",
        fullPage: "/assets/images/quote-guide/remserv/redacted-deductions.webp",
        alt: "Redacted RemServ deductions page with running-cost rows outlined",
        caption: "Field 7 marks the running-cost rows below FINANCED PAYMENTS.",
      } },
      { field: "fees", text: "On the full deductions page, enter “Salary packaging fee”. The summary table calls it “Novated Leasing Administration Fee”.", more: "If the short estimate has no fee line, leave it at $0 unless your full quote lists one.", example: {
        image: "/assets/images/quote-guide/remserv/field-alt-fees.webp",
        fullPage: "/assets/images/quote-guide/remserv/redacted-deductions.webp",
        alt: "Redacted RemServ deductions page with Salary packaging fee outlined",
        caption: "Field 8 marks the salary packaging fee as a separate running cost.",
      } },
    ],
  },
  {
    id: "simplygreen",
    seen: "2026-11",
    sources: ["1xngaj3"],
    pointers: [
      { field: "driveaway", text: "Use “Vehicle Cost”, the line before “GST Credit” and “Financed Amount”. Check that it includes GST." },
      { field: "defer", text: "Use “Months Deferred” as printed. If only “No. of Payments” appears, subtract it from the lease term in months." },
      { field: "payment", text: "If you see “Total Lease Cost” under “Lease/Finance Budget (excluding gst)”, enter that figure excluding GST in the period shown." },
      { field: "running", text: "If you see a “Contingency Budget” or “Car Washes/Incidentals”, check whether you want those budgets included in your comparison." },
    ],
  },
  {
    id: "lendly",
    seen: "2026-10",
    sources: ["1wus9yl", "1t93tpn"],
    pointers: [
      { field: "driveaway", text: "Add “Total Price (ex. GST)” and “GST Tax Credit”. Don't use “Total Price (ex. GST)” on its own.", more: "That sum includes extras financed outside the “Drive Away” price, such as tint or a dash cam (see the footnote on “Lease”). Without such extras, it equals the drive-away price." },
      { field: "residual", text: "If “Residual Value” has no GST label, check the footnote: the quote reviewed says it includes GST." },
      // 1wus9yl: GST savings $44.51 ≈ GST on the running costs alone; a GST-inclusive $1,067.35 lease would add ~$97.
      { field: "payment", text: "Use “Lease” under “Monthly lease costs”, per month. If “Less GST Savings” is less than a tenth of “Lease”, choose Excluding GST.", more: "On the quote we have seen, “Lease” is already ex GST, while the running costs are written including GST. That's why “Less GST Savings” is exactly 1/11 of “Total running costs (A)”, with nothing for the lease." },
      { field: "fees", text: "If you see a “Licence Fee” in the running-cost budget, include it with lease management fees." },
    ],
  },
  {
    id: "vehiclesolutions",
    seen: "2026-09",
    sources: ["1wothrn"],
    pointers: [
      { field: "driveaway", text: "Use “Driveaway price” in “Vehicle & lease”, including GST." },
      { field: "defer", text: "Use the number before “MONTHS DEFERRED” on the Finance lease line." },
      { field: "residual", text: "If you see “Residual (incl GST)”, choose Including GST." },
      { field: "payment", text: "If EXCL GST and INCL GST finance-lease columns sit side by side, enter either fortnightly figure with its matching GST answer." },
    ],
  },
];

const BY_ID = new Map(GUIDES.map((g) => [g.id, g]));

export function guideFor(id: ProviderId | null): ProviderGuide | null {
  return id ? (BY_ID.get(id) ?? null) : null;
}

/**
 * Fields the reviewed example for a provider doesn't print. Guided says so, with what to do,
 * rather than saying nothing. Checked against each provider's numbered example (Nov 2026).
 */
const NOT_SHOWN: Partial<Record<ProviderId, GuideField[]>> = {
  millarx: ["baseValue", "running", "fees"],
  flare: ["defer", "docFee"],
  oly: ["baseValue", "defer", "fees"],
  maxxia: ["defer"],
  insideedge: ["defer"],
  toyotafleet: ["defer"],
  carbon: ["baseValue", "defer", "docFee"],
  remunerator: ["docFee", "fees"],
  easi: ["docFee"],
  autopia: ["defer"],
  clearlease: ["defer"],
  customfleet: ["defer", "docFee"],
  leaselab: ["defer", "docFee"],
  spa: ["docFee"],
  paywise: ["defer", "docFee"],
  driva: ["defer", "docFee"],
  fingo: ["docFee"],
  nla: ["defer", "docFee"],
  leaseexpress: ["defer", "docFee"],
  orix: ["defer"],
  remserv: ["defer"],
  simplygreen: ["docFee"],
  lendly: ["baseValue", "defer", "docFee"],
  vehiclesolutions: ["docFee"],
  kooya: ["docFee"],
  leaseplus: ["docFee"],
  positive: ["docFee"],
  eziway: ["defer", "docFee"],
};

/** Provider-specific wording where the generic "not shown" line would be wrong or unhelpful. */
type NotShownLine = string | { text: string; more: string; example?: FieldExample };

const capText = `$${GST_EXEMPT_CAP.toLocaleString("en-AU")}`;

/**
 * These quotes print the car's GST credit but no FBT base value. The credit is a tenth of the
 * GST-inclusive price before on-road costs, so x 11 gives the FBT base value, unless the credit
 * hit the cap. Checked against real quotes (Nov 2026).
 */
function gstCreditLine(
  id: ProviderId,
  label: string,
  line: string,
  ask: string,
  wording?: { text: string; more: string },
): NotShownLine {
  return {
    text: wording?.text ?? `Can't find it on your ${label} quote? Multiply ${line} by 11.`,
    more: wording?.more ?? `Doesn't work if the credit is ${capText}, the most allowed. Then ask ${ask}, or take the drive-away price and subtract stamp duty, rego and CTP.`,
    example: {
      image: `/assets/images/quote-guide/${id}/field-gst-credit.webp`,
      alt: `Part of a redacted ${label} quote with the ${line.replace(/[“”]/g, "")} line outlined`,
      caption: `Part of a real ${label} quote with values removed. Multiply the outlined figure by 11.`,
    },
  };
}

const NOT_SHOWN_TEXT: Partial<Record<ProviderId, Partial<Record<GuideField, NotShownLine>>>> = {
  oly: {
    // Oly's breakdown prints the full "GST" line, separate from the capped "Estimated GST savings
    // upfront", so x 11 works even above the cap (UX 19; 1rvtybv, Mar 2026).
    baseValue: gstCreditLine("oly", "Oly", "the “GST” line", "Oly", {
      text: "Can't find it on your Oly quote? Multiply the “GST” line in the price breakdown by 11. Don't use “Estimated GST savings upfront”.",
      more: "Or add “Vehicle list price” and “Dealer delivery charges”, then add 10%.",
    }),
  },
  lendly: {
    // Lendly's own base value is its statutory "Taxable Value" x 5 (20% rate); on 1wus9yl that
    // equals the credit x 11 to the cent ($58,426.95), and it still works when the credit is capped.
    baseValue: {
      text: `Find “GST Tax Credit”. Less than ${capText}? Multiply it by 11. At ${capText}, the maximum? Multiply “Taxable Value” by 5.`,
      more: "“Taxable Value” is under “Reportable Fringe Benefits Amount”, near the end of the quote.",
      example: {
        image: "/assets/images/quote-guide/lendly/field-base-value-methods.webp",
        alt: "Parts of a redacted Lendly quote with the GST Tax Credit and Taxable Value lines outlined",
        caption: "Part of a real Lendly quote with values removed. Use the top line unless the credit is the maximum.",
      },
    },
  },
  millarx: {
    // MillarX is finance only: the salary packager, not MillarX, holds the FBT base value.
    // 1 of 3 MillarX quotes prints it; it equals the GST credit x 11 (UX 21).
    baseValue: gstCreditLine("millarx", "MillarX", "“Less: GST credit”", "your salary packager", {
      text: "Look for “FBT Base Value”. Not printed? Multiply “Less: GST credit” by 11, unless it's the maximum.",
      more: `The maximum is ${capText}. If yours is that, ask your salary packager, or take the drive-away price and subtract stamp duty, rego and CTP.`,
    }),
    running: "MillarX quotes are finance only. Take the running-cost budgets from your salary packager.",
    fees: "Some MillarX quotes show a management fee per month. Enter it if yours does. The BYO finance-only quote has none.",
  },
  carbon: {
    docFee: {
      text: "CarBon quotes we've seen don't list fees added to the loan. Ask CarBon for the amount financed and any establishment fee.",
      more: "Leave this at $0 if CarBon confirms there are none.",
    },
  },
  eziway: {
    docFee: {
      text: "Eziway quotes don't list a documentation fee. Leave this at $0 unless yours lists one.",
      more: "To check: “TOTAL COST (inc GST)” minus “FBT VALUE” ÷ 11 should equal “NET AMOUNT FINANCED”. If the amount financed is higher, something else is financed with the car: ask Eziway what it is, and enter it here if it's a fee.",
    },
  },
  leaseplus: {
    docFee: "LeasePLUS quotes don't list a documentation fee: any fee financed with the car is already in “Financed amount”. Leave this at $0.",
  },
  remunerator: {
    fees: "Remunerator's summary has no fee line and says management fees are included in its figures. Leave this at $0 unless your quote lists one.",
  },
};

/** Fields whose generic "can't find it" line only repeats an on-screen control. */
const BOILERPLATE_FIELDS: GuideField[] = ["defer", "docFee", "fees"];

function notShownText(id: ProviderId, field: GuideField): NotShownLine | null {
  const special = NOT_SHOWN_TEXT[id]?.[field];
  if (special) return special;
  const p = providerLabel(id);
  switch (field) {
    case "baseValue":
      return `Can't find it on your ${p} quote? Ask ${p}, or take the drive-away price and subtract stamp duty, rego and CTP.`;
    case "defer":
      return `Can’t find months deferred on your ${p} quote? Choose “Not sure” (we’ll assume 2) unless told otherwise.`;
    case "docFee":
      return `Can’t find a documentation or establishment fee on your ${p} quote? Leave this at $0 unless yours lists one.`;
    case "residual":
      return `Can’t find a residual on your ${p} quote? Choose “I’m not sure” and we’ll use the ATO minimum.`;
    case "fees":
      return `Can’t find a management fee on your ${p} quote? Leave this at $0 unless yours lists one.`;
    default:
      return null;
  }
}

export function pointersFor(id: ProviderId | null, field: GuideField): Pointer[] {
  const listed = guideFor(id)?.pointers.filter((p) => p.field === field) ?? [];
  if (!id) return [];
  if (listed.length > 0 || !NOT_SHOWN[id]?.includes(field)) return listed.map((p) => withKind(id, p));
  const line = notShownText(id, field);
  if (!line) return [];
  const boilerplate = BOILERPLATE_FIELDS.includes(field) && !NOT_SHOWN_TEXT[id]?.[field];
  return [withKind(id, typeof line === "string"
    ? { field, text: line, notShown: true, ...(boilerplate ? { boilerplate } : {}) }
    : { field, ...line, notShown: true })];
}

/** "Nov 2026" from "2026-11". */
export function seenLabel(seen: string): string {
  const [y, m] = seen.split("-").map(Number);
  const months = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
  return `${months[(m ?? 1) - 1]} ${y}`;
}

function monthsSince(seen: string, now: Date): number {
  const [year, month] = seen.split("-").map(Number);
  return now.getFullYear() * 12 + now.getMonth() + 1 - (year * 12 + month);
}

/** Quote layouts can change; show a caution once the last checked month is over six months old. */
export function guideMayHaveChanged(seen: string, now = new Date()): boolean {
  return monthsSince(seen, now) > 6;
}

/** Over twelve months with no newer quote checked: amber traps show as plain lines (review round 2, R15). */
export function guideIsOld(seen: string, now = new Date()): boolean {
  return monthsSince(seen, now) > 12;
}

/** The kind a pointer is shown as: an old guide's traps are no longer amber. */
export function shownKind(pointer: Pointer, id: ProviderId, now = new Date()): NonNullable<Pointer["kind"]> {
  const kind = pointer.kind ?? (pointer.notShown ? "missing" : "locate");
  const guide = guideFor(id);
  return kind === "trap" && guide && guideIsOld(guide.seen, now) ? "locate" : kind;
}

/** The whole redacted quote page for a provider, if one was reviewed. */
export function pageFor(id: ProviderId): string | null {
  const image = `/assets/images/quote-guide/${id}/redacted-quote.webp`;
  return imageSizeFor(image) ? image : null;
}

/** All reviewed pages available for the in-card full-page view. */
export function pageImagesFor(id: ProviderId): string[] {
  const page = pageFor(id);
  if (!page) return [];
  const extraPages = Object.keys(quoteImages.images)
    .filter((key) => key.startsWith(`${id}/redacted-quote-page-`) && key.endsWith(".webp"))
    .sort()
    .map((key) => `/assets/images/quote-guide/${key}`);
  return [...extraPages, page];
}

/** A focused crop of the marked line(s) for this field, if one exists. */
export function cropFor(id: ProviderId, field: GuideField): string | null {
  const f = field === "insurance" ? "running" : field;
  const image = `/assets/images/quote-guide/${id}/field-${f}.webp`;
  return imageSizeFor(image) ? image : null;
}

export type FieldExample = {
  image: string;
  /** Redacted source page to show in the same viewer when this example is a focused crop. */
  fullPage?: string;
  alt: string;
  caption: string;
};

/** Marked examples from a page other than the provider's main sample. */
const FIELD_EXAMPLES: { id: ProviderId; field: GuideField; example: FieldExample }[] = [
  { id: "autopia", field: "financedCovers", example: {
    image: "/assets/images/quote-guide/autopia/field-financedCovers.webp",
    alt: "Redacted “additional products” list on an Autopia quote, with the three products and their prices outlined",
    caption: "From a different Autopia quote, prices removed. Add up the outlined prices.",
  } },
  ...(["driveaway", "term", "payment", "running", "fees", "docFee", "baseValue", "residual", "mileage"] as GuideField[]).map((field) => ({
    id: "insideedge" as const,
    field,
    example: {
      image: `/assets/images/quote-guide/insideedge/field-${field}.webp`,
      fullPage: `/assets/images/quote-guide/insideedge/${["baseValue", "residual", "mileage"].includes(field) ? "redacted-quote.webp" : "redacted-quote-page-1.webp"}`,
      alt: `Redacted Inside Edge quote showing the ${field} field`,
      caption: `Inside Edge quote with figures removed. Field ${({ baseValue: "1", driveaway: "2", term: "3", residual: "6", payment: "7", running: "9", fees: "10", docFee: "10", mileage: "11" } as Partial<Record<GuideField, string>>)[field]} is ticked on the full page.`,
    },
  })),
  ...(["driveaway", "baseValue", "term", "defer", "docFee", "residual", "payment", "running", "fees", "mileage"] as GuideField[]).map((field) => ({
    id: "statewide" as const,
    field,
    example: {
      image: `/assets/images/quote-guide/statewide/field-${field}.webp`,
      fullPage: `/assets/images/quote-guide/statewide/${["driveaway", "baseValue", "term", "residual", "mileage"].includes(field) ? "redacted-quote-page-1.webp" : "redacted-quote.webp"}`,
      alt: `Redacted Statewide quote showing the ${field} field`,
      caption: `Statewide quote with figures removed. Field ${({ baseValue: "1", driveaway: "2", term: "3", defer: "4", docFee: "5", residual: "6", payment: "7", running: "9", fees: "10", mileage: "11" } as Partial<Record<GuideField, string>>)[field]} is ticked on the full page.`,
    },
  })),
  { id: "sgfleet", field: "baseValue", example: {
    image: "/assets/images/quote-guide/sgfleet/fbt-example.webp",
    alt: "Redacted SG Fleet FBT section with FBT Base Value marked 1",
    caption: "A later FBT section from a different SG Fleet quote layout, with values removed. The line to use is marked 1.",
  } },
  { id: "sgfleet", field: "driveaway", example: {
    image: "/assets/images/quote-guide/sgfleet/driveaway-example.webp",
    alt: "Redacted SG Fleet Lease details with Vehicle on-road cost and Accessories marked 2",
    caption: "Lease details from an SG Fleet quote, with values removed. The line to use is marked 2.",
  } },
  { id: "smartleasing", field: "brokerage", example: {
    image: "/assets/images/quote-guide/smartleasing/field-brokerage.webp",
    alt: "Smart Leasing's estimated commissions table from a redacted quote, with the Brokerage Ex GST row ticked",
    caption: "From a separate Smart Leasing quote, with the value removed. “Brokerage Ex GST” is a yearly figure: multiply it by the lease years. Other Smart quotes state it in the fine print as “equivalent to $X per month”: multiply that by the lease months.",
  } },
  { id: "smartleasing", field: "amountFinanced", example: {
    image: "/assets/images/quote-guide/smartleasing/field-amountFinanced.webp",
    alt: "Clause from a redacted Smart Leasing terms page with the total amount financed ticked",
    caption: "The terms clause from a separate Smart Leasing quote, with values removed. The total amount financed is ticked.",
  } },
  { id: "sgfleet", field: "luxAdj", example: {
    image: "/assets/images/quote-guide/sgfleet/field-luxAdj.webp",
    alt: "Vehicle package table from a redacted SG Fleet quote with the Luxury levy row ticked",
    caption: "The vehicle package table from a separate SG Fleet quote, with values removed. The luxury levy row is ticked.",
  } },
  { id: "maxxia", field: "luxAdj", example: {
    image: "/assets/images/quote-guide/maxxia/field-luxAdj.webp",
    alt: "Tax implications section of a redacted Maxxia quote with the Luxury car depreciation allowance row ticked",
    caption: "The tax implications section of a separate Maxxia quote, with values removed. The luxury car depreciation allowance row is ticked.",
  } },
  { id: "paywise", field: "luxAdj", example: {
    image: "/assets/images/quote-guide/paywise/field-luxAdj.webp",
    alt: "Package inclusions panel of a redacted Paywise quote with the Luxury Car Charge box ticked",
    caption: "The package inclusions panel of a separate Paywise quote, with values removed. The luxury car charge is ticked.",
  } },
  { id: "alliance", field: "luxAdj", example: {
    image: "/assets/images/quote-guide/alliance/field-luxAdj.webp",
    alt: "Payroll deduction table of a redacted Alliance Leasing quote with the Luxury car charge row ticked",
    caption: "The payroll deduction table of a separate Alliance Leasing quote, with values removed. The luxury car charge row is ticked.",
  } },
  { id: "fleetpartners", field: "luxAdj", example: {
    image: "/assets/images/quote-guide/fleetpartners/field-luxAdj.webp",
    alt: "Footnote of a redacted FleetPartners quote stating the Luxury Car Charge included in the pre-tax deduction, ticked",
    caption: "The footnote under the savings table of a separate FleetPartners quote, with values removed. The luxury car charge is ticked.",
  } },
  { id: "leaseexpress", field: "luxAdj", example: {
    image: "/assets/images/quote-guide/leaseexpress/field-luxAdj.webp",
    alt: "Cost table of a redacted LeaseExpress quote with the Luxury Depreciation Limit row ticked",
    caption: "The cost table of a separate LeaseExpress quote, with values removed. The luxury depreciation limit row is ticked.",
  } },
  { id: "smartleasing", field: "luxAdj", example: {
    image: "/assets/images/quote-guide/smartleasing/field-luxAdj.webp",
    alt: "Running Cost Budgets table from a redacted Smart Leasing quote with the Add: Luxury Adjustment (LVA) row ticked",
    caption: "The Running Cost Budgets table from a separate Smart Leasing quote, with values removed. The luxury adjustment row is ticked.",
  } },
  { id: "smartleasing", field: "docFee", example: {
    image: "/assets/images/quote-guide/smartleasing/field-docFee.webp",
    alt: "Clause from a redacted Smart Leasing terms page with the documentation fee ticked",
    caption: "The terms clause from a separate Smart Leasing quote, with values removed. The fee to use is ticked.",
  } },
  {
    id: "oly",
    field: "residual",
    example: {
      image: "/assets/images/quote-guide/oly/residual-example.webp",
      alt: "End of a redacted Oly estimate with Your total residual value marked 6",
      caption: "The last section of the same Oly estimate. Figures were removed; the residual line is marked 6.",
    },
  },
  {
    id: "autopia",
    field: "baseValue",
    example: {
      image: "/assets/images/quote-guide/autopia/base-value-breakdown.webp",
      fullPage: "/assets/images/quote-guide/autopia/redacted-quote.webp",
      alt: "Redacted Autopia vehicle price breakdown with base price, options, delivery, discount, GST and luxury car tax grouped as field 1",
      caption: "The price components are marked 1. On the full page, find them at the upper left.",
    },
  },
  {
    id: "alliance",
    field: "payment",
    example: {
      image: "/assets/images/quote-guide/alliance/page2-budget.webp",
      fullPage: "/assets/images/quote-guide/alliance/page2-example.webp",
      alt: "Redacted Alliance Leasing page 2 budget with Finance marked 7 and GST on a separate line",
      caption: "Choose the Finance row marked 7 in the page 2 budget. GST is shown separately.",
    },
  },
  {
    id: "alliance",
    field: "running",
    example: {
      image: "/assets/images/quote-guide/alliance/page2-budget.webp",
      fullPage: "/assets/images/quote-guide/alliance/page2-example.webp",
      alt: "Redacted Alliance Leasing page 2 budget with running costs marked 9 and GST on a separate line",
      caption: "Use the running-cost rows marked 9 in the page 2 budget. GST is shown separately.",
    },
  },
  {
    id: "alliance",
    field: "fees",
    example: {
      image: "/assets/images/quote-guide/alliance/page2-budget.webp",
      fullPage: "/assets/images/quote-guide/alliance/page2-example.webp",
      alt: "Redacted Alliance Leasing page 2 budget with Management Fee marked 10 and GST on a separate line",
      caption: "Use the Management Fee row marked 10 in the page 2 budget. GST is shown separately.",
    },
  },
  {
    id: "alliance",
    field: "docFee",
    example: {
      image: "/assets/images/quote-guide/alliance/page2-fees.webp",
      fullPage: "/assets/images/quote-guide/alliance/page2-example.webp",
      alt: "Redacted page 2 of an Alliance Leasing quote with Entry Fee marked 5",
      caption: "Fees and lease details from page 2 of the same Alliance quote. Figures and customer details were removed; Entry Fee is marked 5.",
    },
  },
  {
    id: "kooya",
    field: "defer",
    example: {
      image: "/assets/images/quote-guide/kooya/defer-example.webp",
      alt: "Redacted Kooya Employee authorisation section with the 2-month deferral line marked 4",
      caption: "The authorisation section of a separate Kooya quote, with the deferral line marked 4.",
    },
  },
];

export function exampleFor(id: ProviderId, field: GuideField): FieldExample | null {
  return FIELD_EXAMPLES.find((e) => e.id === id && e.field === field)?.example ?? null;
}

/** Redacted image to show for a field: a special example, a crop, or the whole page. */
export function templateFor(id: ProviderId, field: GuideField): string | null {
  const example = exampleFor(id, field);
  if (example) return example.image;
  const pageContext = quoteImages.pageContextFields as Partial<Record<ProviderId, GuideField[]>>;
  return cropFor(id, field) ?? (markerFor(id, field) || pageContext[id]?.includes(field) ? pageFor(id) : null);
}

/** Plain names for each field, for headings and image alt text. */
export const FIELD_NAMES: Record<GuideField, string> = {
  baseValue: "FBT base value", driveaway: "Drive-away price", term: "Lease term", defer: "Months deferred",
  docFee: "Documentation fee", residual: "Residual", payment: "Finance payment", luxAdj: "Luxury adjustment",
  running: "Running costs", insurance: "Insurance", fees: "Management fees", mileage: "Kilometres per year",
  financedInsurance: "First-year insurance financed up front",
  amountFinanced: "Total amount financed",
  brokerage: "Brokerage",
  financedCovers: "Optional covers financed up front",
};

/**
 * The picture to show for a field, in the same order the inline "Show me" uses: the pointer's own
 * example (e.g. the GST credit x 11 crop), a special example, then a crop or the marked page.
 */
export function pictureFor(id: ProviderId, field: GuideField): string | null {
  const own = pointersFor(id, field).find((p) => p.example)?.example;
  return own?.image ?? exampleFor(id, field)?.image ?? templateFor(id, field);
}

/**
 * True when the provider's quotes don't print this line: its only picture would be the whole page
 * with nothing marked, which reads as "it's in there somewhere". (Smart Leasing's drive-away price.)
 */
export function notOnQuote(id: ProviderId, field: GuideField): boolean {
  const picture = pictureFor(id, field);
  if (!picture || /\/field-[^/]+\.webp$/.test(picture)) return false;
  if (pointersFor(id, field).some((p) => p.example) || exampleFor(id, field)) return false;
  return !markerFor(id, field) && !lineLabelFor(id, field);
}

/** The top edge and height of a numbered line on the converted full page. */
export function markerFor(id: ProviderId, field: GuideField): { y: number; h: number } | null {
  const markers = quoteImages.markers as Record<string, Record<string, { y: number; h: number }[]>>;
  return markers[id]?.[field === "insurance" ? "running" : field]?.[0] ?? null;
}

/**
 * The number(s) that mark this field on the provider's whole redacted page, e.g. "2" or "7a or 7b".
 * Crops show a tick instead, so the whole-page caption names the number to look for.
 */
export function lineLabelFor(id: ProviderId, field: GuideField): string | null {
  const labels = (quoteImages as { lineLabels?: Record<string, Record<string, string[]>> }).lineLabels;
  const list = labels?.[id]?.[field === "insurance" ? "running" : field];
  return list?.length ? list.join(" or ") : null;
}

/** Intrinsic dimensions reserve space before a quote image finishes loading. */
export function imageSizeFor(image: string | null): { w: number; h: number } | null {
  if (!image) return null;
  const prefix = "/assets/images/quote-guide/";
  if (!image.startsWith(prefix)) return null;
  const images = quoteImages.images as Record<string, { w: number; h: number }>;
  return images[image.slice(prefix.length)] ?? null;
}
