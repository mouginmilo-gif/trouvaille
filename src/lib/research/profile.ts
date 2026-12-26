import { z } from "zod";

import { BUDGETS, CATEGORIES, COMPLEXITY, MARKETS, MODELS, OBJECTIVES, PRICES } from "./options";
export * from "./options";

const keys = <T extends Record<string, string>>(o: T) => z.enum(Object.keys(o) as [keyof T & string, ...(keyof T & string)[]]);

export const ProfileSchema = z.object({
  budget: keys(BUDGETS),
  markets: z.array(keys(MARKETS)).min(1).max(5),
  otherMarket: z.string().trim().max(80).optional(),
  model: keys(MODELS).default("any"),
  categories: z.array(keys(CATEGORIES)).min(1).max(8).default(["any"]),
  price: keys(PRICES).default("any"),
  objective: keys(OBJECTIVES).optional(),
  complexity: keys(COMPLEXITY).default("any"),
}).refine((p) => !p.markets.includes("other") || !!p.otherMarket, { path: ["otherMarket"], message: "Tell us which market" });
export type Profile = z.infer<typeof ProfileSchema>;

export const DiscoveryInput = z.object({ kind: z.literal("discovery"), profile: ProfileSchema });
export const DirectInput = z.object({
  kind: z.literal("direct"),
  query: z.string().trim().min(3, "Describe the product or niche in at least 3 characters").max(200),
  profile: ProfileSchema,
});
export const FollowupInput = z.object({
  kind: z.literal("followup"),
  productId: z.uuid(),
  question: z.string().trim().min(8, "Ask a specific question (at least 8 characters)").max(500),
});
export const RunInput = z.discriminatedUnion("kind", [DiscoveryInput, DirectInput, FollowupInput]);
export type RunInput = z.infer<typeof RunInput>;

export const DEFAULT_PROFILE: Profile = { budget: "2000_5000", markets: ["europe"], model: "any", categories: ["any"], price: "any", complexity: "any" };

export interface Brief {
  budgetMax: number | null;
  priceMin: number | null;
  priceMax: number | null;
  currency: "EUR" | "USD";
  vatRate: number;
  vatNote: string;
  region: string;
  /** ISO country used for data providers that need one. */
  country: string;
  text: string;
}

/** Turns the questionnaire into hard limits plus a plain-language brief for every research prompt. */
export function buildBrief(p: Profile): Brief {
  const budgetMax = { under_500: 500, "500_2000": 2000, "2000_5000": 5000, "5000_10000": 10000, over_10000: null }[p.budget];
  const [priceMin, priceMax] = { under_25: [null, 25], "25_50": [25, 50], "50_100": [50, 100], "100_150": [100, 150], over_150: [150, null], any: [null, null] }[p.price] as [number | null, number | null];
  const usOnly = p.markets.length === 1 && p.markets[0] === "us";
  const main = p.markets[0];
  const [vatRate, vatNote] = usOnly ? [0, "US prices are shown before sales tax, which is added at checkout and passed on."]
    : p.markets.length === 1 && main === "france" ? [0.2, "French standard VAT rate of 20%."]
    : [0.21, "21% VAT is assumed: a typical EU standard rate. Actual rates vary by country (17–27% in the EU)."];
  const markets = p.markets.map((m) => (m === "other" ? p.otherMarket! : MARKETS[m]));
  const lines = [
    `Initial budget: ${BUDGETS[p.budget]}`,
    `Target markets: ${markets.join(", ")}`,
    `Business model: ${MODELS[p.model]}`,
    `Categories: ${p.categories.map((c) => CATEGORIES[c]).join(", ")}`,
    `Preferred selling price: ${PRICES[p.price]}`,
    `Main objective: ${p.objective ? OBJECTIVES[p.objective] : "Not specified"}`,
    `Operational complexity accepted: ${COMPLEXITY[p.complexity]}`,
  ];
  return {
    budgetMax, priceMin, priceMax, vatRate, vatNote, currency: usOnly ? "USD" : "EUR",
    region: markets.join(", "), country: usOnly ? "US" : main === "us" ? "US" : "FR", text: lines.join("\n"),
  };
}
