import { describe, expect, it } from "vitest";
import { checkFact, numbersIn, quoteFound, unsupportedNumbers, valueInQuote } from "@/lib/research/verify";
import { Gate } from "@/lib/research/gate";
import type { Fact } from "@/lib/research/types";

const page = "The Acupressure Mat market was valued at USD 688.4 Million in 2025 and is projected to reach USD 1283.6 Million by 2034, a CAGR of 7.1%.\nPrix : 1 299,90 € au lieu de 1.499,00 €. It’s “great value”.";
describe("facts must match their source", () => {
  it("finds quotes despite typography and whitespace", () => {
    expect(quoteFound('It\'s "great value"', page)).toBe(true);
    expect(quoteFound("valued at  USD 688.4 Million\nin 2025", page)).toBe(true);
    expect(quoteFound("great", page)).toBe(false); // too short to prove anything
    expect(quoteFound("valued at USD 700 Million", page)).toBe(false);
  });
  it("reads European and US number formats", () => {
    expect(numbersIn("1 299,90 €")[0].values).toContain(1299.9);
    expect(numbersIn("1.499,00 €")[0].values).toContain(1499);
    expect(numbersIn("3,500 units")[0].values).toContain(3500);
    expect(numbersIn("40.5K searches")[0].values).toContain(40500);
    expect(valueInQuote(688_400_000, page)).toBe(true);
    expect(valueInQuote(7.1, "a CAGR of 7.1%")).toBe(true);
  });
  it("rejects invented quotes, wrong values and embellished statements", () => {
    const quote = "a CAGR of 7.1%";
    expect(checkFact({ statement: "The market grows 7.1% a year.", quote, value: 7.1 }, page)).toBeNull();
    expect(checkFact({ statement: "x", quote: "a CAGR of 9.9%", value: 9.9 }, page)).toMatch(/quote/);
    expect(checkFact({ statement: "x", quote, value: 71 }, page)).toMatch(/value/);
    expect(checkFact({ statement: "It grows 7.1%, with 25,000 sellers.", quote, value: 7.1 }, page)).toMatch(/statement/);
  });
});
describe("publication gate", () => {
  const fact = { key: "F1", statement: "Costs €69.99", quote: "€69.99", value: 69.99, converted: { value: 61.5, currency: "EUR", rate: 1, rateDate: "" } } as Fact;
  const gate = () => new Gate(new Map([["F1", fact]]), [42.5]);
  it("keeps supported figures: cited, converted, calculated, rounded", () => {
    for (const text of ["It costs €69.99.", "About €70.", "Roughly €61.5.", "We keep €42.50.", "In 2025, 3 brands lead."]) expect(gate().claim({ text, factIds: ["F1"] }).text).toBe(text);
  });
  it("cuts only the unsupported sentence and drops unknown references", () => {
    const g = gate();
    expect(g.claim({ text: "It costs €69.99. Sales reached 80,000 units. Buyers like it.", factIds: ["F1", "F99"] })).toEqual({ text: "It costs €69.99. Buyers like it.", factIds: ["F1"] });
    expect(g.removed).toBe(1);
    expect(gate().claim({ text: "It costs €69.99.", factIds: [] }).text).toBe("");
  });
  it("removes empty claims from nested sections", () => {
    expect(gate().section({ a: [{ text: "95% agree.", factIds: ["F1"] }, { text: "Fine.", factIds: [] }] })).toEqual({ a: [{ text: "Fine.", factIds: [] }] });
  });
  it("treats percentages under ten as figures", () => expect(unsupportedNumbers("Growth of 8%", [])).toHaveLength(1));
});
