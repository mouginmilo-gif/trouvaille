import type { UnitEconomics } from "@/lib/research/finance";
import { money } from "@/lib/format";

/** Where one sale goes: each cost starts where the previous one stopped. */
export function PriceAnatomy({ unit: u, currency, compact }: { unit: UnitEconomics; currency: string; compact?: boolean }) {
  const costs: [string, number][] = [["VAT", u.vat], ["Product, landed and packed", u.cogs], ["Pick, pack and delivery", u.fulfilment + u.shipping], ["Payment fees", u.paymentFees], ["Returns", u.returns], ["Winning the customer", u.cac]];
  const total = u.priceInclVat, low = Math.min(0, u.contribution), span = total - low, x = (v: number) => ((v - low) / span) * 100;
  let left = total;
  const rows = costs.map(([label, v]) => { const from = left - v; left = from; return { label, v: -v, a: from, b: from + v, kind: "cost" as const }; });
  const all = [{ label: "Customer pays", v: total, a: 0, b: total, kind: "total" as const }, ...rows, { label: "Left for you", v: u.contribution, a: Math.min(0, u.contribution), b: Math.max(0, u.contribution), kind: "result" as const }];
  const loss = u.contribution < 0;
  return <div className="relative">
    <ul className={compact ? "space-y-2" : "space-y-2.5"}>
      {all.map((r) => <li key={r.label} title={`${r.label}: ${money(r.v, currency)}`} className={`grid grid-cols-[minmax(0,1fr)_5.2rem] items-center gap-x-3 sm:grid-cols-[13rem_minmax(0,1fr)_5.2rem] ${r.kind === "cost" ? "" : "font-semibold text-ink"}`}>
        <span className="text-[15px] max-sm:col-start-1">{r.label}</span>
        <span className="relative h-4 max-sm:order-3 max-sm:col-span-2 max-sm:mt-1 max-sm:mb-1" aria-hidden>
          <span className="absolute inset-y-[-5px] w-px bg-[#c3ccda]" style={{ left: `${x(0)}%` }} />
          <span className="absolute inset-y-0 rounded-[4px]" style={{ left: `${x(Math.max(low, r.a))}%`, width: `${Math.max(0.6, x(r.b) - x(Math.max(low, r.a)))}%`, background: r.kind === "total" ? "#0b1730" : r.kind === "cost" ? "#84b9f3" : loss ? "#dc3c3d" : "#0aac23" }} />
        </span>
        <span className={`num text-right text-[15px] ${r.kind === "result" ? (loss ? "text-bad" : "text-good") : ""}`}>{money(r.v, currency)}</span>
      </li>)}
    </ul>
  </div>;
}
