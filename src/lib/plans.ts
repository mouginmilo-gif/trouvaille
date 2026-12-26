export type Plan = "free" | "pro" | "premium";
export type Depth = "basic" | "extended" | "advanced";
export type SectionKey = "overview" | "market" | "demand" | "competitors" | "customers" | "pricing" | "suppliers" | "financials"
  | "marketing" | "risks" | "swot" | "brand" | "conclusion";

export interface Entitlements {
  label: string;
  depth: Depth;
  runsPerMonth: number;
  sections: SectionKey[];
  compare: boolean;
  export: boolean;
  followups: boolean;
}

const ALL: SectionKey[] = ["overview", "market", "demand", "competitors", "customers", "pricing", "suppliers", "financials",
  "marketing", "risks", "swot", "brand", "conclusion"];

/** The single place plan limits live. Billing only has to set profiles.plan. */
export const PLANS: Record<Plan, Entitlements> = {
  free: { label: "Free", depth: "basic", runsPerMonth: 1, sections: ["overview", "demand", "conclusion"], compare: false, export: false, followups: false },
  pro: { label: "Pro", depth: "extended", runsPerMonth: 10, sections: ALL, compare: true, export: false, followups: true },
  premium: { label: "Premium", depth: "advanced", runsPerMonth: 40, sections: ALL, compare: true, export: true, followups: true },
};

/** How hard the engine works at each depth. */
export const DEPTH: Record<Depth, { shortlist: number; rounds: number; queriesPerTopic: number; pagesPerRound: number; replacements: number }> = {
  basic: { shortlist: 4, rounds: 1, queriesPerTopic: 2, pagesPerRound: 3, replacements: 0 },
  extended: { shortlist: 5, rounds: 2, queriesPerTopic: 3, pagesPerRound: 4, replacements: 1 },
  advanced: { shortlist: 6, rounds: 3, queriesPerTopic: 3, pagesPerRound: 5, replacements: 2 },
};
