export const money = (n: number, currency: string, digits?: number) => {
  const d = digits ?? (Math.abs(n) >= 1000 ? 0 : 2);
  return new Intl.NumberFormat("en-IE", { style: "currency", currency, minimumFractionDigits: d, maximumFractionDigits: d }).format(n).replace("-", "−");
};
export const compact = (n: number, currency?: string) => new Intl.NumberFormat("en-IE", { notation: "compact", maximumFractionDigits: 1, ...(currency ? { style: "currency", currency } : {}) }).format(n).replace("-", "−");
export const pct = (n: number, digits = 0) => `${(n * 100).toFixed(digits)}%`.replace("-", "−");
export const count = (n: number) => Math.round(n).toLocaleString("en-US");
export const day = (iso: string) => new Date(iso).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric", timeZone: "UTC" });
export const VERDICTS = { enter: { label: "Worth entering", tone: "good" }, enter_with_conditions: { label: "Only with conditions", tone: "warn" }, avoid: { label: "Avoid as is", tone: "bad" } } as const;
export const GROWTH = { growing: "Growing", stable: "Stable", declining: "Declining", unclear: "Unclear" } as const;
export const LEVEL = { low: "Low", medium: "Medium", high: "High" } as const;

export const STATUS = { verified: { label: "Verified", cls: "bg-good-soft text-good" }, estimated: { label: "Estimated", cls: "bg-warn-soft text-warn" } } as const;
export const accessNote = (s: { access: string; via: string }) => (s.access === "excerpt" ? "Read as a search excerpt; page not opened" : s.access === "api" ? `Data service: ${s.via}` : "Page opened and quote checked");
