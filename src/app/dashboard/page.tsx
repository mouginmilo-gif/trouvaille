import Link from "next/link";
import { ComparePicker } from "@/components/actions";
import { Tag, Verdict, type Tone } from "@/components/bits";
import { btn, Page } from "@/components/ui";
import { requireUser } from "@/lib/auth";
import { getDb } from "@/lib/db";
import { day } from "@/lib/format";
import { STAGES, type Stage } from "@/lib/research/stages";
import { listProducts, usageThisMonth, type ProductView } from "@/lib/runs";

export const metadata = { title: "Dashboard" };
const STATUS: Record<string, [string, Tone]> = { queued: ["Waiting", "plain"], running: ["In progress", "accent"], completed: ["Finished", "good"], failed: ["Stopped", "bad"], cancelled: ["Cancelled", "plain"] };
const KIND: Record<string, string> = { discovery: "Product discovery", direct: "Direct research", followup: "Additional research" };
const Products = ({ items }: { items: ProductView[] }) => <ul className="mt-4 divide-y divide-line border-y border-line">{items.map((p) => <li key={p.id}><Link href={`/products/${p.id}`} className="flex items-center gap-4 rounded-md py-3.5 hover:bg-mist sm:px-2"><span className="num w-10 text-[24px] font-semibold text-ink">{p.summary.score}</span><span className="min-w-0 flex-1"><b className="block truncate text-ink">{p.summary.name}</b><span className="text-[14px] text-muted">{p.report.region} · {day(p.createdAt)}</span></span><Verdict value={p.summary.verdict} /></Link></li>)}</ul>;

export default async function Dashboard() {
  const user = await requireUser("/dashboard"), db = await getDb();
  const [runs, products, used] = await Promise.all([db.query("select id, kind, title, status, stage, created_at from research_runs where user_id=$1 order by created_at desc limit 40", [user.id]), listProducts(user), usageThisMonth(user.id)]);
  const saved = products.filter((p) => p.saved);
  return <Page title="Dashboard" lead={`${used} of ${user.entitlements.runsPerMonth} research runs used this month on the ${user.entitlements.label} plan.`} actions={<div className="flex flex-wrap gap-2.5"><Link href="/start?mode=direct" className={btn("quiet")}>Research one product</Link><Link href="/start" className={btn("accent")}>New research</Link></div>}>
    {!runs.length ? <div className="mt-10 rounded-card border border-line bg-mist p-8 sm:p-12"><h2 className="text-[24px]">Your research will appear here</h2><p className="mt-2 max-w-lg">Answer a few questions to find three products, or research an idea you already have. You can also look at the <Link href="/example" className="text-accent underline underline-offset-3">example report</Link> first.</p></div> :
      <div className="mt-10 grid gap-12 lg:grid-cols-[1.7fr_1fr]"><div className="min-w-0 space-y-12">
        <section><h2 className="text-[22px]">Research sessions</h2><ul className="mt-4 divide-y divide-line border-y border-line">{runs.map((r) => <li key={r.id}><Link href={`/research/${r.id}`} className="flex items-center gap-4 rounded-md py-3.5 hover:bg-mist sm:px-2"><span className="min-w-0 flex-1"><b className="block truncate text-ink">{r.title}</b><span className="text-[14px] text-muted">{KIND[r.kind]} · {day(new Date(r.created_at).toISOString())}{r.status === "running" && r.stage ? ` · ${STAGES[r.stage as Stage]}` : ""}</span></span><Tag tone={STATUS[r.status][1]}>{STATUS[r.status][0]}</Tag></Link></li>)}</ul></section>
        <section><h2 className="text-[22px]">Market reports</h2>{products.length ? <Products items={products} /> : <p className="mt-3">Reports appear here when a research run finishes.</p>}</section></div>
        <aside className="min-w-0 space-y-8"><section><h2 className="text-[22px]">Saved products</h2>{saved.length ? <Products items={saved} /> : <p className="mt-3">Save a product from its card or report to keep it here.</p>}</section>{user.entitlements.compare && products.length > 1 && <ComparePicker items={products.map((p) => ({ id: p.id, name: p.summary.name, score: p.summary.score }))} />}</aside></div>}
  </Page>;
}
