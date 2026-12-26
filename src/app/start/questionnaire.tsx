"use client";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { BUDGETS, CATEGORIES, COMPLEXITY, MARKETS, MODELS, OBJECTIVES, PRICES } from "@/lib/research/options";
import type { Profile } from "@/lib/research/profile";

type Key = "query" | "budget" | "markets" | "model" | "categories" | "price" | "objective" | "complexity";
interface Step { key: Key; title: string; hint?: string; options?: Record<string, string>; multi?: boolean; optional?: boolean }
const STEPS: Step[] = [
  { key: "budget", title: "What is your initial investment budget?", hint: "Stock, setup and first advertising together.", options: BUDGETS },
  { key: "markets", title: "Which markets do you want to target?", hint: "Choose one or more.", options: MARKETS, multi: true },
  { key: "model", title: "Which business model interests you?", options: MODELS, optional: true },
  { key: "categories", title: "Which product categories interest you?", hint: "Choose one or more.", options: CATEGORIES, multi: true, optional: true },
  { key: "price", title: "What is your preferred selling price?", options: PRICES, optional: true },
  { key: "objective", title: "What is your main objective?", options: OBJECTIVES, optional: true },
  { key: "complexity", title: "What level of operational complexity are you willing to accept?", options: COMPLEXITY, optional: true },
];
const DIRECT: Step[] = [{ key: "query", title: "What do you want to research?", hint: "A product, a category, a niche or a business idea." }, STEPS[0], STEPS[1]];
const STORE = "trouvaille.draft";
interface Draft { direct: boolean; query: string; profile: Partial<Profile> }

export function Questionnaire({ direct: d0, resume, signedIn, ready, initial, returning }: { direct: boolean; resume: boolean; signedIn: boolean; ready: boolean; initial: Profile; returning: boolean }) {
  const router = useRouter(), heading = useRef<HTMLHeadingElement>(null);
  const [draft, setDraft] = useState<Draft>({ direct: d0, query: "", profile: returning ? initial : {} });
  const [at, setAt] = useState(0), [error, setError] = useState(""), [busy, setBusy] = useState(false), [moved, setMoved] = useState(false);
  const steps = draft.direct ? DIRECT : STEPS, review = at >= steps.length, step = steps[Math.min(at, steps.length - 1)];
  const p = draft.profile;

  // Back from sign-in: the answers given before are still here.
  useEffect(() => { if (!resume) return; try { const saved = JSON.parse(localStorage.getItem(STORE) ?? "null") as Draft | null; if (saved) { setDraft(saved); setAt(saved.direct ? DIRECT.length : STEPS.length); } } catch { /* start again */ } }, [resume]);
  useEffect(() => { if (moved) heading.current?.focus(); }, [at, moved]);

  const go = (n: number) => { setError(""); setMoved(true); setAt(n); };
  const set = (patch: Partial<Profile>) => setDraft((x) => ({ ...x, profile: { ...x.profile, ...patch } }));
  const value = step.key === "query" ? draft.query : p[step.key], picked = (k: string) => (Array.isArray(value) ? (value as string[]).includes(k) : value === k);
  const choose = (k: string) => {
    if (!step.multi) { set({ [step.key]: k }); return; }
    const now = (value as string[] | undefined) ?? [];
    // "No preference" and "Worldwide" stand alone.
    const solo = k === "any" || k === "worldwide", next = now.includes(k) ? now.filter((x) => x !== k) : solo ? [k] : [...now.filter((x) => x !== "any" && x !== "worldwide"), k];
    set({ [step.key]: next });
  };
  const complete = step.key === "query" ? draft.query.trim().length >= 3 : (Array.isArray(value) ? value.length > 0 : !!value) && !(step.key === "markets" && p.markets?.includes("other") && !p.otherMarket?.trim());
  const skip = () => { set({ [step.key]: undefined }); go(at + 1); };

  async function launch() {
    setBusy(true); setError("");
    const profile = { ...p, categories: p.categories?.length ? p.categories : undefined, otherMarket: p.markets?.includes("other") ? p.otherMarket : undefined };
    try { localStorage.setItem(STORE, JSON.stringify(draft)); } catch { /* storage blocked: continue */ }
    if (!signedIn) { router.push(`/login?new=1&next=${encodeURIComponent("/start?resume=1")}`); return; }
    try {
      const res = await fetch("/api/research", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(draft.direct ? { kind: "direct", query: draft.query, profile } : { kind: "discovery", profile }) });
      const body = await res.json();
      if (!res.ok) throw new Error(body.error);
      try { localStorage.removeItem(STORE); } catch {}
      router.push(`/research/${body.id}`);
    } catch (e) { setError((e as Error).message || "Could not reach the server. Check your connection."); setBusy(false); }
  }
  const answer = (s: Step) => (s.key === "query" ? draft.query : (() => { const v = p[s.key]; const list = (Array.isArray(v) ? v : v ? [v] : []) as string[]; return list.length ? list.map((k) => (k === "other" ? p.otherMarket : s.options![k])).join(", ") : "No preference"; })());

  return <div className="flex flex-1 flex-col pt-10">
    <div className="flex items-center justify-between text-[15px] text-muted"><span aria-live="polite">{review ? "Review" : `Question ${at + 1} of ${steps.length}`}</span>
      <Link className="text-accent underline underline-offset-3" href={draft.direct ? "/start" : "/start?mode=direct"} onClick={() => { setDraft((x) => ({ ...x, direct: !x.direct })); setAt(0); setError(""); }}>{draft.direct ? "Find products for me instead" : "Research one product instead"}</Link></div>
    <div className="mt-3 h-1.5 rounded-full bg-[#e6ebf3]" role="progressbar" aria-label="Questionnaire progress" aria-valuemin={0} aria-valuemax={steps.length} aria-valuenow={at}><div className="h-full rounded-full bg-accent transition-[width] duration-300" style={{ width: `${(at / steps.length) * 100}%` }} /></div>

    {!review ? <form key={step.key} className="rise mt-10" onSubmit={(e) => { e.preventDefault(); if (complete) go(at + 1); }}>
      <h1 ref={heading} tabIndex={-1} className="text-[28px] outline-none sm:text-[32px]">{step.title}</h1>
      {step.hint && <p className="mt-2">{step.hint}</p>}
      {step.key === "query" ? <input autoFocus aria-label={step.title} maxLength={200} value={draft.query} onChange={(e) => setDraft({ ...draft, query: e.target.value })} placeholder="For example: cooling blanket for dogs" className="mt-7 w-full rounded-[12px] border border-[#c3ccda] px-4 py-3.5 text-[18px] text-ink placeholder:text-muted" />
        : <fieldset className="mt-7 grid gap-2.5 sm:grid-cols-2"><legend className="sr-only">{step.title}</legend>{Object.entries(step.options!).map(([k, label]) => <label key={k} className={`flex items-center gap-3 rounded-[12px] border px-4 py-3.5 transition-colors has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-accent ${picked(k) ? "border-accent bg-accent-soft text-ink" : "border-line hover:border-[#c3ccda] hover:bg-mist"}`}>
          <input type={step.multi ? "checkbox" : "radio"} name={step.key} checked={picked(k)} onChange={() => choose(k)} className="size-4 accent-accent outline-none" /><span className="font-medium">{label}</span></label>)}</fieldset>}
      {step.key === "markets" && p.markets?.includes("other") && <label className="mt-4 block text-[15px] font-medium text-ink">Which market?<input maxLength={80} value={p.otherMarket ?? ""} onChange={(e) => set({ otherMarket: e.target.value })} className="mt-1.5 w-full rounded-[10px] border border-[#c3ccda] px-3.5 py-2.5" placeholder="Country or region" /></label>}
      <div className="mt-9 flex items-center gap-3">
        <button disabled={!complete} className="rounded-[10px] bg-ink px-6 py-3 font-semibold text-white hover:bg-[#1b2a4a] disabled:opacity-40">Continue</button>
        {at > 0 && <button type="button" onClick={() => go(at - 1)} className="rounded-[10px] px-4 py-3 font-medium text-body hover:bg-mist">Back</button>}
        {step.optional && <button type="button" onClick={skip} className="ml-auto rounded-[10px] px-4 py-3 text-muted hover:bg-mist">Skip</button>}
      </div>
    </form> : <div className="rise mt-10">
      <h1 ref={heading} tabIndex={-1} className="text-[28px] outline-none sm:text-[32px]">{draft.direct ? "Ready to research" : "Your research brief"}</h1>
      <dl className="mt-6 divide-y divide-line border-y border-line">{steps.map((s, i) => <div key={s.key} className="flex items-baseline justify-between gap-4 py-3"><div><dt className="text-[14px] text-muted">{s.title}</dt><dd className="font-medium text-ink">{answer(s)}</dd></div><button className="text-[15px] text-accent underline underline-offset-3" onClick={() => go(i)} aria-label={`Change: ${s.title}`}>Change</button></div>)}</dl>
      {!ready && <p className="mt-6 rounded-[10px] bg-warn-soft p-4 text-[15px] text-warn">Live research is not connected on this server yet, so this cannot start. The operator needs to add an API key. {signedIn && <Link href="/settings" className="underline">See what is missing</Link>}</p>}
      {error && <p role="alert" className="mt-6 rounded-[10px] bg-bad-soft p-4 text-[15px] text-bad">{error}</p>}
      <button disabled={busy || (signedIn && !ready)} onClick={launch} className="mt-8 w-full rounded-[12px] bg-accent py-4 text-[18px] font-semibold text-white hover:bg-[#174fb1] disabled:opacity-50">{busy ? "Starting…" : draft.direct ? "Start the market research" : "Find my 3 best opportunities"}</button>
      {!signedIn && <p className="mt-3 text-center text-[15px] text-muted">You will create a free account first, so your reports are saved. Your answers are kept.</p>}
    </div>}
  </div>;
}
