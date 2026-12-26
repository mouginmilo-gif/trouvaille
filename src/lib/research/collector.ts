import { parallel } from "./http";
import type { Ledger } from "./ledger";
import { readPage, type Page } from "./providers/page";
import type { SearchProvider } from "./providers/search";
import type { Source } from "./types";
import { PermanentError } from "./llm";

export type PageReader = (url: string) => Promise<Page | null>;
export interface Doc { source: Source; text: string }

/** Keeps the parts of a long page that mention the subject or contain figures, in their original order. */
export function relevantText(text: string, terms: string[], limit = 12_000): string {
  if (text.length <= limit) return text;
  const words = terms.flatMap((t) => t.toLowerCase().split(/\W+/)).filter((w) => w.length > 3);
  const blocks = text.split("\n").flatMap((b) => (b.length > 1500 ? b.match(/[\s\S]{1,1500}(?:\s|$)|[\s\S]{1,1500}/g)! : [b]));
  const ranked = blocks.map((b, i) => { const l = b.toLowerCase(); return { i, b, score: words.filter((w) => l.includes(w)).length * 2 + (/\d/.test(b) ? 1 : 0) + (/[€$£%]/.test(b) ? 2 : 0) + (i < 5 ? 1 : 0) }; }).sort((x, y) => y.score - x.score || x.i - y.i);
  let size = 0; const keep: typeof ranked = [];
  for (const r of ranked) { if (size + r.b.length > limit) continue; size += r.b.length + 1; keep.push(r); }
  return keep.sort((x, y) => x.i - y.i).map((r) => r.b).join("\n");
}

export class Collector {
  private used = new Set<string>();
  constructor(private search: SearchProvider, private ledger: Ledger, private country: string, private read: PageReader = readPage) {}

  /** Searches, opens the most promising pages, and keeps excerpts of the rest. */
  async collect(scope: string, queries: string[], maxPages: number): Promise<Doc[]> {
    let failures = 0; let lastError: unknown;
    const lists = await parallel(queries, 3, async (q) => { try { return await this.search.search(q, this.country); } catch (e) { if (e instanceof PermanentError) throw e; failures++; lastError = e; return []; } });
    if (queries.length && failures === queries.length) throw new Error(`Web search is failing: ${(lastError as Error).message}`);
    // Interleave result lists so every query contributes, then cap each site at two pages.
    const perDomain = new Map<string, number>(), picked = [];
    for (let rank = 0; rank < 10; rank++) for (const list of lists) {
      const h = list[rank];
      if (!h || !/^https?:/.test(h.url) || this.used.has(`${scope}|${h.url}`)) continue;
      const d = new URL(h.url).hostname, n = perDomain.get(d) ?? 0;
      if (n >= 2) continue;
      perDomain.set(d, n + 1); this.used.add(`${scope}|${h.url}`); picked.push(h);
    }
    let opened = 0;
    const docs = await parallel(picked.slice(0, maxPages * 3), 4, async (h): Promise<Doc | null> => {
      let page: Page | null = null;
      if (h.text && h.text.length > 200) { page = { text: h.text, title: h.title, publishedAt: h.publishedAt, image: null }; opened++; }
      else if (opened < maxPages) { opened++; page = await this.read(h.url); if (!page) opened--; }
      const text = page?.text ?? h.excerpt;
      if (!text || text.length < 40) return null;
      const source = await this.ledger.addSource({ url: h.url, title: page?.title || h.title, publishedAt: page?.publishedAt ?? h.publishedAt, access: page ? "page" : "excerpt", via: this.search.name, image: page?.image ?? null }, text);
      return { source, text: relevantText(text, queries) };
    });
    return docs.filter((d): d is Doc => !!d);
  }
}
export const renderDocs = (docs: Doc[]) => docs.map((d) => `<source id="${d.source.key}" site="${d.source.domain}" published="${d.source.publishedAt ?? "unknown"}">\n${d.text.replace(/<\/?source/gi, "")}\n</source>`).join("\n\n");
