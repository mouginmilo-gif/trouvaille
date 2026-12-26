import { json, type Db } from "../db";
import type { Fact, Series, Source, Topic } from "./types";
import { domainOf, tierOf } from "./ledger-tiers";
import { checkFact, normalise } from "./verify";

export interface ExtractedFact { sourceId: string; statement: string; quote: string; value: number | null; unit: string | null; period: string | null; geography: string | null; isEstimate: boolean }

/** Every source read and every fact kept for one run. Facts enter only if their quote is really in the source. */
export class Ledger {
  sources = new Map<string, Source>();
  facts = new Map<string, Fact>();
  texts = new Map<string, string>();
  series: { candidate: string; series: Series }[] = [];
  rejected = 0;
  private byUrl = new Map<string, string>();
  private seen = new Map<string, string>();

  constructor(private db: Db, private runId: string, private currency: string, private fx: { date: string; rates: Record<string, number> } | null) {}

  static async load(db: Db, runId: string, currency: string, fx: Ledger["fx"]) {
    const l = new Ledger(db, runId, currency, fx);
    for (const { data } of await db.query("select data from sources where run_id=$1 order by key", [runId])) { l.sources.set(data.key, data); l.byUrl.set(data.url, data.key); }
    for (const { data } of await db.query("select data from facts where run_id=$1 order by key", [runId])) { l.facts.set(data.key, data); l.seen.set(l.id(data), data.key); }
    return l;
  }
  private id = (f: { candidate: string; sourceKey: string; quote: string }) => `${f.candidate}|${f.sourceKey}|${normalise(f.quote)}`;

  async addSource(s: Omit<Source, "key" | "domain" | "tier" | "retrievedAt">, text: string): Promise<Source> {
    let key = this.byUrl.get(s.url);
    const known = key ? this.sources.get(key)! : null;
    if (known && !(known.access === "excerpt" && s.access === "page")) {
      const old = this.texts.get(known.key) ?? "";
      if (!old.includes(text)) this.texts.set(known.key, old ? `${old}\n${text}` : text);
      return known;
    }
    key ??= `S${this.sources.size + 1}`;
    const domain = domainOf(s.url);
    const source: Source = { ...s, key, domain, tier: tierOf(domain), retrievedAt: new Date().toISOString() };
    this.sources.set(key, source); this.byUrl.set(s.url, key); this.texts.set(key, text);
    await this.db.query("insert into sources(run_id,key,data) values($1,$2,$3::jsonb) on conflict(run_id,key) do update set data=excluded.data", [this.runId, key, json(source)]);
    return source;
  }

  async addFacts(candidate: string, topic: Topic, rows: ExtractedFact[]): Promise<Fact[]> {
    const kept: Fact[] = [];
    for (const r of rows) {
      const source = this.sources.get(r.sourceId), text = this.texts.get(r.sourceId);
      if (!source || text === undefined || checkFact(r, text)) { this.rejected++; continue; }
      const dup = this.seen.get(this.id({ candidate, sourceKey: r.sourceId, quote: r.quote }));
      if (dup) continue;
      const key = `F${this.facts.size + 1}`;
      const fact: Fact = { key, sourceKey: r.sourceId, candidate, topic, statement: r.statement, quote: r.quote, value: r.value, unit: r.unit, period: r.period, geography: r.geography, status: r.isEstimate ? "estimated" : "verified" };
      const unit = r.unit?.toUpperCase(), rates = this.fx?.rates;
      if (r.value !== null && unit && unit !== this.currency && rates?.[unit] && rates[this.currency]) {
        const rate = rates[this.currency] / rates[unit];
        fact.converted = { value: Math.round(r.value * rate * 100) / 100, currency: this.currency, rate, rateDate: this.fx!.date };
      }
      this.facts.set(key, fact); this.seen.set(this.id(fact), key); kept.push(fact);
      await this.db.query("insert into facts(run_id,key,data) values($1,$2,$3::jsonb) on conflict(run_id,key) do update set data=excluded.data", [this.runId, key, json(fact)]);
    }
    return kept;
  }

  forCandidate = (candidate: string, topics?: Topic[]) => [...this.facts.values()].filter((f) => f.candidate === candidate && (!topics || topics.includes(f.topic)));

  /** Fact list as the model sees it. */
  render(facts: Fact[]): string {
    if (!facts.length) return "(no facts were found)";
    return facts.map((f) => {
      const s = this.sources.get(f.sourceKey)!;
      const extra = [f.topic, f.status, s.domain, `quality ${s.tier}/3`, s.access === "excerpt" ? "search excerpt only" : "", s.publishedAt ? `published ${s.publishedAt}` : "", f.period, f.geography,
        f.converted ? `= ${f.converted.value} ${f.converted.currency} at the ${f.converted.rateDate} ECB rate` : ""].filter(Boolean).join("; ");
      return `[${f.key}] ${f.statement} (${extra})`;
    }).join("\n");
  }
}
