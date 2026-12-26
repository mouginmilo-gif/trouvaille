/** Unit economics and 12-month projection. Pure functions: the same code runs in the engine, the report and the live calculator. */

/** `worse` is the direction that hurts the business; used to keep scenarios in a consistent order. */
export const ASSUMPTIONS = {
  sellingPrice: { label: "Selling price incl. VAT", kind: "money", worse: "lower", min: 1, max: 100_000 },
  factoryCost: { label: "Factory price per unit", kind: "money", worse: "higher", min: 0.01, max: 100_000 },
  inboundFreight: { label: "Inbound freight per unit", kind: "money", worse: "higher", min: 0, max: 10_000 },
  dutyRate: { label: "Import duty rate", kind: "rate", worse: "higher", min: 0, max: 1 },
  qualityControl: { label: "Quality control per unit", kind: "money", worse: "higher", min: 0, max: 1_000 },
  packaging: { label: "Packaging per unit", kind: "money", worse: "higher", min: 0, max: 1_000 },
  storage: { label: "Storage per unit", kind: "money", worse: "higher", min: 0, max: 1_000 },
  fulfilment: { label: "Pick and pack per order", kind: "money", worse: "higher", min: 0, max: 1_000 },
  outboundShipping: { label: "Shipping to customer", kind: "money", worse: "higher", min: 0, max: 1_000 },
  paymentRate: { label: "Payment fee, % of amount charged", kind: "rate", worse: "higher", min: 0, max: 0.2 },
  paymentFixed: { label: "Payment fee, fixed", kind: "money", worse: "higher", min: 0, max: 5 },
  returnRate: { label: "Return rate", kind: "rate", worse: "higher", min: 0, max: 0.8 },
  returnHandling: { label: "Handling cost per return", kind: "money", worse: "higher", min: 0, max: 1_000 },
  resaleableShare: { label: "Returned units that can be resold", kind: "rate", worse: "lower", min: 0, max: 1 },
  cac: { label: "Customer acquisition cost", kind: "money", worse: "higher", min: 0, max: 10_000 },
  monthlyFixedCosts: { label: "Fixed costs per month", kind: "money", worse: "higher", min: 0, max: 1_000_000 },
  firstMonthOrders: { label: "Orders in month 1", kind: "count", worse: "lower", min: 0, max: 1_000_000 },
  monthlyGrowth: { label: "Monthly order growth", kind: "rate", worse: "lower", min: -0.5, max: 0.6 },
  minimumOrder: { label: "Minimum order quantity", kind: "count", worse: "higher", min: 0, max: 1_000_000 },
  setupCosts: { label: "One-off setup costs", kind: "money", worse: "higher", min: 0, max: 1_000_000 },
} as const;
export type AssumptionKey = keyof typeof ASSUMPTIONS;
export const ASSUMPTION_KEYS = Object.keys(ASSUMPTIONS) as AssumptionKey[];
export const SCENARIOS = ["conservative", "base", "optimistic"] as const;
export type Scenario = (typeof SCENARIOS)[number];

export interface Assumption { conservative: number; base: number; optimistic: number; basis: "evidence" | "assumption"; factIds: string[]; rationale: string }
export type Assumptions = Record<AssumptionKey, Assumption>;
export type Inputs = Record<AssumptionKey, number> & { vatRate: number };

export interface UnitEconomics {
  priceInclVat: number; vat: number; netPrice: number;
  factoryCost: number; freight: number; duty: number; qualityControl: number; landedCost: number;
  packaging: number; storage: number; cogs: number;
  grossProfit: number; grossMargin: number;
  fulfilment: number; shipping: number; paymentFees: number; returns: number;
  contributionBeforeAds: number; contributionBeforeAdsMargin: number;
  cac: number; contribution: number; contributionMargin: number;
  /** null when no level of ad efficiency can break even. */
  breakEvenRoas: number | null; breakEvenCac: number; roas: number | null;
}
export interface Month { month: number; orders: number; revenue: number; cogs: number; variable: number; ads: number; contribution: number; fixed: number; operatingProfit: number }
export interface Year { months: Month[]; orders: number; revenue: number; cogs: number; ads: number; contribution: number; fixed: number; operatingProfit: number; operatingMargin: number; capital: { inventory: number; setup: number; losses: number; total: number }; breakEvenMonth: number | null }
export type FinancialModel = Record<Scenario, { unit: UnitEconomics; year: Year }>;

export function unitEconomics(i: Inputs): UnitEconomics {
  const netPrice = i.sellingPrice / (1 + i.vatRate);
  const duty = i.dutyRate * (i.factoryCost + i.inboundFreight); // EU customs value includes freight
  const landedCost = i.factoryCost + i.inboundFreight + duty + i.qualityControl;
  const cogs = landedCost + i.packaging + i.storage;
  const grossProfit = netPrice - cogs;
  const paymentFees = i.paymentRate * i.sellingPrice + i.paymentFixed; // charged on the VAT-inclusive amount
  // A return refunds the sale and costs handling; resaleable units give their stock cost back.
  const returns = i.returnRate * (netPrice + i.returnHandling - i.resaleableShare * cogs);
  const contributionBeforeAds = grossProfit - i.fulfilment - i.outboundShipping - paymentFees - returns;
  const contribution = contributionBeforeAds - i.cac;
  return {
    priceInclVat: i.sellingPrice, vat: i.sellingPrice - netPrice, netPrice,
    factoryCost: i.factoryCost, freight: i.inboundFreight, duty, qualityControl: i.qualityControl, landedCost,
    packaging: i.packaging, storage: i.storage, cogs, grossProfit, grossMargin: grossProfit / netPrice,
    fulfilment: i.fulfilment, shipping: i.outboundShipping, paymentFees, returns,
    contributionBeforeAds, contributionBeforeAdsMargin: contributionBeforeAds / netPrice,
    cac: i.cac, contribution, contributionMargin: contribution / netPrice,
    breakEvenRoas: contributionBeforeAds > 0 ? netPrice / contributionBeforeAds : null,
    breakEvenCac: Math.max(0, contributionBeforeAds), roas: i.cac > 0 ? netPrice / i.cac : null,
  };
}

export function projectYear(i: Inputs, u = unitEconomics(i)): Year {
  const months: Month[] = Array.from({ length: 12 }, (_, m) => {
    const orders = Math.round(i.firstMonthOrders * (1 + i.monthlyGrowth) ** m);
    const contribution = orders * u.contribution;
    return {
      month: m + 1, orders, revenue: orders * u.netPrice, cogs: orders * u.cogs,
      variable: orders * (u.fulfilment + u.shipping + u.paymentFees + u.returns), ads: orders * u.cac,
      contribution, fixed: i.monthlyFixedCosts, operatingProfit: contribution - i.monthlyFixedCosts,
    };
  });
  const sum = (k: keyof Month) => months.reduce((t, m) => t + m[k], 0);
  let running = 0, trough = 0, breakEvenMonth: number | null = null;
  for (const m of months) {
    running += m.operatingProfit;
    trough = Math.min(trough, running);
    if (breakEvenMonth === null && m.operatingProfit > 0) breakEvenMonth = m.month;
  }
  // First stock order covers the supplier minimum or two months of sales, whichever is larger.
  const inventory = Math.max(i.minimumOrder, months[0].orders + months[1].orders) * u.cogs;
  const revenue = sum("revenue"), operatingProfit = sum("operatingProfit");
  return {
    months, orders: sum("orders"), revenue, cogs: sum("cogs"), ads: sum("ads"), contribution: sum("contribution"), fixed: sum("fixed"),
    operatingProfit, operatingMargin: revenue ? operatingProfit / revenue : 0,
    capital: { inventory, setup: i.setupCosts, losses: -trough, total: inventory + i.setupCosts - trough }, breakEvenMonth,
  };
}

export const inputsFor = (a: Assumptions, s: Scenario, vatRate: number): Inputs =>
  ({ ...Object.fromEntries(ASSUMPTION_KEYS.map((k) => [k, a[k][s]])), vatRate }) as Inputs;

export function buildModel(a: Assumptions, vatRate: number): FinancialModel {
  return Object.fromEntries(SCENARIOS.map((s) => {
    const inputs = inputsFor(a, s, vatRate), unit = unitEconomics(inputs);
    return [s, { unit, year: projectYear(inputs, unit) }];
  })) as FinancialModel;
}

/** Validates model-proposed assumptions. Returns problems as text so the model can be asked to fix them. */
export function normaliseAssumptions(rows: ({ key: string } & Assumption)[], knownFact: (id: string) => boolean): { assumptions?: Assumptions; problems: string[] } {
  const problems: string[] = [], out: Partial<Assumptions> = {};
  for (const key of ASSUMPTION_KEYS) {
    const spec = ASSUMPTIONS[key], row = rows.find((r) => r.key === key);
    if (!row) { problems.push(`${key} is missing`); continue; }
    const values = [row.conservative, row.base, row.optimistic];
    const bad = values.find((v) => !Number.isFinite(v) || v < spec.min || v > spec.max);
    if (bad !== undefined) { problems.push(`${key}: ${bad} is outside ${spec.min}–${spec.max}${spec.kind === "rate" ? " (rates are fractions, 0.05 = 5%)" : ""}`); continue; }
    const [lo, mid, hi] = [...values].sort((x, y) => x - y);
    const factIds = row.factIds.filter(knownFact);
    out[key] = {
      base: mid, conservative: spec.worse === "higher" ? hi : lo, optimistic: spec.worse === "higher" ? lo : hi,
      factIds, basis: row.basis === "evidence" && factIds.length ? "evidence" : "assumption", rationale: row.rationale,
    };
  }
  return problems.length ? { problems } : { assumptions: out as Assumptions, problems };
}

/** Every figure the model may repeat in prose, because this file calculated it. */
export function derivedNumbers(a: Assumptions, m: FinancialModel): number[] {
  const out: number[] = [];
  for (const k of ASSUMPTION_KEYS) for (const s of SCENARIOS) out.push(a[k][s], a[k][s] * 100);
  for (const s of SCENARIOS) {
    const { months: _, capital, ...year } = m[s].year;
    for (const v of [...Object.values(m[s].unit), ...Object.values(year), ...Object.values(capital)]) if (typeof v === "number") out.push(Math.abs(v), Math.abs(v * 100));
  }
  return out;
}
