/** Verified from https://covenant.izzianity27.org/donate and izzianity27-site/site/donate.html */
export const SUPPORT_PAGE_URL = "https://covenant.izzianity27.org/donate";
export const GIVE_DIRECT_URL = "https://covenant.izzianity27.org/give";

export const SUPPORT_TIERS = [
  {
    id: "monthly127",
    label: "$1.27 / month",
    href: "https://buy.stripe.com/4gM5kD5tZ2Nd1GK7kYeME0a",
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
