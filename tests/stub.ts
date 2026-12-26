/** Stand-ins for the model and the web. Used by tests only; the app never imports this file. */
import { z } from "zod";
import type { Llm, LlmRequest } from "@/lib/research/llm";
import type { EngineDeps } from "@/lib/research/engine";
import { ASSUMPTION_KEYS } from "@/lib/research/finance";
import { TOPICS } from "@/lib/research/types";

const base: Record<string, [number, number, number]> = {
  sellingPrice: [55, 59, 65], factoryCost: [9, 7.5, 6.5], inboundFreight: [3, 2.2, 1.6], dutyRate: [0.06, 0.04, 0.04], qualityControl: [0.6, 0.4, 0.3], packaging: [1.8, 1.4, 1.1], storage: [0.6, 0.4, 0.3],
  fulfilment: [3.2, 2.7, 2.4], outboundShipping: [6.5, 5.4, 4.8], paymentRate: [0.02, 0.015, 0.015], paymentFixed: [0.25, 0.25, 0.25], returnRate: [0.12, 0.07, 0.05], returnHandling: [6, 5, 4], resaleableShare: [0.4, 0.6, 0.7],
  cac: [24, 16, 12], monthlyFixedCosts: [250, 180, 150], firstMonthOrders: [15, 30, 45], monthlyGrowth: [0.05, 0.12, 0.18], minimumOrder: [300, 200, 200], setupCosts: [900, 700, 500],
};
const NAMES = ["Alpha mat", "Beta roller", "Gamma pillow", "Delta lamp", "Epsilon band", "Zeta bottle", "Eta tray"];

function fill(s: any, facts: string[], key = ""): any {
  if (s.anyOf) return fill(s.anyOf.find((x: any) => x.type !== "null") ?? s.anyOf[0], facts, key);
  if (s.enum) return s.enum[Math.min(1, s.enum.length - 1)];
  if (s.type === "object") {
    const o = Object.fromEntries(Object.entries(s.properties).map(([k, v]) => [k, fill(v, facts, k)]));
    if ("text" in o && "factIds" in o) return { text: `Finding about ${key}, supported by the cited source.`, factIds: facts.slice(0, 2) };
    return o;
  }
  if (s.type === "array") return key.toLowerCase().includes("factids") ? facts.slice(0, 2) : [fill(s.items, facts, key), fill(s.items, facts, key)];
  if (s.type === "number") return 0.5;
  if (s.type === "boolean") return false;
  return key === "url" || key === "website" ? "https://shop0.example/" : `Sample ${key}`;
}

export class StubLlm implements Llm {
  calls: string[] = [];
  failOnce = new Set<string>();
  constructor(private losing: string[] = []) {}
  async generate<T>(req: LlmRequest<T>): Promise<T> {
    this.calls.push(req.name);
    for (const f of this.failOnce) if (req.name.startsWith(f)) { this.failOnce.delete(f); throw new Error("simulated outage"); }
    return req.schema.parse(this.answer(req));
  }
  private answer(req: LlmRequest<any>): any {
    const p = req.prompt, facts = [...p.matchAll(/^\[(F\d+)\]/gm)].map((m) => m[1]);
    if (req.name === "product universe") return { products: NAMES.map((name, i) => ({ name, category: "Home", description: `${name} for daily use`, keywords: [name], reason: "Backed by signals.", score: 90 - i, eliminate: false })) };
    if (req.name.startsWith("research plan")) return { queries: TOPICS.flatMap((topic) => [{ topic, query: `${p.slice(9, 20)} ${topic} one` }, { topic, query: `${p.slice(9, 20)} ${topic} two` }]) };
    if (req.name.startsWith("extract")) {
      const out = [...p.matchAll(/<source id="(S\d+)"[^>]*>\n([\s\S]*?)\n<\/source>/g)].flatMap(([, id, text]) => text.split("\n").filter((l) => /\d/.test(l)).slice(0, 2).map((l) => {
        const price = l.match(/€(\d+)/); return { sourceId: id, statement: l, quote: l, value: price ? Number(price[1]) : null, unit: price ? "EUR" : null, period: null, geography: null, isEstimate: /million/.test(l) }; }));
      return { facts: [...out, { ...(out[0] ?? { sourceId: "S1" }), statement: "Invented: 999,999 sold.", quote: "We sold 999,999 units last week", value: 999999, unit: null, period: null, geography: null, isEstimate: false }], unanswered: ["Return rates"], followUps: [] };
    }
    if (req.name.startsWith("cost assumptions")) {
      const losing = this.losing.some((l) => req.name.includes(l));
      return { rows: ASSUMPTION_KEYS.map((key) => { const [c, b, o] = base[key]; const m = losing && key === "cac" ? 5 : 1; return { key, conservative: c * m, base: b * m, optimistic: o * m, basis: key === "sellingPrice" ? "evidence" : "assumption", factIds: key === "sellingPrice" ? facts.slice(0, 1) : [], rationale: "Planning value." }; }) };
    }
    if (req.name.startsWith("ratings")) return { ratings: ["demand", "competition", "simplicity", "acquisition", "scalability"].flatMap((criterion) => [7, 6, 8].map((rating, i) => ({ criterion, factor: `Factor ${i + 1}`, rating, rationale: "Supported by the cited sources.", factIds: facts.slice(i, i + 3) }))), dealBreaker: null };
    const out = fill(z.toJSONSchema(req.schema), facts);
    if (req.name.startsWith("overview")) out.overview.useCases.push({ text: "It has 48,000 happy users.", factIds: facts.slice(0, 1) });
    if (req.name.startsWith("market")) out.sizing = null;
    if (req.name.startsWith("competition")) out.competitors.list = [0, 1, 2, 3, 4].map((i) => { const ids = facts.slice(i, i + 1), price = p.match(new RegExp(`^\\[${ids[0]}\\].*€(\\d+)`, "m")); return { ...out.competitors.list[0], name: `Brand ${i}`, price: price ? Number(price[1]) : null, factIds: ids }; });
    if (req.name.startsWith("conclusion")) out.conclusion = { ...out.conclusion, verdict: "enter", answers: Array.from({ length: 10 }, () => out.conclusion.summary) };
    return out;
  }
}

export const stubDeps = (llm: Llm): EngineDeps => ({
  llm, fx: { date: "2026-01-02", rates: { EUR: 1, USD: 1.1 } },
  search: { name: "Stub search", search: async (q) => [0, 1, 2, 3].map((i) => ({ url: `https://shop${i}.example/${encodeURIComponent(q)}`, title: `Result ${i} for ${q}`, excerpt: `Excerpt ${i}: rated 4.${i} by ${100 + i} buyers for ${q}`, publishedAt: "2025-11-0" + (i + 1) })) },
  readPage: async (url) => (url.includes("shop3") ? null : { title: `Page ${url}`, text: `Product page at ${url}\nThe set costs €${40 + url.length % 30} including delivery.\nRated 4.5 from 1,204 reviews.\n${"More text. ".repeat(30)}`, publishedAt: "2025-10-01", image: null }),
  data: { fetch: async () => [{ name: "Google Trends", status: "unavailable", note: "SERPAPI_KEY is not set", docs: [] }] },
});
