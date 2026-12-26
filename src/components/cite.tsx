"use client";
import { createContext, useContext, useEffect, useId, useMemo, useRef, useState, type ReactNode } from "react";
import { accessNote, day, STATUS } from "@/lib/format";
import type { Claim, Fact, Source } from "@/lib/research/types";

interface Evidence { facts: Map<string, Fact>; sources: Map<string, Source>; order: Map<string, number> }
const Ctx = createContext<Evidence>({ facts: new Map(), sources: new Map(), order: new Map() });
export function EvidenceProvider({ facts, sources, children }: { facts: Fact[]; sources: Source[]; children: ReactNode }) {
  const value = useMemo(() => ({ facts: new Map(facts.map((f) => [f.key, f])), sources: new Map(sources.map((s) => [s.key, s])), order: new Map(sources.map((s, i) => [s.key, i + 1])) }), [facts, sources]);
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

/** Numbered markers, one per source. Opening one shows the exact words the claim rests on. */
export function Cite({ ids }: { ids: string[] }) {
  const { facts, sources, order } = useContext(Ctx), [open, setOpen] = useState<string | null>(null), box = useRef<HTMLSpanElement>(null), id = useId(), [shift, setShift] = useState(0);
  const groups = useMemo(() => { const m = new Map<string, Fact[]>(); for (const k of ids) { const f = facts.get(k); if (f) m.set(f.sourceKey, [...(m.get(f.sourceKey) ?? []), f]); } return [...m].sort((a, b) => (order.get(a[0]) ?? 0) - (order.get(b[0]) ?? 0)); }, [ids, facts, order]);
  useEffect(() => {
    if (!open) return;
    const out = (e: PointerEvent) => { if (!box.current?.contains(e.target as Node)) setOpen(null); }, esc = (e: KeyboardEvent) => { if (e.key === "Escape") { setOpen(null); box.current?.querySelector("button")?.focus(); } };
    document.addEventListener("pointerdown", out); document.addEventListener("keydown", esc);
    return () => { document.removeEventListener("pointerdown", out); document.removeEventListener("keydown", esc); };
  }, [open]);
  if (!groups.length) return null;
  const current = groups.find(([k]) => k === open), s = open ? sources.get(open) : null;
  const show = (key: string) => { const w = Math.min(340, innerWidth - 32); setShift(Math.min(0, innerWidth - 16 - (box.current!.getBoundingClientRect().left + w)) || 0); setOpen(open === key ? null : key); };
  return <span ref={box} className="relative ml-1 inline whitespace-nowrap">
    {groups.map(([key, fs]) => { const est = fs.some((f) => f.status === "estimated"); return <button key={key} type="button" aria-expanded={open === key} aria-controls={id} aria-label={`Source ${order.get(key)}, ${est ? "estimated" : "verified"}`} onClick={() => show(key)}
      className={`num mr-0.5 inline-grid h-[18px] min-w-[18px] place-items-center rounded-[5px] px-1 align-[2px] text-[12px] leading-none font-semibold hover:ring-1 hover:ring-current ${est ? STATUS.estimated.cls : STATUS.verified.cls}`}>{order.get(key)}</button>; })}
    {current && s && <span id={id} role="dialog" aria-label="Source" style={{ left: shift }} className="no-print rise absolute top-full z-20 mt-2 block w-[min(340px,calc(100vw-32px))] rounded-[12px] border border-line bg-white p-4 text-left text-[14px] leading-normal font-normal whitespace-normal text-body shadow-[0_16px_40px_-16px_rgba(11,23,48,.35)]">
      <a href={s.url} target="_blank" rel="noopener noreferrer nofollow" className="block font-semibold break-words text-accent underline underline-offset-3">{s.title}</a>
      <span className="mt-0.5 block text-muted">{s.domain}</span>
      {current[1].map((f) => <span key={f.key} className="mt-3 block border-t border-line pt-3"><span className={`rounded px-1.5 py-0.5 text-[12px] font-medium ${STATUS[f.status].cls}`}>{STATUS[f.status].label}</span><span className="mt-1.5 block break-words text-ink">“{f.quote}”</span>{f.converted && <span className="mt-1 block text-muted">Converted to {f.converted.currency} {f.converted.value.toLocaleString("en-US")} at the ECB rate of {day(f.converted.rateDate)}</span>}</span>)}
      <span className="mt-3 block border-t border-line pt-3 text-[13px] text-muted">Published or updated: {s.publishedAt ? day(s.publishedAt) : "date not stated"}<br />Researched: {day(s.retrievedAt)}<br />{accessNote(s)}</span>
    </span>}
  </span>;
}
export function Text({ c }: { c: Claim }) { return c.text ? <>{c.text}<Cite ids={c.factIds} /></> : <span className="text-muted">Not available from the sources reached.</span>; }
