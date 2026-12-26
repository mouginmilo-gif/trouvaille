import Link from "next/link";
import { notFound } from "next/navigation";
import { FollowupForm, PrintButton, SaveButton } from "@/components/actions";
import { Cite, EvidenceProvider } from "@/components/cite";
import { Report } from "@/components/report";
import { btn, Footer, Header } from "@/components/ui";
import { requireUser } from "@/lib/auth";
import { day } from "@/lib/format";
import { followups, getProduct } from "@/lib/runs";

export const metadata = { title: "Market report" };
export default async function Product({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params, user = await requireUser(`/products/${id}`), p = await getProduct(user, id);
  if (!p) notFound();
  const extra = await followups(id), can = user.entitlements;
  return <><Header /><main><Report r={p.report} actions={<><SaveButton id={id} saved={p.saved} name={p.report.name} />{can.export && <><PrintButton /><a className={btn("quiet")} href={`/api/products/${id}/export?format=md`}>Download text</a><a className={btn("quiet")} href={`/api/products/${id}/export?format=csv`}>Download financials (CSV)</a></>}<Link className={btn("quiet")} href={`/research/${p.runId}`}>All results</Link></>}
    extra={<section id="additional" className="scroll-mt-20 border-t border-line pt-10 pb-14"><h2 className="mb-6 text-[26px]">Additional research</h2>
      {extra.map((x) => <EvidenceProvider key={x.id} facts={x.answer.facts} sources={x.answer.sources}><article className="mb-10"><h3 className="text-[19px]">{x.question}</h3><p className="text-[14px] text-muted">Researched {day(x.at)}</p><div className="mt-3 space-y-3">{x.answer.claims.length ? x.answer.claims.map((c, i) => <p key={i}>{c.text}<Cite ids={c.factIds} /></p>) : <p>The sources reached did not answer this question.</p>}</div>{x.answer.sources.length > 0 && <ol className="mt-3 list-decimal pl-5 text-[14px]">{x.answer.sources.map((s) => <li key={s.key}><a className="text-accent underline underline-offset-3" href={s.url} target="_blank" rel="noopener noreferrer nofollow">{s.title}</a></li>)}</ol>}</article></EvidenceProvider>)}
      <div className="no-print"><FollowupForm productId={id} allowed={can.followups} /></div></section>} /></main><Footer /></>;
}
