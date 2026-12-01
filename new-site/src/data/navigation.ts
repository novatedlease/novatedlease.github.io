export interface NavItem {
  label: string;
  href: string;
  external?: boolean;
  /** When set, a subheading is rendered above this item within its dropdown/drawer section. */
  heading?: string;
}

export interface NavSection {
  label: string;
  href?: string;
  items?: NavItem[];
}

export type NavEntry = NavItem | NavSection;

export const navigation: NavEntry[] = [
  { label: 'Home', href: '/' },
  {
    label: 'Calculator',
    href: '/calculator/',
    items: [
      { label: 'Novated Lease Calculator', href: '/calculator/' },
      { label: 'Employer BYO Checker', href: '/tools/byo-employer-check/', heading: 'Other Tools' },
      { label: 'Checklist', href: '/tools/checklist/' },
      { label: 'Real Quotes for Your Car', href: '/tools/quote-lookup/' },
    ],
  },
  {
    label: 'Fundamentals',
    items: [
      { label: 'What is a novated lease, really?', href: '/start-here/what-is-novated-lease/', heading: 'Getting Started' },
      { label: 'EV vs ICE novated leases compared', href: '/start-here/ev-vs-ice-compared/' },
      { label: 'Is a novated lease worth it?', href: '/start-here/is-it-worth-it/' },
      { label: 'How to read a novated lease quote', href: '/start-here/how-to-read-a-novated-lease-quote/', heading: 'Using the Tools' },
      { label: 'Find figures on your provider quote', href: '/start-here/provider-quote-guides/' },
      { label: 'How to use the calculator', href: '/start-here/use-nl-calculator/' },
      { label: '20 novated lease calculators reviewed', href: '/start-here/calculator-comparison/' },
      { label: 'Glossary of terms', href: '/start-here/glossary/', heading: 'Reference' },
    ],
  },
  {
    label: 'Mechanisms',
    items: [
      { label: 'Overview', href: '/costs-and-savings/' },
      { label: 'Why "tax saved" is wrong', href: '/costs-and-savings/why-tax-saved-is-wrong/', heading: 'Savings & Tax Traps' },
      { label: '$21,320 "savings" → $5,591 net loss', href: '/costs-and-savings/false-saving-example/' },
      { label: 'Smartleasing quote: $22,000 cheaper', href: '/costs-and-savings/real-example-smartleasing-22000-cheaper/' },
      { label: '$81k Tesla cost-neutral to $25k Mazda', href: '/costs-and-savings/ev-nl-vs-keeping-petrol-car/' },
      { label: 'The "$70k too low" myth — corrected', href: '/costs-and-savings/low-income-novated-lease-savings/' },
      { label: 'What 839 real quotes charge', href: '/costs-and-savings/novated-lease-interest-rates-reddit-quotes/', heading: 'Interest Rates' },
      { label: 'Why interest rates look high', href: '/costs-and-savings/why-nl-interest-looks-high/' },
      { label: 'Effective rates on short leases & cheap cars', href: '/costs-and-savings/effective-interest-rate-short-leases-cheaper-cars/' },
      { label: 'GST not passed on: 7.9% that costs like 11%', href: '/costs-and-savings/gst-not-passed-on-inflates-eir/' },
      { label: 'FBT, RFBA, and adjusted taxable income', href: '/costs-and-savings/fbt-rfba-ati-explained/', heading: 'FBT & GST' },
      { label: 'Used EV instead of new?', href: '/costs-and-savings/used-ev-novated-lease/' },
      { label: 'Used-car GST secret (Division 66)', href: '/costs-and-savings/used-car-gst-saving/' },
      { label: 'All about residual values', href: '/costs-and-savings/why-residual-values-matter/', heading: 'Residual Values' },
      { label: "You don't have to sell above residual", href: '/costs-and-savings/residual-values-vs-sales-price/' },
    ],
  },
  {
    label: 'Running Costs',
    items: [
      { label: 'Overview', href: '/running-costs/' },
      { label: 'Running costs as a "piggy bank"', href: '/running-costs/running-costs-piggy-bank/' },
      { label: 'ATO EV home charging shortcut', href: '/running-costs/ev-home-charging-shortcut/' },
      { label: 'Employers not passing on GST saving', href: '/running-costs/failure-to-pass-gst-saving/' },
      { label: 'Insurance premium vs excess', href: '/running-costs/insurance-premium-and-excess/' },
    ],
  },
  {
    label: 'Risks',
    items: [
      { label: 'Overview of risks & exit strategies', href: '/risks/' },
      { label: 'What happens on early termination', href: '/risks/early-termination/', heading: 'Early Termination' },
      { label: 'How bad can early termination get', href: '/risks/how-bad-can-early-termination-get/' },
      { label: 'Lease length, residuals, and risk', href: '/risks/lease-length-and-risk/', heading: 'Managing Risk' },
      { label: 'Risk mitigation strategies', href: '/risks/risk-mitigation/' },
      { label: 'Think like a gambler', href: '/risks/novated-lease-risk-adjusted-decision/' },
    ],
  },
  {
    label: 'Special Cases',
    items: [
      { label: 'Overview', href: '/special-and-policy/' },
      { label: 'EV FBT wind-back — 2026 Budget', href: '/special-and-policy/ev-fbt-exemption-phase-out-budget-2026/', heading: 'EV FBT Exemption' },
      { label: 'EV FBT exemption review timing', href: '/special-and-policy/ev-fbt-exemption-review-timing/' },
      { label: 'LCT threshold & FBT exemption', href: '/special-and-policy/lct-threshold-fbt-exemption/' },
      { label: "Don't double-count the NFP FBT cap", href: '/special-and-policy/fbt-exemption-double-counting/', heading: 'FBT & Salary Packaging Caps' },
      { label: 'NSW Health "Employer Share"', href: '/special-and-policy/nsw-health-employer-share/' },
      { label: 'Home loan borrowing capacity', href: '/special-and-policy/borrowing-capacity/', heading: 'Downstream Impact' },
      { label: 'HECS / HELP repayments', href: '/special-and-policy/hecs-help/' },
      { label: 'Childcare subsidy impact', href: '/special-and-policy/childcare-subsidy/' },
      { label: 'Super guarantee & payroll risks', href: '/special-and-policy/super-guarantee/' },
      { label: 'Smart Leasing / MillarX payment structure', href: '/special-and-policy/smart-leasing-millarx-payment-structure/', heading: 'Miscellaneous' },
      { label: 'Why novated leasing is poorly regulated', href: '/special-and-policy/why-poorly-regulated/' },
    ],
  },
  {
    label: 'About',
    items: [
      { label: 'Who I am', href: '/about/about-me/' },
      { label: 'Calculator history', href: '/about/history/' },
      { label: 'What readers say', href: '/about/what-readers-say/' },
      { label: 'Privacy Policy', href: '/about/privacy/' },
      { label: 'Disclaimer', href: '/about/disclaimer/' },
      { label: 'Contact', href: '/about/contact/' },
      { label: '☕ Buy me a coffee', href: 'https://buymeacoffee.com/changyang1230', external: true },
    ],
  },
];

export function isNavItem(entry: NavEntry): entry is NavItem {
  return !('items' in entry);
}

export function isNavSection(entry: NavEntry): entry is NavSection {
  return 'items' in entry;
}
