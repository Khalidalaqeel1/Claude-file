export const LOCALES = ["en", "ar"] as const;
export type Locale = (typeof LOCALES)[number];
export const LOCALE_COOKIE = "buyora_locale";

export const isLocale = (v: unknown): v is Locale => v === "en" || v === "ar";
export const dirOf = (l: Locale) => (l === "ar" ? "rtl" : "ltr");

/** Latin digits in both languages, matching common Saudi business usage. */
export const fmtNumber = (n: number, l: Locale, max = 0) =>
  new Intl.NumberFormat(l === "ar" ? "ar-SA-u-nu-latn" : "en-SA", { maximumFractionDigits: max }).format(n);

export const fmtSar = (n: number, l: Locale) => (l === "ar" ? `${fmtNumber(n, l)} ر.س` : `SAR ${fmtNumber(n, l)}`);

export const fmtDate = (v: string | Date, l: Locale) =>
  new Intl.DateTimeFormat(l === "ar" ? "ar-SA-u-ca-gregory-nu-latn" : "en-GB", {
    day: "numeric", month: "short", year: "numeric", timeZone: "Asia/Riyadh",
  }).format(new Date(v));
