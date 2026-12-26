"use client";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { STAGE_KEYS, STAGES } from "@/lib/research/stages";
import type { RunStatus } from "@/lib/runs";

const elapsed = (from: string, now: number) => { const s = Math.max(0, Math.round((now - +new Date(from)) / 1000)); return s < 60 ? `${s} s` : `${Math.floor(s / 60)} min ${s % 60} s`; };
/** Mirrors what the worker has written to the database. Nothing here is simulated. */
export function Progress({ initial }: { initial: RunStatus }) {
  const router = useRouter(), [run, setRun] = useState(initial), [offline, setOffline] = useState(false), [now, setNow] = useState<number | null>(null), [busy, setBusy] = useState(false);
  const live = run.status === "queued" || run.status === "running";
  useEffect(() => {
    if (!live) return;
    let stop = false, t: ReturnType<typeof setTimeout>;
    const poll = async () => { try { const r = await fetch(`/api/research/${run.id}`); if (!r.ok) throw 0; const next = (await r.json()) as RunStatus; if (stop) return; setRun(next); setOffline(false); if (next.status === "completed") { if (next.parentProductId) router.push(`/products/${next.parentProductId}#additional`); else router.refresh(); return; } } catch { if (!stop) setOffline(true); } if (!stop) t = setTimeout(poll, 2000); };
    t = setTimeout(poll, 1000); setNow(Date.now()); const tick = setInterval(() => setNow(Date.now()), 1000);
    return () => { stop = true; clearTimeout(t); clearInterval(tick); };
  }, [live, run.id, router]);
  const stages = run.kind === "followup" ? (["demand", "reports"] as const) : STAGE_KEYS, label = (s: (typeof STAGE_KEYS)[number]) => (run.kind === "followup" ? { demand: "Researching your question", reports: "Writing the answer" }[s as "demand" | "reports"] : STAGES[s]);
  const done = new Set(run.events.filter((e) => e.type === "done").map((e) => e.stage)), latest = new Map(run.events.filter((e) => e.type === "info").map((e) => [e.stage, e.message]));
  const cancel = async () => { setBusy(true); const r = await fetch(`/api/research/${run.id}`, { method: "DELETE" }).catch(() => null); if (r?.ok) setRun({ ...run, status: "cancelled" }); setBusy(false); };

  return <div className="mt-10 grid gap-12 lg:grid-cols-[1.3fr_1fr]">
    <ol aria-label="Research steps">{stages.map((s, i) => { const state = done.has(s) ? "done" : run.stage === s && live ? "now" : "todo"; return <li key={s} aria-current={state === "now" ? "step" : undefined} className="relative flex gap-4 pb-7 last:pb-0">{i < stages.length - 1 && <span aria-hidden className={`absolute top-7 bottom-0 left-[11px] w-px ${state === "done" ? "bg-accent" : "bg-line"}`} />}
      <span aria-hidden className={`z-10 mt-0.5 grid size-6 shrink-0 place-items-center rounded-full border-2 ${state === "done" ? "border-accent bg-accent text-white" : state === "now" ? "border-accent bg-white" : "border-line bg-white"}`}>{state === "done" ? <svg width="12" height="12" viewBox="0 0 12 12" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round"><path d="M2.5 6.5 5 9l4.5-6" /></svg> : state === "now" ? <span className="breathe size-2 rounded-full bg-accent" /> : null}</span>
      <div className="min-w-0"><p className={`font-semibold ${state === "todo" ? "text-muted" : "text-ink"}`}>{label(s)}<span className="sr-only">{state === "done" ? ", finished" : state === "now" ? ", in progress" : ", not started"}</span></p>{latest.get(s) && <p className="mt-0.5 text-[15px]">{latest.get(s)}</p>}</div></li>; })}</ol>
    <aside className="self-start lg:sticky lg:top-24"><div className="card p-6">
      {run.status === "failed" ? <><p className="font-semibold text-bad">The research stopped</p><p className="mt-1.5">{run.error}</p><a href="/start" className="mt-4 inline-block font-semibold text-accent underline underline-offset-3">Start a new research</a></> : run.status === "cancelled" ? <><p className="font-semibold text-ink">You cancelled this research</p><a href="/start" className="mt-3 inline-block font-semibold text-accent underline underline-offset-3">Start a new research</a></> : <>
        <p aria-live="polite" className="font-semibold text-ink">{run.status === "queued" ? (run.startedAt ? "Paused, resuming shortly" : "Waiting for a free worker") : "Research in progress"}</p><p className="mt-1.5 text-[15px]">You can leave this page. The research continues, and the result will be in your dashboard.</p>
        <dl className="mt-5 grid grid-cols-3 gap-3 border-t border-line pt-5">{[["Sources read", run.sources], ["Facts checked", run.facts], ["Elapsed", run.startedAt && now ? elapsed(run.startedAt, now) : "–"]].map(([l, v]) => <div key={l}><dd className="num text-[20px] font-semibold text-ink">{v}</dd><dt className="text-[14px] text-muted">{l}</dt></div>)}</dl>
        {offline && <p role="status" className="mt-4 rounded-[10px] bg-warn-soft p-3 text-[15px] text-warn">Connection lost. Trying again; the research is not affected.</p>}
        <button disabled={busy} onClick={cancel} className="mt-5 text-[15px] text-muted underline underline-offset-3 hover:text-ink">Cancel research</button></>}
    </div></aside>
  </div>;
}
