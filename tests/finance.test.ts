import { describe, expect, it } from "vitest";
import { ASSUMPTION_KEYS, buildModel, normaliseAssumptions, projectYear, unitEconomics, type Assumptions, type Inputs } from "@/lib/research/finance";
import { sizeMarket } from "@/lib/research/market";
import { adjust, buildScore, evidenceConfidence, rateProfitability } from "@/lib/research/scoring";
import type { Fact, Source } from "@/lib/research/types";

const inputs: Inputs = { vatRate: 0.2, sellingPrice: 60, factoryCost: 8, inboundFreight: 2, dutyRate: 0.05, qualityControl: 0.5, packaging: 1, storage: 0.5, fulfilment: 3, outboundShipping: 5, paymentRate: 0.015, paymentFixed: 0.25, returnRate: 0.1, returnHandling: 4, resaleableShare: 0.5, cac: 15, monthlyFixedCosts: 100, firstMonthOrders: 10, monthlyGrowth: 0.1, minimumOrder: 200, setupCosts: 500 };
describe("unit economics, checked by hand", () => {
  const u = unitEconomics(inputs);
  it("costs and margins", () => {
    expect(u.netPrice).toBeCloseTo(50); expect(u.vat).toBeCloseTo(10);
    expect(u.duty).toBeCloseTo(0.5); expect(u.landedCost).toBeCloseTo(11); expect(u.cogs).toBeCloseTo(12.5);
    expect(u.grossProfit).toBeCloseTo(37.5); expect(u.grossMargin).toBeCloseTo(0.75);
    expect(u.paymentFees).toBeCloseTo(1.15);
    expect(u.returns).toBeCloseTo(0.1 * (50 + 4 - 6.25)); // 4.775
    expect(u.contributionBeforeAds).toBeCloseTo(23.575); expect(u.contribution).toBeCloseTo(8.575); expect(u.contributionMargin).toBeCloseTo(0.1715);
    expect(u.breakEvenRoas).toBeCloseTo(50 / 23.575); expect(u.roas).toBeCloseTo(50 / 15);
  });
  it("every cent of the customer price is accounted for", () => expect(u.vat + u.cogs + u.fulfilment + u.shipping + u.paymentFees + u.returns + u.cac + u.contribution).toBeCloseTo(60));
  it("at the break-even CAC, contribution is zero", () => expect(unitEconomics({ ...inputs, cac: u.breakEvenCac }).contribution).toBeCloseTo(0));
  it("reports no break-even ROAS when the product loses money before ads", () => expect(unitEconomics({ ...inputs, factoryCost: 60 }).breakEvenRoas).toBeNull());
  it("12-month projection adds up", () => {
    const y = projectYear(inputs);
    expect(y.months.slice(0, 3).map((m) => m.orders)).toEqual([10, 11, 12]);
    expect(y.operatingProfit).toBeCloseTo(y.orders * u.contribution - 1200);
    expect(y.revenue - y.cogs - y.months.reduce((t, m) => t + m.variable, 0) - y.ads).toBeCloseTo(y.contribution);
    expect(y.months[0].operatingProfit).toBeCloseTo(-14.25); expect(y.months[1].operatingProfit).toBeCloseTo(-5.675);
    expect(y.capital.losses).toBeCloseTo(19.925); expect(y.capital.total).toBeCloseTo(200 * 12.5 + 500 + 19.925);
    expect(y.breakEvenMonth).toBe(3);
  });
});
const rows = (over: Partial<Record<string, number[]>> = {}) => ASSUMPTION_KEYS.map((key) => { const [conservative, base, optimistic] = over[key] ?? [inputs[key], inputs[key], inputs[key]]; return { key, conservative, base, optimistic, basis: "evidence" as const, factIds: ["F1"], rationale: "" }; });
const make = (over = {}, known = true) => normaliseAssumptions(rows(over), () => known).assumptions as Assumptions;
describe("assumptions", () => {
  it("orders scenarios so conservative is always the worst", () => { const a = make({ cac: [10, 15, 25], sellingPrice: [70, 60, 50] }); expect([a.cac.conservative, a.cac.optimistic]).toEqual([25, 10]); expect([a.sellingPrice.conservative, a.sellingPrice.optimistic]).toEqual([50, 70]); });
  it("downgrades 'evidence' that cites nothing real", () => expect(make({}, false).cac.basis).toBe("assumption"));
  it("reports missing and out-of-range inputs", () => { const r = normaliseAssumptions(rows({ dutyRate: [5, 5, 5] }).filter((x) => x.key !== "cac"), () => true); expect(r.assumptions).toBeUndefined(); expect(r.problems.join()).toMatch(/dutyRate.*cac|cac.*dutyRate/s); });
});
describe("market sizing", () => {
  const s = (factor: number) => ({ label: "", factor, basis: "assumption" as const, factIds: [], rationale: "" });
  const i = { baseLabel: "", baseValue: 600e6, baseFactIds: ["F1"], year: "2025", toTam: [], toSam: [s(0.2), s(0.5)], toSom: [s(0.01)], cagr: { value: 10, factIds: ["F1"] }, corroboration: "" };
  it("multiplies the chain and compounds growth", () => { const m = sizeMarket(i)!; expect([m.tam, m.sam, m.som]).toEqual([600e6, 60e6, 600e3]); expect(m.forecast[2].value).toBeCloseTo(726e6); });
  it("refuses unsourced bases and impossible multipliers", () => { expect(sizeMarket({ ...i, baseFactIds: [] })).toBeNull(); expect(sizeMarket({ ...i, toSam: [s(3)] })).toBeNull(); });
});
describe("scoring", () => {
  const src = (key: string, domain: string, tier: 1 | 2 | 3, access: Source["access"] = "page") => [key, { key, domain, tier, access } as Source] as const;
  const fact = (key: string, sourceKey: string) => ({ key, sourceKey }) as Fact;
  it("uncertainty lowers good scores and never raises bad ones", () => { expect(adjust(90, 0.2)).toBeLessThan(adjust(90, 0.9)); expect(adjust(90, 1)).toBeCloseTo(90); expect(adjust(20, 0)).toBe(20); });
  it("independent sources beat many facts from one site", () => {
    const m = new Map([src("a", "x.com", 2), src("b", "y.com", 2), src("c", "z.com", 2)]);
    const one = evidenceConfidence([1, 2, 3, 4, 5].map((n) => fact(`F${n}`, "a")), m), many = evidenceConfidence(["a", "b", "c"].map((s, n) => fact(`F${n}`, s)), m);
    expect(many).toBeGreaterThan(one); expect(evidenceConfidence([], m)).toBe(0);
  });
  it("a great gross margin cannot rescue a product that loses money per order", () => { const a = make({ cac: [40, 40, 40] }), m = buildModel(a, 0.2); expect(m.base.unit.grossMargin).toBeCloseTo(0.75); expect(rateProfitability(a, m, 5000).raw).toBeLessThanOrEqual(20); });
  it("unsupported enthusiasm scores poorly", () => {
    const a = make(), model = buildModel(a, 0.2);
    const ratings = ["demand", "competition", "simplicity", "acquisition", "scalability"].map((criterion) => ({ criterion, factor: "", rating: 10, rationale: "", factIds: ["nope"] }));
    const s = buildScore({ ratings, assumptions: a, model, budgetMax: 5000, facts: new Map(), sources: new Map() });
    expect(s.rows.find((r) => r.criterion === "demand")!.adjusted).toBeCloseTo(54.5); expect(s.confidenceLabel).toBe("Low");
    expect(s.total).toBe(Math.round(s.rows.reduce((t, r) => t + r.points, 0)));
  });
});
