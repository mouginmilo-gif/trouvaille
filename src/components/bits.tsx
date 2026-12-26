import type { ReactNode } from "react";
import { VERDICTS } from "@/lib/format";

const TONE = { good: "bg-good-soft text-good", warn: "bg-warn-soft text-warn", bad: "bg-bad-soft text-bad", accent: "bg-accent-soft text-accent", plain: "bg-mist text-body" };
export type Tone = keyof typeof TONE;
export function Tag({ tone = "plain", children }: { tone?: Tone; children: ReactNode }) { return <span className={`inline-flex items-center rounded-md px-2 py-0.5 text-[13px] font-medium whitespace-nowrap ${TONE[tone]}`}>{children}</span>; }
export function Verdict({ value }: { value: keyof typeof VERDICTS }) { const v = VERDICTS[value]; return <Tag tone={v.tone}>{v.label}</Tag>; }
export function Meter({ value, label }: { value: number; label: string }) {
  return <div role="img" aria-label={label} className="h-1.5 w-full rounded-full bg-[#e6ebf3]"><div className="h-full rounded-full bg-accent" style={{ width: `${Math.max(2, Math.min(100, value))}%` }} /></div>;
}
/** Neutral stand-in when no source provided a photo. We never generate product pictures. */
export function ProductImage({ src, name, credit }: { src: string | null; name: string; credit: string | null }) {
  return <figure className="relative aspect-[16/10] overflow-hidden rounded-t-card bg-mist">
    {/* eslint-disable-next-line @next/next/no-img-element */}
    {src ? <img src={src} alt={name} referrerPolicy="no-referrer" loading="lazy" className="size-full object-cover" /> : <div className="grid size-full place-items-center px-6 text-center text-[15px] text-muted">No product photo found in the sources</div>}
    {src && credit && <figcaption className="absolute right-2 bottom-2 rounded bg-white/90 px-1.5 py-0.5 text-[12px] text-body">Photo: {credit}</figcaption>}
  </figure>;
}
