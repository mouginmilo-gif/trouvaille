export interface SizingStep { label: string; factor: number; basis: "evidence" | "assumption"; factIds: string[]; rationale: string }
export interface MarketSizing {
  baseLabel: string; baseValue: number; baseFactIds: string[]; year: string;
  /** Multipliers that narrow the published figure down to this product. */
  toTam: SizingStep[]; toSam: SizingStep[]; toSom: SizingStep[];
  tam: number; sam: number; som: number;
  cagr: { value: number; factIds: string[] } | null;
  forecast: { year: number; value: number }[];
  corroboration: string;
}

const product = (steps: SizingStep[]) => steps.reduce((t, s) => t * s.factor, 1);

/** The model proposes the steps; the multiplication happens here so the arithmetic is always right. */
export function sizeMarket(i: Omit<MarketSizing, "tam" | "sam" | "som" | "forecast">): MarketSizing | null {
  const steps = [...i.toTam, ...i.toSam, ...i.toSom];
  if (!(i.baseValue > 0) || !i.baseFactIds.length || steps.some((s) => !(s.factor > 0 && s.factor <= 1))) return null;
  const tam = i.baseValue * product(i.toTam), sam = tam * product(i.toSam), som = sam * product(i.toSom);
  const start = Number(i.year.match(/\d{4}/)?.[0]);
  const forecast = i.cagr && start ? Array.from({ length: 6 }, (_, n) => ({ year: start + n, value: tam * (1 + i.cagr!.value / 100) ** n })) : [];
  return { ...i, tam, sam, som, forecast };
}
