import Link from "next/link";
import type { CardData } from "@/lib/runs";
import { GROWTH, LEVEL, money, pct } from "@/lib/format";
import { ProductImage, Verdict } from "./bits";
import { SaveButton } from "./actions";

export function ProductCard({ p, rank }: { p: CardData; rank?: number }) {
  const rows: [string, string, boolean?][] = [["Recommended price", money(p.price, p.currency)], ["Gross margin", pct(p.grossMargin)], ["Contribution margin", pct(p.contributionMargin), p.contributionMargin < 0], ["Market", GROWTH[p.growth]], ["Competition", LEVEL[p.competition]]];
  return <article className="card flex flex-col"><ProductImage src={p.image} name={p.name} credit={p.imageCredit} />
    <div className="flex flex-1 flex-col p-5"><div className="flex items-start justify-between gap-3"><div>{rank && <span className="text-[14px] text-muted">Opportunity {rank}</span>}<h2 className="text-[21px]">{p.name}</h2></div><div className="shrink-0 text-right"><div className="num text-[34px] leading-none font-semibold text-ink">{p.score}</div><div className="text-[13px] text-muted">out of 100</div></div></div>
      <p className="mt-2">{p.tagline}</p>
      <dl className="mt-4 divide-y divide-line border-y border-line text-[15px]">{rows.map(([l, v, neg]) => <div key={l} className="flex justify-between py-1.5"><dt>{l}</dt><dd className={`num font-semibold ${neg ? "text-bad" : "text-ink"}`}>{v}</dd></div>)}</dl>
      <p className="mt-4 text-[15px]">{p.reason}</p>
      <p className="mt-3 mb-5 flex flex-wrap items-center gap-2 text-[14px] text-muted"><Verdict value={p.verdict} />{p.confidence} evidence confidence</p>
      <div className="mt-auto flex gap-2"><Link href={`/products/${p.id}`} className="flex-1 rounded-[10px] bg-ink px-3 py-2.5 text-center font-semibold text-white hover:bg-[#1b2a4a]">View complete market analysis</Link><SaveButton id={p.id} saved={p.saved} name={p.name} compact /></div></div>
  </article>;
}
