/** Verified from https://covenant.izzianity27.org/donate and izzianity27-site/site/donate.html */
export const SUPPORT_PAGE_URL = "https://covenant.izzianity27.org/donate";
export const GIVE_DIRECT_URL = "https://covenant.izzianity27.org/give";
export const VOLUNTARY_SUPPORT_URL = "https://donate.stripe.com/dRm8wP6y35Zpdps8p2eME0b";

export const SUPPORT_TIERS = [
  {
    id: "voluntaryCustom",
    label: "Voluntary support — choose amount",
    href: VOLUNTARY_SUPPORT_URL,
  },
  {
    id: "monthly527",
    label: "$5.27 / month",
    href: "https://buy.stripe.com/00weVd6y35Zp3OS0WAeME06",
  },
  {
    id: "monthly1027",
    label: "$10.27 / month",
    href: "https://buy.stripe.com/00waEX09FgE32KO9t6eME08",
  },
  {
    id: "oneTime2727",
    label: "$27.27 one-time",
    href: "https://buy.stripe.com/cNieVdbSn9bB0CGcFieME09",
  },
] as const;
