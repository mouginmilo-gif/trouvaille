/**
 * Mechanical checks between what the model says and what a source contains.
 * A model can misread or invent; string matching cannot. Nothing reaches a report without passing here.
 */
const SCALE: Record<string, number> = {
  k: 1e3, thousand: 1e3, mille: 1e3, m: 1e6, mn: 1e6, million: 1e6, millions: 1e6, mio: 1e6,
  b: 1e9, bn: 1e9, billion: 1e9, billions: 1e9, milliard: 1e9, milliards: 1e9, trillion: 1e12,
};

export function normalise(s: string): string {
  return s.normalize("NFKC").toLowerCase()
    .replace(/[\u2018\u2019\u02bc\u0060]/g, "'").replace(/[\u201c\u201d\u00ab\u00bb]/g, '"')
    .replace(/[\u2010-\u2015\u2212]/g, "-").replace(/[*_|#]/g, " ").replace(/\s+/g, " ").trim();
}

export function quoteFound(quote: string, text: string): boolean {
  const q = normalise(quote).replace(/^["'.… ]+|["'.… ]+$/g, "");
  if (q.length < 4 || (q.length < 12 && !/\d/.test(q))) return false;
  return normalise(text).includes(q);
}

export interface NumberToken { raw: string; values: number[]; money: boolean; percent: boolean }

function interpretations(digits: string): number[] {
  const s = digits.replace(/[\s'\u00a0\u202f]/g, "");
  const out = new Set<number>();
  const add = (x: string) => { const n = Number(x); if (Number.isFinite(n)) out.add(n); };
  const seps = s.match(/[.,]/g) ?? [];
  if (!seps.length) add(s);
  else {
    const last = Math.max(s.lastIndexOf("."), s.lastIndexOf(","));
    const kinds = new Set(seps).size;
    const tail = s.length - last - 1;
    const asDecimal = s.slice(0, last).replace(/[.,]/g, "") + "." + s.slice(last + 1);
    const asThousands = s.replace(/[.,]/g, "");
    if (kinds === 2) add(asDecimal);
    else if (seps.length > 1) add(asThousands);
    else { add(asDecimal); if (tail === 3) add(asThousands); }
  }
  return [...out];
}

/** Every number in a text, with all readings a European or US reader could give it. */
export function numbersIn(text: string): NumberToken[] {
  const re = /([€$£]\s?|(?:eur|usd|gbp|chf)\s?)?((?:\d{1,3}(?:[ \u00a0\u202f']\d{3})+(?!\d)(?:[.,]\d+)?)|\d+(?:[.,]\d+)*)\s?(%|percent|€|\$|£|(?:k|mn|m|bn|b|thousand|mille|millions?|mio|billions?|milliards?|trillion|eur|usd|gbp|chf|euros?|dollars?)\b)?/gi;
  const out: NumberToken[] = [];
  for (const m of text.matchAll(re)) {
    const unit = (m[3] ?? "").toLowerCase();
    const base = interpretations(m[2]);
    const scale = SCALE[unit];
    const values = scale ? [...base.map((v) => v * scale), ...base] : base;
    if (/[ \u00a0\u202f']/.test(m[2])) for (const part of m[2].split(/[ \u00a0\u202f']/)) values.push(...interpretations(part));
    out.push({ raw: m[0].trim(), values, money: !!m[1] || /^(€|\$|£|eur|usd|gbp|chf|euros?|dollars?)$/.test(unit), percent: /^(%|percent)$/.test(unit) });
  }
  return out;
}

const close = (a: number, b: number, tol: number) => Math.abs(a - b) <= Math.max(Math.abs(b) * tol, 1e-9);

export function valueInQuote(value: number, quote: string): boolean {
  return numbersIn(quote).some((t) => t.values.some((v) => close(v, Math.abs(value), 0.001)));
}

const trivial = (t: NumberToken) => !t.money && !t.percent && t.values.some((v) => Number.isInteger(v) && (v <= 10 || (v >= 1990 && v <= 2045)));

/** Numbers in `text` that nothing in `allowed` supports (1% tolerance for rounding). */
export function unsupportedNumbers(text: string, allowed: number[]): string[] {
  return numbersIn(text).filter((t) => !trivial(t) && !t.values.some((v) => allowed.some((a) => close(v, a, 0.01)))).map((t) => t.raw);
}

export interface RawFact { statement: string; quote: string; value: number | null }
export function checkFact(f: RawFact, sourceText: string): string | null {
  if (!quoteFound(f.quote, sourceText)) return "quote not found in source";
  if (f.value !== null && !valueInQuote(f.value, f.quote)) return "value not present in quote";
  const allowed = numbersIn(f.quote).flatMap((t) => t.values);
  if (f.value !== null) allowed.push(Math.abs(f.value));
  if (unsupportedNumbers(f.statement, allowed).length) return "statement contains a number the quote does not";
  return null;
}
