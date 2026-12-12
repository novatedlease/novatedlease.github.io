---
title: "How to read an ORIX novated lease quote"
description: "Find the numbered fields on a redacted ORIX quote and enter them in the Guided novated lease calculator."
datePublished: "2026-11-18"
---

# How to read an ORIX novated lease quote

<!-- quote-review:begin -->
*Checked against 4 quote examples; latest layout reviewed Nov 2026.*
<!-- quote-review:end -->

We checked an [ORIX petrol-car quote from September 2025](https://www.reddit.com/r/NovatedLeasingAU/comments/1nnfgrg/), two EV quotes ([September 2026](https://www.reddit.com/r/NovatedLeasingAU/comments/1wb57rl/), [November 2026](https://www.reddit.com/r/NovatedLeasingAU/comments/1xo5ufn/)), and a [November comparison quote](https://www.reddit.com/r/NovatedLeasingAU/comments/1xp2oq9/). The petrol quote prints a nonzero FBT base value. The EV quotes print $0.00 in that field despite showing vehicle prices. None of these ORIX screenshots prints a single drive-away total.

<!-- provider-traps:begin -->
## What catches people out on an ORIX quote

- **FBT base value:** Use printed FBT base (inc GST) if nonzero. If $0, add retail, options and delivery, subtract discounts, then add GST. Confirm.
- **Drive-away price:** No drive-away total? Add stamp duty, rego & CTP, Luxury Car Tax and “GST not recoverable” to the FBT base value, as printed (no × 1.1).
<!-- provider-traps:end -->

![Redacted ORIX price table with FBT base value and drive-away components marked](/assets/images/quote-guide/orix/redacted-price-breakdown.webp)

*An excerpt from the September 2025 quote. Field 1 is a printed nonzero FBT base value. Field 2 marks the four rows that are added to the FBT base value, as printed, to get the drive-away price; the red cross marks “Capital cost for Vehicle Lease”, which leaves out GST and so is not the drive-away price. All quoted amounts and identifying details were removed.*

![Redacted ORIX price rows grouped for the FBT base value calculation](/assets/images/quote-guide/orix/field-baseValue-calculation.webp)

*For ex-GST car-price rows, add retail, options and delivery, then subtract the discount and multiply by 1.10. If the discount already has a minus sign, add that signed amount instead; do not subtract it twice. Stamp duty sits outside the box.*

![Redacted ORIX EV quote with the zero FBT base value row crossed out](/assets/images/quote-guide/orix/field-baseValue-zero.webp)

*A different ORIX EV quote incorrectly printed $0.00 for FBT base value. FBT exemption does not make the car's base value zero. Estimate it from the car-price rows, then ask ORIX to confirm.*

![Redacted ORIX agreement page with numbered fields](/assets/images/quote-guide/orix/redacted-quote.webp)

*The agreement page comes from the November comparison quote. Customer values and identifying details removed. Your quote may use a different layout.*

## Numbered field guide

<!-- provider-table:begin -->
| # | On the quote | In Guided |
|---|---|---|
| 1 | FBT base value (inc GST), when nonzero | FBT base value, including GST. If ORIX prints $0.00, estimate it from the vehicle-price rows and ask ORIX to confirm. |
| 2 | Vehicle price table, if there is no printed drive-away total | Start from the FBT base value, then add purchase stamp duty, registration & CTP, Luxury Car Tax and “GST not recoverable from Input Tax Credit” as printed. Don't multiply those rows by 1.1. “Capital cost for Vehicle Lease” is not the drive-away total. |
| 3 | Term (months) | Lease term |
| 5 | "Other Fees" paragraph or fine print (e.g. Non-Appointed Dealer Fee, Establishment Fee) | Documentation fee, ex GST. Check whether it is capitalised into the lease rental. |
| 6 | Residual value (ex GST) | If you see “Residual value (ex GST)”, choose Excluding GST. |
| 7 | Lease Rental (Charge (Monthly)) | Finance payment, per month. Check your quote's GST heading and footnote before choosing the GST basis. |
| 8 | Luxury vehicle non-deductible (if applicable) | Luxury vehicle adjustment, per month |
| 9 | Maintenance, Tyres, Energy, Comprehensive insurance, Registration renewal | Running-cost boxes, per month, ex GST |
| 10 | ORIX management fee | Lease management fees |
| 11 | Interest Rate | Compare with the effective rate Guided shows |
<!-- provider-table:end -->

One reviewed agreement page says “Unless clearly stated otherwise … exclusive of GST”. Check that footnote and the headings on your own quote before choosing the payment's GST basis.

**ORIX is wrong to label the FBT base value as $0.00 on the reviewed EV quotes.** An eligible EV can be exempt from FBT, but that exemption does not erase the car's cost-based FBT base value. The [ATO says](https://www.ato.gov.au/businesses-and-organisations/hiring-and-paying-your-workers/fringe-benefits-tax/types-of-fringe-benefits/fbt-on-cars-other-vehicles-parking-and-tolls/electric-cars-exemption) an exempt EV benefit can still require a *notional taxable value* for reportable fringe benefits. To estimate the base value when ORIX prints $0.00, start with **retail price + options + dealer delivery − discount**. If the quote prints the discount as a negative amount, add that signed amount instead of subtracting it twice. If those rows are labelled excluding GST, multiply their *net total* by **1.10**. Do not add GST to the retail row alone. Do not include stamp duty or registration/CTP. The pictured petrol quote's nonzero printed FBT value reconciles this way. The [ATO's car base-value guidance](https://www.ato.gov.au/businesses-and-organisations/hiring-and-paying-your-workers/fringe-benefits-tax/types-of-fringe-benefits/fbt-on-cars-other-vehicles-parking-and-tolls/cars-and-fbt/taxable-value-of-a-car-fringe-benefit) includes GST in the car's cost price and excludes registration and stamp duty. Ask ORIX to confirm the estimate on your quote.

To work out a **drive-away price**, start from the FBT base value, which already includes GST on the car. Then add purchase stamp duty, registration & CTP, Luxury Car Tax and “GST not recoverable from Input Tax Credit”, each as printed. Don't multiply those four rows by 1.1. If ORIX printed $0 as the FBT base value, use the figure you worked out above instead. As a check, “Capital cost for Vehicle Lease” plus the FBT base value ÷ 11 gives the same total: the capital cost is the same sum without the car's GST. **This is a total worked out from the rows, not a drive-away price printed by ORIX.**

![Redacted ORIX price table with the FBT base value and the four added rows outlined](/assets/images/quote-guide/orix/field-driveaway-parts.webp)

In the [November sanity-check thread](https://www.reddit.com/r/NovatedLeasingAU/comments/1xo5ufn/sanity_check/), the poster later found an establishment fee in the quote's fine print. It explained a gap between the printed capital cost and the base implied by the residual. Check for such a fee on your own quote and ask ORIX whether it is financed and included in the residual calculation. That quote also labels a *discount rate*; it does not establish that the rate equals the effective interest rate calculated from the payments. Ask ORIX for the rate definition and repayment schedule if the figures differ.

<!-- provider-missing:begin -->
## If a figure isn't on your quote

- **Months deferred:** Can’t find months deferred on your ORIX quote? Choose “Not sure” (we’ll assume 2) unless told otherwise.
<!-- provider-missing:end -->

<!-- provider-related:begin -->
## Related on this site

- **Rates:** 21 of the 833 quotes in the [rate study](/costs-and-savings/novated-lease-interest-rates-reddit-quotes/#by-provider) were from ORIX, with a median effective interest rate of 7.8% (all providers: 9.7%). Check yours with the [quote lookup](/tools/quote-lookup/).
- ORIX's online calculator is one of the [20 novated lease calculators reviewed](/start-here/calculator-comparison/).
- [How to read a novated lease quote](/start-here/how-to-read-a-novated-lease-quote/): what each line means, for any provider.
- [How to use the calculator](/start-here/use-nl-calculator/)
<!-- provider-related:end -->

[Open Guided mode →](/calculator/) · [All provider quote guides →](/start-here/provider-quote-guides/)
