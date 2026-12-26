import { numbersIn, unsupportedNumbers } from "./verify";
import type { Claim, Fact } from "./types";

/**
 * Last check before anything is published. A sentence survives only if each number in it comes from
 * a fact it cites or from our own calculations. References to facts that do not exist are dropped.
 */
export class Gate {
  removed = 0;
  constructor(private facts: Map<string, Fact>, private derived: number[]) {}

  private supports(ids: string[]): number[] {
    return ids.flatMap((id) => {
      const f = this.facts.get(id)!;
      return [...numbersIn(`${f.statement} ${f.quote}`).flatMap((t) => t.values), ...(f.value !== null ? [Math.abs(f.value)] : []), ...(f.converted ? [f.converted.value] : [])];
    });
  }
  ok(text: string, ids: string[]) { return unsupportedNumbers(text, [...this.derived, ...this.supports(ids)]).length === 0; }

  claim(c: Claim): Claim {
    const factIds = [...new Set(c.factIds.filter((id) => this.facts.has(id)))];
    if (this.ok(c.text, factIds)) return { text: c.text, factIds };
    // Keep the sentences that do hold; drop only the ones that do not.
    const parts = c.text.split(/(?<=[.!?])\s+(?=[A-ZÀ-Ý€$£\d])/), good = parts.filter((p) => this.ok(p, factIds));
    this.removed += parts.length - good.length;
    return { text: good.join(" "), factIds };
  }
  cell(text: string | null, ids: string[]): string | null {
    if (text === null) return null;
    const c = this.claim({ text, factIds: ids });
    return c.text || null;
  }

  /** Walks a report section and applies the gate to each claim in it. Empty claims in lists are removed. */
  section<T>(node: T): T {
    if (Array.isArray(node)) return node.map((x) => this.section(x)).filter((x) => !(isClaim(x) && !x.text)) as T;
    if (isClaim(node)) { const c = this.claim(node); return { ...node, ...c, text: c.text } as T; }
    if (node && typeof node === "object") return Object.fromEntries(Object.entries(node).map(([k, v]) => [k, k === "relatedKeywords" ? v : this.section(v)])) as T;
    if (typeof node === "string" && !this.ok(node, [])) { this.removed++; return "Removed: contained a figure without a source." as T; }
    return node;
  }
}
const isClaim = (x: unknown): x is Claim => !!x && typeof x === "object" && "text" in x && "factIds" in x;
