"use client";
import { useState } from "react";
import { Area, AreaChart, Bar, BarChart, CartesianGrid, Cell, ReferenceLine, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { compact, count, money } from "@/lib/format";
import type { FinancialModel, Scenario } from "@/lib/research/finance";
import type { Competitor, Series } from "@/lib/research/types";

const BLUE = "#257de0", ORANGE = "#f47230", GRID = "#e6ebf3", TICK = { fill: "#5f6b82", fontSize: 13 };
const Tip = ({ active, payload, label, format }: any) => (active && payload?.length ? <div className="rounded-[10px] border border-line bg-white px-3 py-2 text-[14px] shadow-md"><div className="text-muted">{label}</div>{payload.map((p: any) => <div key={p.name} className="num flex items-center gap-2 text-ink"><span className="size-2 rounded-full" style={{ background: p.color ?? p.fill }} />{p.name}: <b>{format(p.value)}</b></div>)}</div> : null);

export function TrendChart({ s }: { s: Series }) {
  const data = s.points.map((p) => ({ ...p, label: new Date(p.date).toLocaleDateString("en-GB", { month: "short", year: "numeric", timeZone: "UTC" }) }));
  return <figure><figcaption className="mb-3"><b className="text-ink">{s.title}</b><span className="block text-[14px] text-muted">{s.unit}</span></figcaption><div className="h-60"><ResponsiveContainer><AreaChart data={data} margin={{ left: 0, right: 8, top: 6 }}><CartesianGrid vertical={false} stroke={GRID} /><XAxis dataKey="label" tick={TICK} tickLine={false} axisLine={{ stroke: GRID }} minTickGap={60} /><YAxis tick={TICK} tickLine={false} axisLine={false} width={48} tickFormatter={(v) => compact(v)} /><Tooltip content={<Tip format={count} />} /><Area type="monotone" dataKey="value" name="Interest" stroke={BLUE} strokeWidth={2} fill={BLUE} fillOpacity={0.1} isAnimationActive={false} /></AreaChart></ResponsiveContainer></div></figure>;
}

/** Observed competitor prices on one scale, with the recommended price marked. */
export function PriceLadder({ list, recommended, currency }: { list: Competitor[]; recommended: number; currency: string }) {
  const rows = list.filter((c) => c.price !== null).sort((a, b) => a.price! - b.price!), max = Math.max(recommended, ...rows.map((r) => r.price!));
  if (!rows.length) return null;
  return <figure><figcaption className="mb-4"><b className="text-ink">Observed selling prices</b><span className="block text-[14px] text-muted">Dashed line: recommended price, {money(recommended, currency)}</span></figcaption>
    <ul className="space-y-2.5">{rows.map((r) => <li key={r.name} className="grid grid-cols-[minmax(6rem,11rem)_1fr_4.8rem] items-center gap-3 text-[15px]"><span className="truncate" title={r.name}>{r.name}</span><span className="relative h-4" aria-hidden><span className="absolute inset-y-0 left-0 rounded-r-[4px]" style={{ width: `${(r.price! / max) * 100}%`, background: BLUE }} /><span className="absolute inset-y-[-6px] border-l-[1.5px] border-dashed border-ink" style={{ left: `${(recommended / max) * 100}%` }} /></span><span className="num text-right font-medium text-ink">{money(r.price!, currency)}</span></li>)}</ul></figure>;
}

export function YearChart({ model, currency }: { model: FinancialModel; currency: string }) {
  const [s, setS] = useState<Scenario>("base"), y = model[s].year, data = y.months.map((m) => ({ label: `Month ${m.month}`, short: String(m.month), Revenue: m.revenue, profit: m.operatingProfit }));
  const f = (v: number) => money(v, currency, 0), common = { margin: { left: 0, right: 8, top: 6 } };
  return <div>
    <div role="radiogroup" aria-label="Scenario" className="no-print mb-5 inline-flex rounded-[10px] border border-line p-1">{(["conservative", "base", "optimistic"] as const).map((k) => <button key={k} role="radio" aria-checked={s === k} onClick={() => setS(k)} className={`rounded-[7px] px-3 py-1.5 text-[14px] font-medium capitalize ${s === k ? "bg-ink text-white" : "hover:bg-mist"}`}>{k}</button>)}</div>
    <div className="grid gap-8 md:grid-cols-2">{([["Revenue per month", "Revenue"], ["Operating profit per month", "profit"]] as const).map(([title, key]) => <figure key={key}><figcaption className="mb-3 font-semibold text-ink">{title}</figcaption><div className="h-52"><ResponsiveContainer><BarChart data={data} {...common}><CartesianGrid vertical={false} stroke={GRID} /><XAxis dataKey="short" tick={TICK} tickLine={false} axisLine={{ stroke: GRID }} /><YAxis tick={TICK} tickLine={false} axisLine={false} width={56} domain={[data.some((d) => d[key] < 0) ? "auto" : 0, data.some((d) => d[key] > 0) ? "auto" : 0]} tickFormatter={(v) => compact(v, currency)} /><ReferenceLine y={0} stroke="#aab4c5" /><Tooltip cursor={{ fill: "#0b173008" }} labelFormatter={(l) => `Month ${l}`} content={(p) => <Tip {...p} label={`Month ${p.label}`} format={f} />} /><Bar dataKey={key} name={title.replace(" per month", "")} maxBarSize={22} radius={[4, 4, 0, 0]} fill={BLUE} isAnimationActive={false}>{key === "profit" && data.map((d) => <Cell key={d.short} fill={d.profit < 0 ? ORANGE : BLUE} />)}</Bar></BarChart></ResponsiveContainer></div>{key === "profit" && data.some((d) => d.profit < 0) && <p className="mt-1 text-[14px] text-muted">Orange bars are losses.</p>}</figure>)}</div>
    <details className="print-open mt-5"><summary className="text-[15px] font-medium text-accent">Monthly table</summary><div className="mt-3 overflow-x-auto"><table className="w-full min-w-[640px] text-right text-[14px]"><thead className="text-muted"><tr>{["Month", "Orders", "Revenue", "Cost of goods", "Advertising", "Contribution", "Fixed costs", "Operating profit"].map((h, i) => <th key={h} className={`py-2 font-medium ${i ? "" : "text-left"}`}>{h}</th>)}</tr></thead><tbody>{y.months.map((m) => <tr key={m.month} className="border-t border-line"><td className="py-1.5 text-left">{m.month}</td><td>{count(m.orders)}</td>{[m.revenue, m.cogs, m.ads, m.contribution, m.fixed, m.operatingProfit].map((v, i) => <td key={i}>{f(v)}</td>)}</tr>)}<tr className="border-t-2 border-ink font-semibold text-ink"><td className="py-2 text-left">Year</td><td>{count(y.orders)}</td>{[y.revenue, y.cogs, y.ads, y.contribution, y.fixed, y.operatingProfit].map((v, i) => <td key={i}>{f(v)}</td>)}</tr></tbody></table></div></details>
  </div>;
}
