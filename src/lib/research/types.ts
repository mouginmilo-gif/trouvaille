import type { Assumptions, FinancialModel } from "./finance";
import type { ScoreCard } from "./scoring";
import type { MarketSizing } from "./market";

export const TOPICS = ["demand", "market", "competition", "pricing", "customers", "suppliers", "marketing", "regulation"] as const;
export type Topic = (typeof TOPICS)[number];

export interface Source {
  key: string;
  url: string;
  title: string;
  domain: string;
  publishedAt: string | null;
  retrievedAt: string;
  /** 1 = official or primary, 2 = established publication or retailer, 3 = blog, forum or unknown. */
  tier: 1 | 2 | 3;
  /** page = we opened it; excerpt = only the search engine's extract was available; api = data provider response. */
  access: "page" | "excerpt" | "api";
  via: string;
  image?: string | null;
}

/** verified = read directly at the source; estimated = the source itself is giving an estimate. */
export type FactStatus = "verified" | "estimated";
export interface Fact {
  key: string;
  sourceKey: string;
  candidate: string;
  topic: Topic;
  statement: string;
  quote: string;
  value: number | null;
  unit: string | null;
  period: string | null;
  geography: string | null;
  status: FactStatus;
  converted?: { value: number; currency: string; rate: number; rateDate: string };
}

/** A sentence of analysis and the facts behind it. */
export interface Claim { text: string; factIds: string[] }

export interface Series { id: string; title: string; unit: string; sourceKey: string; points: { date: string; value: number }[] }

export interface Competitor {
  name: string; website: string | null; country: string | null;
  price: number | null; positioning: string | null; features: string | null; differentiators: string | null; marketing: string | null;
  channels: string | null; reviews: string | null; strengths: string | null; weaknesses: string | null;
  factIds: string[];
}
export interface Supplier {
  name: string; location: string | null; url: string | null; unitPrice: string | null; moq: string | null;
  customisation: string | null; reliability: string | null; factIds: string[];
}

export interface ProductReport {
  name: string;
  tagline: string;
  image: { url: string; sourceKey: string } | null;
  category: string;
  region: string;
  currency: string;
  researchedAt: string;
  overview: {
    description: Claim; problem: Claim; useCases: Claim[]; targetCustomer: Claim; secondarySegments: Claim[];
    positioning: Claim; differentiation: Claim[]; variations: Claim[];
  };
  market: {
    sizing: MarketSizing | null;
    current: Claim; history: Claim[]; forecast: Claim[]; geography: Claim[]; attractiveCountries: Claim[]; maturity: Claim; penetration: Claim;
    growth: "growing" | "stable" | "declining" | "unclear";
  };
  demand: {
    trend: "growing" | "stable" | "declining" | "unclear";
    seasonality: Claim; horizon: Claim; findings: Claim[]; motivations: Claim[]; unmetNeeds: Claim[]; purchaseEvidence: Claim[];
    searchIntent: Claim; relatedKeywords: string[]; series: Series[];
  };
  competitors: {
    list: Competitor[]; intensity: "low" | "medium" | "high"; saturation: Claim; dominant: Claim; barriers: Claim[]; gaps: Claim[];
  };
  customers: {
    primary: Claim; secondary: Claim; ageGroups: Claim; purchasingPower: Claim; habits: Claim; motivations: Claim[]; frustrations: Claim[];
    priceSensitivity: Claim; frequency: Claim; decisionFactors: Claim[]; reviewInsights: Claim[]; howToUse: Claim[];
  };
  pricing: {
    observed: { low: number; average: number; high: number; count: number } | null;
    recommended: number; strategy: "budget" | "mid-market" | "premium" | "luxury"; why: Claim; bundles: Claim[]; upsells: Claim[]; crossSells: Claim[]; sensitivity: Claim;
  };
  suppliers: {
    list: Supplier[]; packaging: Claim; shipping: Claim; duties: Claim; storage: Claim; fulfilment: Claim; qualityControl: Claim; landedCostNote: Claim;
  };
  financials: { assumptions: Assumptions; model: FinancialModel; vatNote: string };
  marketing: {
    channels: { name: string; fit: "high" | "medium" | "low"; reason: Claim }[];
    angles: Claim[]; concepts: { title: string; hook: string; script: string }[]; demonstrations: Claim[];
    objections: { objection: string; response: string }[]; sellingPoints: Claim[]; cacBenchmarks: Claim[]; visual: Claim;
  };
  risks: { list: { category: string; severity: "low" | "medium" | "high"; description: Claim; mitigation: string }[]; certifications: Claim[]; dealBreakers: Claim[] };
  swot: { strengths: Claim[]; weaknesses: Claim[]; opportunities: Claim[]; threats: Claim[] };
  brand: {
    failures: Claim[]; improvements: Claim[]; underserved: Claim[]; extensions: Claim[]; loyalty: Claim[]; longTerm: Claim;
    concept: { name: string; positioning: string; customer: string; differentiation: string; pricing: string };
  };
  conclusion: { verdict: "enter" | "enter_with_conditions" | "avoid"; summary: Claim; mainReason: Claim; answers: { question: string; answer: Claim }[] };
  score: ScoreCard;
  sources: Source[];
  facts: Fact[];
  /** Platforms the engine reached, and those it could not. */
  coverage: { name: string; status: "used" | "no_data" | "unavailable"; note: string }[];
  audit: { sourcesRead: number; factsKept: number; factsRejected: number; claimsRemoved: number; unanswered: string[] };
}

export const QUESTIONS = [
  "Is this market attractive?", "Is the market growing?", "Is demand sufficiently demonstrated?", "Is competition manageable?",
  "Are margins genuinely attractive?", "Is the product operationally simple?", "How much capital is required?", "What are the main risks?",
  "What is the realistic profitability potential?", "Would we recommend entering this market?",
];
