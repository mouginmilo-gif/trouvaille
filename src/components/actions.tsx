"use client";
import { useRouter } from "next/navigation";
import { useState } from "react";

const quiet = "inline-flex items-center justify-center gap-2 rounded-[10px] border border-line bg-white px-4 py-2 text-[15px] font-semibold text-ink hover:border-[#c3ccda] hover:bg-mist disabled:opacity-50";
export function SaveButton({ id, saved: s0, name, compact }: { id: string; saved: boolean; name: string; compact?: boolean }) {
  const router = useRouter(), [saved, setSaved] = useState(s0), [failed, setFailed] = useState(false);
  async function toggle() {
    const next = !saved; setSaved(next); setFailed(false);
    const ok = await fetch(`/api/products/${id}`, { method: "PATCH", headers: { "content-type": "application/json" }, body: JSON.stringify({ saved: next }) }).then((r) => r.ok, () => false);
    if (ok) router.refresh(); else { setSaved(!next); setFailed(true); }
  }
  return <button onClick={toggle} aria-pressed={saved} aria-label={compact ? `${saved ? "Remove" : "Save"} ${name}` : undefined} className={`${quiet} ${compact ? "px-3" : ""}`}><svg width="16" height="16" viewBox="0 0 16 16" fill={saved ? "currentColor" : "none"} stroke="currentColor" strokeWidth="1.6" strokeLinejoin="round" aria-hidden><path d="M3.5 2h9v12L8 10.8 3.5 14z" /></svg>{compact ? "" : failed ? "Could not save. Retry" : saved ? "Saved" : "Save"}</button>;
}
export function PrintButton() {
  return <button className={quiet} onClick={() => { const d = [...document.querySelectorAll("details")], open = d.map((x) => x.open); d.forEach((x) => (x.open = true)); addEventListener("afterprint", () => d.forEach((x, i) => (x.open = open[i])), { once: true }); print(); }}>Print or save as PDF</button>;
}
export function FollowupForm({ productId, allowed }: { productId: string; allowed: boolean }) {
  const router = useRouter(), [q, setQ] = useState(""), [busy, setBusy] = useState(false), [error, setError] = useState("");
  if (!allowed) return <p className="rounded-[10px] bg-mist p-4">Additional research is part of the Pro plan.</p>;
  return <form onSubmit={async (e) => { e.preventDefault(); setBusy(true); setError(""); try { const r = await fetch("/api/research", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ kind: "followup", productId, question: q }) }), b = await r.json(); if (!r.ok) throw new Error(b.error); router.push(`/research/${b.id}`); } catch (x) { setError((x as Error).message || "Could not reach the server."); setBusy(false); } }}>
    <label className="font-medium text-ink">What else do you need to know?<textarea required minLength={8} maxLength={500} rows={3} value={q} onChange={(e) => setQ(e.target.value)} placeholder="For example: which certificates does a German marketplace ask for?" className="mt-2 w-full rounded-[10px] border border-[#c3ccda] px-3.5 py-2.5 font-normal placeholder:text-muted" /></label>
    {error && <p role="alert" className="mt-2 text-bad">{error}</p>}<button disabled={busy || q.trim().length < 8} className="mt-3 rounded-[10px] bg-ink px-4 py-2 font-semibold text-white hover:bg-[#1b2a4a] disabled:opacity-40">{busy ? "Starting…" : "Research this question"}</button></form>;
}
export function ComparePicker({ items }: { items: { id: string; name: string; score: number }[] }) {
  const router = useRouter(), [ids, setIds] = useState<string[]>([]);
  return <div className="card p-5"><p className="font-semibold text-ink">Compare products</p><p className="mt-1 text-[15px]">Choose two or three.</p><ul className="mt-3 max-h-64 space-y-1 overflow-y-auto">{items.map((p) => <li key={p.id}><label className="flex items-center gap-2.5 rounded-md px-2 py-1.5 hover:bg-mist"><input type="checkbox" className="size-4 accent-accent" checked={ids.includes(p.id)} disabled={!ids.includes(p.id) && ids.length >= 3} onChange={() => setIds(ids.includes(p.id) ? ids.filter((x) => x !== p.id) : [...ids, p.id])} /><span className="min-w-0 flex-1 truncate">{p.name}</span><span className="num text-muted">{p.score}</span></label></li>)}</ul><button disabled={ids.length < 2} onClick={() => router.push(`/compare?ids=${ids.join(",")}`)} className={`${quiet} mt-4 w-full`}>Compare</button></div>;
}
