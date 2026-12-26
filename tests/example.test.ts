import { expect, it } from "vitest";
import { EXAMPLE as E, EXAMPLE_META } from "@/content/example";
import { derivedNumbers } from "@/lib/research/finance";
import { Gate } from "@/lib/research/gate";
import { checkFact } from "@/lib/research/verify";
import { toCsv, toMarkdown } from "@/lib/export";

it("the public example obeys the rules applied to live reports", () => {
  const gate = new Gate(new Map(Object.entries(EXAMPLE_META.facts)), [...derivedNumbers(E.financials.assumptions, E.financials.model)]);
  const problems: string[] = [];
  const walk = (x: any, path: string) => {
    if (!x || typeof x !== "object") return;
    if ("text" in x && "factIds" in x) { if (x.text && !gate.ok(x.text, x.factIds)) problems.push(`${path}: ${x.text}`); return; }
    for (const [k, v] of Object.entries(x)) walk(v, `${path}.${k}`);
  };
  const { facts, sources, financials: _, audit: __, coverage: ___, ...body } = E; walk(body, "");
  expect(problems).toEqual([]);
  // The TikTok, Triple Whale and similar statements may use only figures present in the excerpt.
  expect(facts.map((f) => [f.key, checkFact(f, f.quote)]).filter(([, p]) => p)).toEqual([]);
  expect(facts.every((f) => sources.some((s) => s.key === f.sourceKey))).toBe(true); expect(sources.every((s) => facts.some((f) => f.sourceKey === s.key))).toBe(true);
  for (const r of E.competitors.list) expect(gate.ok(`€${r.price}`, r.factIds)).toBe(true);
});
it("prose matches the calculated figures", () => {
  const { unit, year } = E.financials.model.base;
  expect(unit.grossMargin).toBeCloseTo(0.75, 1); expect(unit.contribution).toBeCloseTo(-12, 0); expect(unit.landedCost).toBeCloseTo(12.18, 2); expect(unit.breakEvenCac).toBeCloseTo(26, 0);
  expect(Math.round(year.capital.total / 100)).toBe(101); expect(E.score.confidenceLabel).not.toBe("High"); // excerpts only
});
it("exports", () => { const md = toMarkdown({ ...E, locked: [] }); expect(md).toContain("## Sources"); expect(md).not.toMatch(/undefined|NaN|\[object/); expect(toCsv({ ...E, name: "=cmd()" })).toContain("'=cmd()"); });
