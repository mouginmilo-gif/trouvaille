import type { Fact, Source } from "./types";
import type { Assumptions, FinancialModel } from "./finance";

export const CRITERIA = {
  demand: { label: "Market demand", weight: 25 },
  profitability: { label: "Profitability potential", weight: 25 },
  competition: { label: "Competition and differentiation", weight: 15 },
  simplicity: { label: "Operational simplicity", weight: 15 },
  acquisition: { label: "Customer acquisition potential", weight: 10 },
  scalability: { label: "Long-term scalability", weight: 10 },
} as const;
export type Criterion = keyof typeof CRITERIA;
export const CRITERION_KEYS = Object.keys(CRITERIA) as Criterion[];

export interface Rating { criterion: string; factor: string; rating: number; rationale: string; factIds: string[] }
export interface ScoreRow { criterion: Criterion; raw: number; confidence: number; adjusted: number; points: number; weight: number; factors: { label: string; rating: number | null; rationale: string; factIds: string[] }[] }
export interface ScoreCard { total: number; confidence: number; confidenceLabel: "High" | "Medium" | "Low"; rows: ScoreRow[] }

const clamp = (x: number, lo = 0, hi = 1) => Math.min(hi, Math.max(lo, x));
/** Where a score lands when nothing supports it: below average on purpose. */
const SCEPTICAL = 35;

/** Uncertainty pulls good scores down towards 35. It never lifts a bad one. */
export const adjust = (raw: number, confidence: number) => (raw <= SCEPTICAL ? raw : SCEPTICAL + (raw - SCEPTICAL) * (0.3 + 0.7 * clamp(confidence)));

/** 0–1 from how many facts, how many independent sites, how good they are, and whether we opened the page. */
export function evidenceConfidence(facts: Fact[], sources: Map<string, Source>): number {
  if (!facts.length) return 0;
  const used = facts.map((f) => sources.get(f.sourceKey)).filter((s): s is Source => !!s);
  const domains = new Set(used.map((s) => s.domain)).size;
  return clamp(0.3 * Math.min(1, facts.length / 5) + 0.3 * Math.min(1, domains / 3) + 0.4 * quality(used)) * (domains === 1 ? 0.7 : 1) * (used.every((s) => s.access === "excerpt") ? 0.8 : 1);
}
const quality = (used: Source[]) => (used.length ? used.reduce((t, s) => t + { 1: 1, 2: 0.8, 3: 0.5 }[s.tier] * (s.access === "excerpt" ? 0.75 : 1), 0) / used.length : 0);

const ramp = (x: number, from: number, to: number) => clamp((x - from) / (to - from)) * 100;

/** Profitability is calculated, never rated by the model. */
export function rateProfitability(a: Assumptions, m: FinancialModel, budgetMax: number | null, sourcesOf: (ids: string[]) => Source[] = () => []) {
  const { unit, year } = m.base, pct = (x: number) => `${Math.round(x * 100)}%`;
  const parts = [
    { label: "Contribution margin after ads", share: 0.45, score: ramp(unit.contributionMargin, 0, 0.3), why: `${pct(unit.contributionMargin)} of net price in the base case; 30% or more scores full marks.` },
    { label: "Holds up in the conservative case", share: 0.2, score: ramp(m.conservative.unit.contributionMargin, -0.2, 0.1), why: `${pct(m.conservative.unit.contributionMargin)} contribution margin if things go badly.` },
    { label: "Gross margin", share: 0.15, score: ramp(unit.grossMargin, 0.3, 0.75), why: `${pct(unit.grossMargin)} before fulfilment, returns and ads.` },
    { label: "Capital needed against budget", share: 0.2, score: budgetMax === null ? 80 : clamp(1.5 - year.capital.total / budgetMax) * 100, why: `About ${Math.round(year.capital.total).toLocaleString("en-US")} needed${budgetMax === null ? "" : ` against a budget of up to ${budgetMax.toLocaleString("en-US")}`}.` },
  ];
  let raw = parts.reduce((t, p) => t + p.share * p.score, 0);
  if (unit.contribution <= 0) raw = Math.min(raw, 20); // losing money on each order cannot be offset by a good gross margin
  const weights = { sellingPrice: 0.25, factoryCost: 0.3, cac: 0.25, inboundFreight: 0.1, outboundShipping: 0.1 } as const;
  const confidence = 0.15 + 0.85 * Object.entries(weights).reduce((t, [k, w]) => t + (a[k as keyof typeof weights].basis === "evidence" ? w * Math.max(0.4, quality(sourcesOf(a[k as keyof typeof weights].factIds))) : 0), 0);
  return { raw, confidence, factors: parts.map((p) => ({ label: p.label, rating: Math.round(p.score) / 10, rationale: p.why, factIds: [] as string[] })) };
}

export function buildScore(i: { ratings: Rating[]; assumptions: Assumptions; model: FinancialModel; budgetMax: number | null; facts: Map<string, Fact>; sources: Map<string, Source> }): ScoreCard {
  const rows = CRITERION_KEYS.map((criterion): ScoreRow => {
    const { weight } = CRITERIA[criterion];
    let raw: number, confidence: number, factors: ScoreRow["factors"];
    if (criterion === "profitability") ({ raw, confidence, factors } = rateProfitability(i.assumptions, i.model, i.budgetMax, (ids) => ids.map((id) => i.sources.get(i.facts.get(id)?.sourceKey ?? "")).filter((s): s is Source => !!s)));
    else {
      const rated = i.ratings.filter((r) => r.criterion === criterion).map((r) => ({ ...r, rating: clamp(r.rating, 0, 10), factIds: r.factIds.filter((f) => i.facts.has(f)) }));
      const ids = new Set(rated.flatMap((r) => r.factIds));
      raw = rated.length ? (rated.reduce((t, r) => t + r.rating, 0) / rated.length) * 10 : 0;
      confidence = evidenceConfidence([...ids].map((id) => i.facts.get(id)!), i.sources);
      factors = rated.map((r) => ({ label: r.factor, rating: r.rating, rationale: r.rationale, factIds: r.factIds }));
    }
    const adjusted = adjust(raw, confidence);
    return { criterion, raw, confidence, adjusted, points: (adjusted * weight) / 100, weight, factors };
  });
  const confidence = rows.reduce((t, r) => t + (r.confidence * r.weight) / 100, 0);
  return { total: Math.round(rows.reduce((t, r) => t + r.points, 0)), confidence, confidenceLabel: confidence >= 0.7 ? "High" : confidence >= 0.45 ? "Medium" : "Low", rows };
}
