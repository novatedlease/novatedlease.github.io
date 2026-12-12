---
title: "How to use the novated lease calculator"
datePublished: "2026-02-06"
dateModified: "2026-11-09"
description: Step-by-step guide on how to use the independent novated lease calculator — input fields, key assumptions, common pitfalls, and how to interpret the results.
---

# How to use the novated lease calculator: step-by-step guide

The [novated lease calculator](/calculator/) helps you **compare the real-world costs and benefits of a novated lease** against practical alternatives such as paying cash, using a car loan, or keeping your current vehicle.

It is a fully web-based, interactive calculator. Results update automatically as you change inputs. Most fields include an information tooltip ⓘ — hover or tap for explanations, definitions, and common pitfalls.

### Guided mode vs Advanced mode

The calculator opens in **Guided mode** by default. It walks you through one screen at a time, showing an example quote so you can see where each figure lives, and warning you when a number looks off (for example a monthly payment typed under "per fortnight", or a residual value that includes GST).

If you don't have a quote yet, answer **"No, I'm just exploring"** at the start. You're then asked just a handful of questions: vehicle type, approximate drive‑away price, lease term, annual kilometres, your taxable income and where your cash would otherwise sit (for an electric car, also whether the lease would start before or after 1 April 2027, when the EV FBT phase-out begins). The calculator fills in the rest (running costs, lease rate, residual value, and more) using reasonable market assumptions. Every one of these assumptions is listed transparently under **"Assumptions we made for you,"** each with a note explaining how it was derived, so nothing is hidden. The estimate assumes your employer calculates super on your pre-lease salary (the most common case), so your super isn't reduced; entering a quote lets you change that. On the results page, **"Try different numbers"** lets you drag the drive‑away price, kilometres, income, lease term and assumed interest rate and watch the result change.

If you have a real quote, Guided mode asks for it screen by screen and checks each figure as you go. The results screen lets you prepare an editable plain-text summary for a forum post, copy a share link, or save the result. Your answers stay on your device so you can come back later.

For every input on one page, plus the deeper analysis (effective interest rate, take‑home pay impact, super guarantee effects, worst‑case early‑termination scenarios), open **Advanced mode**: use **"See full details in Advanced mode"** under any result, **"Open full workings in Advanced mode"** at the bottom of the results screen, or the **Guided | Advanced** toggle at the top of the calculator. Your Guided answers are copied across, so you can refine or override any assumption with your own figures. It's a one-way copy: changes you make in Advanced mode don't flow back to Guided mode, and the calculator asks before replacing figures you've changed there. Share links and saved quotes open in Advanced mode. The steps below describe Advanced mode's full set of inputs.

First time here? Click **"✨ New here? Take the quick tour"** for a short guided walkthrough of both modes. You can dismiss it permanently once you're comfortable with the calculator — it stays reachable afterwards from a link in the footer.

---

## Step 1: Enter Basic Information (Left-Hand Input Panel)

Before starting, gather the following information about the vehicle and your personal finances.

### Vehicle details

- **Vehicle type**  
  Select **EV** or **Petrol / diesel / hybrid**. Plug‑in hybrids should be entered as *Petrol / diesel / hybrid*, as they no longer qualify for FBT exemption from 1 April 2025 onward.

- **Vehicle condition**  
  Choose between *new*, *used (dealer sale)*, or *used (private sale)*.  
  This selection is important as it determines GST treatment and EV FBT eligibility. A private sale can still get the GST saving [through a dealer middleman](/costs-and-savings/used-car-gst-saving/).

- **FBT base value**  
  The value used for Fringe Benefits Tax calculations.  
  Often labelled as *vehicle value*, *vehicle RRP*, or *vehicle subtotal* (Tesla terminology).  
  If not explicitly listed, derive it by subtracting stamp duty, registration, and compulsory third‑party insurance from the drive‑away price. GST and any Luxury Car Tax payable should remain included.

- **Drive‑away price**  
  The total amount you would pay if purchasing the vehicle outright with cash.

- **Estimated market value at 5 years**  
  Even if your lease or loan term is shorter, the calculator requires a 5‑year estimate and will interpolate the value to your chosen end date.  
  This auto‑fills as ~40% of your drive‑away price while you type, until you manually override it with a more accurate figure (e.g. from a resale value guide). When comparing against a cash purchase of the same car, this figure [cancels out](/costs-and-savings/residual-values-vs-sales-price/).

---

### Your financial details

- **Total taxable income**  
  Your full taxable income across all sources, after deductions.

- **Home loan offset interest rate** 

    - If using a personal home loan offset: enter the actual loan interest rate.  
    - If using a investment property offset or savings account: enter the *post‑tax equivalent* interest rate (after marginal tax + 2% Medicare levy).  
    - If the cash source is non‑income‑producing: enter 0%.
    - If the cash would otherwise have been invested in other assets (e.g. shares): While you could use an estimated post-tax return for this calculation, I discourage doing so. Equity returns are highly variable over a 1–5 year horizon, and a fixed assumed return may create a misleading sense of precision. Properly modelling this would require incorporating negative-return scenarios, which is not supported in this calculator.

- **Super guarantee calculated from pre‑NL income**  
  This is usually **Yes**, but I strongly recommend confirming with payroll.  
  If your employer calculates super on post‑NL income, this can result in a substantial long‑term loss in super contributions ([why some do](/special-and-policy/super-guarantee/)).
  
---

### Lease details

- **Documentation fee**  
  One-off fees financed with the car (establishment, set-up, PPSR), excluding GST, or $0 if not applicable.

- **Extras financed with the car**  
  Anything else the finance repays besides the car and its fees, as printed on your quote ([how to spot them](/start-here/how-to-read-a-novated-lease-quote/#financed-amount-is-it-clean)): first-year insurance, lease protection, small damage repair and similar. These count in the effective interest rate. Leave out the provider's brokerage or commission, even when it's built into the quote's "total amount financed" (as on Smart Leasing quotes): it's a cost of the finance, not something financed for you. If first-year comprehensive insurance is among them, also enter it under **Of that, first-year insurance**, so the running-cost budget doesn't count that year's premium twice.

- **Lease start date**  
  Automatically set to approximately one month from today's date.  
  This is used to accurately account for financial‑year and FBT-year boundaries.

- **Lease duration**  
  Select between 1 and 5 years. Fractional terms (e.g. 13‑month leases) are not supported.

- **Vehicle finance**  
  Enter the figure from your quote (toggle between per‑fortnight and per‑month display).  
  If you do not yet have a quote, a placeholder at the [median of 833 real quotes, about 9.7%](/costs-and-savings/novated-lease-interest-rates-reddit-quotes/), is a reasonable approximation.  
  The **− / +** buttons beside the effective interest rate, just below this field, nudge the rate down or up by 0.1% at a time (hold to repeat), recalculating the fortnightly figure live — handy for exploring "what if my rate were X%" without doing the maths yourself.  
  **Smart Leasing / MillarX customer?** These two providers quote a figure derived from the full lease term, but only a subset of those periods are actual finance payments — entering it directly inflates the effective interest rate the calculator computes. Use the **"Smart Leasing / MillarX customer?"** adjustment link just below this field to convert your quoted figure to the finance-only amount the calculator expects. See [why this adjustment is needed and how it works](/special-and-policy/smart-leasing-millarx-payment-structure/) for the full explanation.

- **Luxury Vehicle Adjustment (per fortnight)**  
  Only relevant for vehicles above the vehicle cost limit ($69,883 for FY2026–27).  
  This is an employer‑imposed accounting adjustment.  
  Further explanation is available [here](https://www.sgfleet.com/docs/australialibraries/novated/novated-support/7-sgf-oct2024-luxury-vehicle-adjustment.pdf).

---

### Annual running costs

Include fuel or electricity, servicing, insurance, registration, tyres, and other expected costs.

- Use figures from your quote if you want the calculator’s outputs to match your lease exactly.
- Confirm whether your employer passes on GST savings.
- **Electricity** should be left at the default value, which is automatically calculated as **5.47 cents × annual kilometres**, in line with the [ATO’s standard EV electricity claim method](/running-costs/ev-home-charging-shortcut/). This figure re‑calculates live whenever you change annual kilometres, until you manually override it.  
    - If you will charge mostly at commercial charger and intend to claim actual commercial charging fees instead of the 5.47c/km method, you may enter the estimated commercial charging cost here (if it exceeds the amount derived using the 5.47c/km method).
    - In all other circumstances, do **not** enter your actual electricity expense here — that is handled separately in the subsequent Electricity section.

--- 

### Electricity section (for EV)

- Enter the **electricity tariff cost (AUD per kWh)** and the **vehicle efficiency (Wh/km)**. 
- If you are unsure, just leave it at the default value. 
- You could alternatively enter an "annual charging cost" if you have a more accurate estimate (e.g. if you frequently charge at commercial chargers). 

---

### General notes

- Pay close attention to whether values are **inclusive or exclusive of GST**.
- Ensure you enter **fortnightly vs annual figures** correctly.
- If your quote is monthly, convert to fortnightly by multiplying by 12 and dividing by 26.  
  **Do not divide by 2**, as this introduces inaccuracy.
- To convert fortnightly running costs to annual running costs, multiply by 26. 

---

## Step 2: Enable Optional Comparisons

By default, the calculator compares **novated lease vs cash purchase**.

You may optionally enable:

- **Compare with car loan**, or
- **Compare with keeping current car**

Once enabled, enter the additional required details for those scenarios.

---

## Step 3: Review the Summary Tab

The **Summary** tab provides a high‑level overview of outcomes across each pathway.

- Cashflow and liability positions are compared side by side.
- When comparing against keeping your current car, the vehicle asset value is included.
- If your lease or loan term is shorter than 5 years, you can choose whether results are evaluated at:
    - the 5‑year mark, or
    - the end of the lease/loan.

---

## Step 4: Review the Details Tab

The **Details** tab contains the full underlying breakdown:

- **Basic information**  
  Key derived figures such as amount financed and residual value.

- **Section 1 – Lease payments**  
  Pre‑tax deductions, take‑home impact, totals, and year‑by‑year breakdowns.

- **Section 2 – Financial summary**  
  Complete cashflow, asset, and liability modelling for each pathway.

- **Section 3 – Effective interest rate**  
  Back‑calculated interest rate implied by your lease, with optional amortisation schedule ([why lease rates look high](/costs-and-savings/why-nl-interest-looks-high/)).

- **Section 4 – Adjusted taxable income**  
  Estimated ATI after novated leasing (relevant for HECS, childcare subsidy, Medicare levy surcharge, etc; see [FBT, RFBA and ATI explained](/costs-and-savings/fbt-rfba-ati-explained/)).

- **Section 5 – Super guarantee**  
  Quantifies potential super losses if contributions are calculated on post‑NL income.

- **Section 6 – Rate sensitivity check**  
  Sensitivity testing against a hypothetical lease priced at a wholesale finance rate (e.g. ~7% according to an industry insider). 

- **Section 7 – Early termination risk**
  Illustrates the worst-case additional cost if a novated lease ends early (e.g. redundancy), compared with buying the car outright with cash. A graph indicates the timepoint where early termination may result in novated lease being worse than cash purchase. [How bad can it get?](/risks/how-bad-can-early-termination-get/) works through two examples. 

---

## Step 5: Review the Compare Tab

While the Summary and Details tabs analyse **one scenario at a time**, the **Compare** tab lets you line up pathways from **multiple saved quotes** side by side — e.g. a novated lease arrangement on a $60k EV vs a cash purchase of a $30k petrol car.

- Requires at least **two saved quotes** first (see **Quotes** under Other Features below) — save each scenario you want to compare before switching to this tab.
- Each saved quote can contribute up to four pathway rows — **Novated Lease**, **Offset Cash**, and (if enabled on that quote) **Car Loan** and **Keep Old Car** — tick the checkboxes next to the ones you want in the comparison, up to 8 pathways at once.
- A **ranking table** shows the net cash-flow, asset, and liability position for each selected pathway at both the 5‑year mark and lease/loan end, so you can see at a glance which comes out ahead.
- A **detailed breakdown table** below it itemises exactly where the numbers come from for each pathway — lease/loan payments, running costs, charging delta (EV only), residual value payable, car asset value, and additional home loan interest accrued — useful when two pathways land close together and you want to see which line items are driving the difference.

---

## Other Features

- **Reset button**  
  Resets all Advanced‑mode inputs back to the same starting point the exploring path uses by default (a representative ~$65,000 EV, 15,000km/year, 5‑year lease).

- **Copy link**  
  Generates a URL containing your current inputs, useful for sharing with a partner or online forum.

- **Quotes**  
  Save and reload scenarios within the same browser and device.  
  To transfer between devices, use **Copy link** as a workaround.

---

## Important Tips and Common Pitfalls

- In Advanced mode, the lease payment is **not generated for you**: enter your quote's figure, or use the effective-rate buttons to set a realistic estimate.
- The estimated market value at lease end materially affects results — use a realistic assumption.
- Always include **all income sources and any pre-existing deductions** when entering taxable income.

---

## Final Notes

- This calculator is designed to provide **transparent, apples‑to‑apples comparisons**.
- Its accuracy depends on **reasonable assumptions and correct inputs**. You are solely responsible for incorrect inputs resulting in incorrect outputs.
- Treat the output as decision support, not financial advice.
- Consider other risks (job security, exit risk, subsidy impact, borrowing capacity) alongside the numbers. The [novated lease checklist](/tools/checklist/) gathers them in one place.
