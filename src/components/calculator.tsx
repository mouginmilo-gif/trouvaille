"use client";
import { useMemo, useState } from "react";
import { ASSUMPTIONS, inputsFor, projectYear, unitEconomics, type AssumptionKey, type Assumptions } from "@/lib/research/finance";
import { money, pct } from "@/lib/format";
import { PriceAnatomy } from "./anatomy";

const FIELDS: AssumptionKey[] = ["sellingPrice", "factoryCost", "inboundFreight", "outboundShipping", "returnRate", "cac", "firstMonthOrders", "monthlyFixedCosts"];
/** Lets the user replace our assumptions with their own quotes. Same formulas as the report. */
export function Calculator({ assumptions, vatRate, currency }: { assumptions: Assumptions; vatRate: number; currency: string }) {
  const base = useMemo(() => inputsFor(assumptions, "base", vatRate), [assumptions, vatRate]);
  const shown = (k: AssumptionKey, v: number) => String(Math.round((ASSUMPTIONS[k].kind === "rate" ? v * 100 : v) * 100) / 100);
  const start = () => Object.fromEntries(FIELDS.map((k) => [k, shown(k, base[k])])) as Record<string, string>;
  const [raw, setRaw] = useState(start), bad: Record<string, boolean> = {};
  const inputs = { ...base };
  for (const k of FIELDS) { const s = ASSUMPTIONS[k], v = Number(raw[k].replace(",", ".")) / (s.kind === "rate" ? 100 : 1); if (raw[k].trim() && Number.isFinite(v) && v >= s.min && v <= s.max) inputs[k] = v; else bad[k] = true; }
  const u = unitEconomics(inputs), y = projectYear(inputs, u);
  const out: [string, string, boolean?][] = [["Gross margin", pct(u.grossMargin)], ["Contribution after ads", `${money(u.contribution, currency)} (${pct(u.contributionMargin)})`, u.contribution < 0], ["Highest affordable CAC", money(u.breakEvenCac, currency)], ["Break-even ROAS", u.breakEvenRoas ? u.breakEvenRoas.toFixed(2) : "None"], ["Operating profit, year 1", money(y.operatingProfit, currency, 0), y.operatingProfit < 0], ["Capital needed", money(y.capital.total, currency, 0)]];
  return <div className="no-print card p-5 sm:p-7">
    <div className="flex flex-wrap items-baseline justify-between gap-3"><h3 className="text-[19px]">Try your own numbers</h3><button className="text-[15px] text-accent underline underline-offset-3" onClick={() => setRaw(start())}>Reset to base case</button></div>
    <div className="mt-5 grid grid-cols-2 gap-x-4 gap-y-4 md:grid-cols-4">{FIELDS.map((k) => <label key={k} className="flex flex-col justify-end text-[14px] text-body">{ASSUMPTIONS[k].label}{ASSUMPTIONS[k].kind === "rate" ? " (%)" : ASSUMPTIONS[k].kind === "money" ? ` (${currency})` : ""}<input inputMode="decimal" aria-invalid={!!bad[k]} value={raw[k]} onChange={(e) => setRaw({ ...raw, [k]: e.target.value })} className={`num mt-1 w-full rounded-[9px] border px-3 py-2 text-[16px] text-ink ${bad[k] ? "border-bad" : "border-[#c3ccda]"}`} />{bad[k] && <span className="mt-1 text-bad">Not a valid value; base case used</span>}</label>)}</div>
    <div className="mt-7 grid gap-8 lg:grid-cols-[1.25fr_1fr]"><PriceAnatomy unit={u} currency={currency} compact /><dl aria-live="polite" className="divide-y divide-line self-start border-y border-line">{out.map(([l, v, neg]) => <div key={l} className="flex justify-between gap-3 py-2 text-[15px]"><dt>{l}</dt><dd className={`num font-semibold ${neg ? "text-bad" : "text-ink"}`}>{v}</dd></div>)}</dl></div>
  </div>;
}
