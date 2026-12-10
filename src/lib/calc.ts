/** Arabic-Indic and Persian digits, plus their separators, to plain ASCII. */
export const latinDigits = (s: string) =>
  s
    .replace(/[٠-٩]/g, (c) => String(c.charCodeAt(0) - 0x0660))
    .replace(/[۰-۹]/g, (c) => String(c.charCodeAt(0) - 0x06f0))
    .replace(/٫/g, ".")
    .replace(/[٬،]/g, ",");

/** Parses user-typed numbers; NaN when the text is not a number. */
export function toNumber(s: string): number {
  const t = latinDigits(String(s)).replace(/[,\s]/g, "");
  return /^\d+(\.\d*)?$/.test(t) ? Number(t) : NaN;
}

export function calcSavings(branches: number, spendPerBranch: number, ratePct: number) {
  const monthlySpend = branches * spendPerBranch;
  const total = monthlySpend * 12;
  return { monthly: (monthlySpend * ratePct) / 100, annual: (total * ratePct) / 100, total };
}
