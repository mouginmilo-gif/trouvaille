import Link from "next/link";
import { Page } from "@/components/ui";
import { Meter, Verdict } from "@/components/bits";
import { requireUser } from "@/lib/auth";
import { GROWTH, LEVEL, money, pct } from "@/lib/format";
import { CRITERIA } from "@/lib/research/scoring";
import { getProduct, type ProductView } from "@/lib/runs";

export const metadata = { title: "Compare products" };
export default async function Compare({ searchParams }: { searchParams: Promise<{ ids?: string }> }) {
  const { ids = "" } = await searchParams, user = await requireUser(`/compare?ids=${ids}`);
  if (!user.entitlements.compare) return <Page title="Compare products" lead="Comparison is part of the Pro plan."><Link className="mt-6 inline-block text-accent underline" href="/dashboard">Back to dashboard</Link></Page>;
  const items = (await Promise.all([...new Set(ids.split(","))].slice(0, 3).map((id) => getProduct(user, id)))).filter((p): p is ProductView => !!p);
  if (items.length < 2) return <Page title="Compare products" lead="Choose two or three products in your dashboard to compare them."><Link className="mt-6 inline-block text-accent underline" href="/dashboard">Open dashboard</Link></Page>;
  const row = (l: string, get: (p: ProductView) => React.ReactNode) => <tr key={l}><th scope="row" className="py-3 pr-4 text-left font-medium">{l}</th>{items.map((p) => <td key={p.id} className="py-3 pr-6 text-ink">{get(p)}</td>)}</tr>;
  const mixed = new Set(items.map((p) => p.report.currency)).size > 1;
  return <Page title="Compare products" lead={mixed ? "These reports use different currencies. Compare percentages, not amounts." : undefined}><div className="mt-8 overflow-x-auto" tabIndex={0} role="region" aria-label="Comparison"><table className="w-full min-w-[760px] table-fixed [&_tr]:border-b [&_tr]:border-line"><thead><tr><td className="w-52" />{items.map((p) => <th key={p.id} scope="col" className="pr-6 pb-5 text-left align-bottom"><Link href={`/products/${p.id}`} className="text-[20px] font-semibold text-ink underline decoration-line underline-offset-4 hover:decoration-ink">{p.report.name}</Link><div className="num mt-2 text-[40px] leading-none font-semibold text-ink">{p.report.score.total}<span className="ml-1.5 text-[15px] font-normal text-muted">out of 100</span></div></th>)}</tr></thead><tbody>
    {row("Verdict", (p) => <Verdict value={p.report.conclusion.verdict} />)}{row("Evidence confidence", (p) => p.report.score.confidenceLabel)}
    {(Object.keys(CRITERIA) as (keyof typeof CRITERIA)[]).map((k, i) => row(CRITERIA[k].label, (p) => { const s = p.report.score.rows[i]; return <div className="max-w-44"><span className="num font-medium">{s.points.toFixed(1)} / {s.weight}</span><Meter value={(s.points / s.weight) * 100} label={`${s.points.toFixed(1)} of ${s.weight} points`} /></div>; }))}
    {row("Recommended price", (p) => money(p.summary.price, p.summary.currency))}{row("Gross margin", (p) => pct(p.summary.grossMargin))}{row("Contribution margin", (p) => <span className={p.summary.contributionMargin < 0 ? "text-bad" : ""}>{pct(p.summary.contributionMargin)}</span>)}{row("Capital needed", (p) => money(p.summary.capital, p.summary.currency, 0))}
    {row("Break-even ROAS", (p) => p.report.financials?.model.base.unit.breakEvenRoas?.toFixed(2) ?? "None")}{row("Operating profit, year 1", (p) => (p.report.financials ? money(p.report.financials.model.base.year.operatingProfit, p.report.currency, 0) : "Not in your plan"))}{row("Market", (p) => GROWTH[p.summary.growth])}{row("Competition", (p) => LEVEL[p.summary.competition])}{row("Main reason", (p) => <span className="text-[15px] text-body">{p.summary.reason}</span>)}
  </tbody></table></div></Page>;
}
