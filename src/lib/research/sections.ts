import { z } from "zod";
import { QUESTIONS } from "./types";

const claim = z.object({ text: z.string(), factIds: z.array(z.string()) });
const claims = z.array(claim);
const nul = z.string().nullable();
const level = z.enum(["low", "medium", "high"]);
const trend = z.enum(["growing", "stable", "declining", "unclear"]);
const step = z.object({ label: z.string(), factor: z.number(), basis: z.enum(["evidence", "assumption"]), factIds: z.array(z.string()), rationale: z.string() });

/** Report sections are written in separate calls: each stays focused, and one failure does not lose the rest. */
export const SECTIONS = {
  overview: {
    schema: z.object({
      tagline: z.string(),
      overview: z.object({ description: claim, problem: claim, useCases: claims, targetCustomer: claim, secondarySegments: claims, positioning: claim, differentiation: claims, variations: claims }),
      brand: z.object({ failures: claims, improvements: claims, underserved: claims, extensions: claims, loyalty: claims, longTerm: claim,
        concept: z.object({ name: z.string(), positioning: z.string(), customer: z.string(), differentiation: z.string(), pricing: z.string() }) }),
    }),
    ask: `Write the product overview and the brand strategy.
tagline: one sentence of at most 18 words saying what it is and why it could sell.
brand.failures: what existing products fail to deliver, taken from reviews where possible. brand.concept: a distinct, credible brand idea with an original name. State no figures in the concept except the calculated selling price.`,
  },
  market: {
    schema: z.object({
      sizing: z.object({
        baseLabel: z.string(), baseValue: z.number(), baseFactIds: z.array(z.string()), year: z.string(),
        toTam: z.array(step), toSam: z.array(step), toSom: z.array(step),
        cagr: z.object({ value: z.number(), factIds: z.array(z.string()) }).nullable(), corroboration: z.string(),
      }).nullable(),
      market: z.object({ current: claim, history: claims, forecast: claims, geography: claims, attractiveCountries: claims, maturity: claim, penetration: claim, growth: trend }),
      demand: z.object({ trend, seasonality: claim, horizon: claim, findings: claims, motivations: claims, unmetNeeds: claims, purchaseEvidence: claims, searchIntent: claim, relatedKeywords: z.array(z.string()) }),
    }),
    ask: `Write the market sizing, market analysis and demand analysis.
sizing: start from one published market value (baseValue, in the report currency, full number such as 688400000, year as published) and narrow it with multipliers between 0 and 1. toTam removes everything that is not this product (use an empty list if the base is already this exact product). toSam keeps the target countries, channel and price band. toSom keeps what one new entrant with this budget could win within three years: be modest. Mark a multiplier "evidence" only if a cited fact supports it. If no published value is usable, set sizing to null. cagr.value is a percentage such as 7.1.
corroboration: do independent sources agree on the size? Say so if they do not.
demand.horizon: short-term trend or long-term opportunity? purchaseEvidence: signals that people pay, not just browse.`,
  },
  competition: {
    schema: z.object({
      competitors: z.object({
        list: z.array(z.object({ name: z.string(), website: nul, country: nul, price: z.number().nullable(), positioning: nul, features: nul, differentiators: nul, marketing: nul, channels: nul, reviews: nul, strengths: nul, weaknesses: nul, factIds: z.array(z.string()) })),
        intensity: level, saturation: claim, dominant: claim, barriers: claims, gaps: claims,
      }),
      pricing: z.object({ strategy: z.enum(["budget", "mid-market", "premium", "luxury"]), why: claim, bundles: claims, upsells: claims, crossSells: claims, sensitivity: claim }),
    }),
    ask: `Write the competitive landscape and the pricing strategy.
List 5-10 real competitors when the facts support them, fewer if they do not. Use null for anything the facts do not say. price: the main product's current price in the report currency, taken from a cited fact (use the converted value if given). Never state competitor sales or revenue unless a fact gives them.
pricing.why: explain the recommended selling price already used in the calculated financials.`,
  },
  customers: {
    schema: z.object({
      customers: z.object({ primary: claim, secondary: claim, ageGroups: claim, purchasingPower: claim, habits: claim, motivations: claims, frustrations: claims, priceSensitivity: claim, frequency: claim, decisionFactors: claims, reviewInsights: claims, howToUse: claims }),
      marketing: z.object({
        channels: z.array(z.object({ name: z.enum(["Meta Ads", "TikTok Ads", "Organic TikTok", "Influencers", "UGC", "SEO", "Google Shopping", "Affiliates"]), fit: level, reason: claim })),
        angles: claims, concepts: z.array(z.object({ title: z.string(), hook: z.string(), script: z.string() })), demonstrations: claims,
        objections: z.array(z.object({ objection: z.string(), response: z.string() })), sellingPoints: claims, cacBenchmarks: claims, visual: claim,
      }),
    }),
    ask: `Write the customer analysis and the acquisition plan.
Base frustrations and reviewInsights on real reviews and discussions in the facts. howToUse: how a new brand turns those insights into a better offer. ageGroups: only if the facts support it.
Rate all eight channels. Give three to five ad concepts, each with a first-three-seconds hook and a short script. Keep figures and unproven health claims out of hooks, scripts and objection responses.
visual: is the product easy to demonstrate on video?`,
  },
  operations: {
    schema: z.object({
      suppliers: z.object({
        list: z.array(z.object({ name: z.string(), location: nul, url: nul, unitPrice: nul, moq: nul, customisation: nul, reliability: nul, factIds: z.array(z.string()) })),
        packaging: claim, shipping: claim, duties: claim, storage: claim, fulfilment: claim, qualityControl: claim, landedCostNote: claim,
      }),
      risks: z.object({ list: z.array(z.object({ category: z.string(), severity: level, description: claim, mitigation: z.string() })), certifications: claims, dealBreakers: claims }),
    }),
    ask: `Write the supply chain analysis and the risk analysis.
Suppliers: real companies from the facts only. A marketplace list price is not the final cost: landedCostNote must explain the gap using the calculated landed cost.
Risks: cover regulation, certification, import, patents and trademarks, liability, quality, supplier dependency, logistics, customer service, returns, advertising limits and saturation where relevant. Keep figures out of mitigation. dealBreakers: anything that could make this commercially unattractive; an empty list only if there is truly nothing.`,
  },
  conclusion: {
    schema: z.object({
      swot: z.object({ strengths: claims, weaknesses: claims, opportunities: claims, threats: claims }),
      conclusion: z.object({ verdict: z.enum(["enter", "enter_with_conditions", "avoid"]), summary: claim, mainReason: claim, answers: z.array(claim) }),
    }),
    ask: `Write the SWOT and the investment conclusion.
answers: exactly ${QUESTIONS.length} answers in this order:\n${QUESTIONS.map((q, i) => `${i + 1}. ${q}`).join("\n")}
Start each answer with a direct yes, no or qualified answer. mainReason: one sentence of at most 25 words for a summary card. The verdict must follow from the calculated financials and the evidence, even when that means "avoid".`,
  },
} as const;
export type SectionName = keyof typeof SECTIONS;
export type SectionData = { [K in SectionName]: z.infer<(typeof SECTIONS)[K]["schema"]> };
