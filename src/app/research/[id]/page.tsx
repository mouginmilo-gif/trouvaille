import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { ProductCard } from "@/components/product-card";
import { btn, Page } from "@/components/ui";
import { requireUser } from "@/lib/auth";
import { listProducts, runStatus, universe } from "@/lib/runs";
import { Progress } from "./progress";

export const metadata = { title: "Research" };
export default async function Research({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params, user = await requireUser(`/research/${id}`), run = await runStatus(user.id, id);
  if (!run) notFound();
  if (run.status !== "completed") return <Page title={run.title} lead={run.kind === "discovery" ? "Three products, selected for your profile." : run.kind === "followup" ? "Additional research" : "Direct market research"}><Progress initial={run} /></Page>;
  if (run.parentProductId) redirect(`/products/${run.parentProductId}#additional`);
  const products = (await listProducts(user, { runId: id })).sort((a, b) => a.rank - b.rank);
  if (products.length === 1) redirect(`/products/${products[0].id}`);
  const all = await universe(id), rejected = all?.considered.filter((c) => !products.some((p) => p.summary.name === c.name)) ?? [];
  return <Page title="Your three best opportunities" lead={`Selected from ${all?.considered.length ?? "many"} products, using ${run.facts} checked facts from ${run.sources} sources.`} actions={user.entitlements.compare && <Link className={btn("quiet")} href={`/compare?ids=${products.map((p) => p.id).join(",")}`}>Compare the three</Link>}>
    <div className="mt-9 grid gap-6 md:grid-cols-2 lg:grid-cols-3">{products.map((p) => <ProductCard key={p.id} p={p.summary} rank={p.rank} />)}</div>
    {rejected.length > 0 && <details className="mt-14 border-y border-line py-5"><summary className="text-[18px] font-semibold text-ink">Considered and not selected ({rejected.length})</summary><ul className="mt-4 divide-y divide-line">{rejected.map((c) => <li key={c.name} className="grid gap-x-6 py-3 sm:grid-cols-[15rem_1fr]"><b className="text-ink">{c.name}</b><span>{c.kept ? "Researched in full, but scored lower than the final three. " : ""}{c.reason}</span></li>)}</ul></details>}
  </Page>;
}
