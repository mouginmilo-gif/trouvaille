import "server-only";
import { allow, savePreferences, type User } from "./auth";
import { getDb, json } from "./db";
import { engineReady, integrations } from "./env";
import type { SectionKey } from "./plans";
import type { Universe } from "./research/engine";
import type { RunInput } from "./research/profile";
import type { Stage } from "./research/stages";
import type { Fact, ProductReport, Source, Claim } from "./research/types";

export class UserError extends Error { constructor(message: string, public status = 400) { super(message); } }

export async function usageThisMonth(userId: string): Promise<number> {
  const [r] = await (await getDb()).query("select count(*)::int as n from research_runs where user_id=$1 and kind<>'followup' and status<>'failed' and created_at>=date_trunc('month',now())", [userId]);
  return r.n;
}

export async function createRun(user: User, input: RunInput): Promise<string> {
  if (!engineReady()) throw new UserError(`Research is not switched on yet. The server needs: ${integrations().filter((i) => i.required && !i.configured).map((i) => i.envVars.join(" or ")).join("; ")}.`, 503);
  if (!(await allow(`run:${user.id}`, 10, 3600))) throw new UserError("You have started many research runs in the last hour. Try again later.", 429);
  const db = await getDb();
  const [{ n: active }] = await db.query("select count(*)::int as n from research_runs where user_id=$1 and status in ('queued','running')", [user.id]);
  if (active >= 2) throw new UserError("Two research runs are already in progress. Wait for one to finish or cancel it.", 429);

  let title: string, currency = "EUR", parent: string | null = null;
  if (input.kind === "followup") {
    if (!user.entitlements.followups) throw new UserError("Additional research is part of the Pro plan.", 403);
    const [p] = await db.query("select name, report->>'currency' as currency from products where id=$1 and user_id=$2", [input.productId, user.id]);
    if (!p) throw new UserError("Product not found.", 404);
    [title, currency, parent] = [`${p.name}: ${input.question}`, p.currency, input.productId];
  } else {
    if ((await usageThisMonth(user.id)) >= user.entitlements.runsPerMonth) throw new UserError(`You have used all ${user.entitlements.runsPerMonth} research runs in your ${user.entitlements.label} plan this month.`, 403);
    title = input.kind === "direct" ? input.query : "Three best opportunities";
    if (input.profile.markets.length === 1 && input.profile.markets[0] === "us") currency = "USD";
    await savePreferences(user.id, input.profile);
  }
  const [r] = await db.query("insert into research_runs(user_id,kind,title,input,depth,currency,parent_product_id) values($1,$2,$3,$4::jsonb,$5,$6,$7) returning id", [user.id, input.kind, title, json(input), user.entitlements.depth, currency, parent]);
  return r.id;
}

export interface RunStatus {
  id: string; kind: string; title: string; status: "queued" | "running" | "completed" | "failed" | "cancelled"; stage: Stage | null; error: string | null;
  createdAt: string; startedAt: string | null; finishedAt: string | null; sources: number; facts: number; parentProductId: string | null;
  events: { id: number; stage: Stage; type: string; message: string; at: string }[];
}
const iso = (d: unknown) => (d ? new Date(d as string).toISOString() : null);

export async function runStatus(userId: string, id: string): Promise<RunStatus | null> {
  if (!/^[0-9a-f-]{36}$/i.test(id)) return null;
  const db = await getDb(), [r] = await db.query("select * from research_runs where id=$1 and user_id=$2", [id, userId]);
  if (!r) return null;
  const events = await db.query("select id, stage, type, message, created_at from research_events where run_id=$1 order by id", [id]);
  const [c] = await db.query("select (select count(*)::int from sources where run_id=$1) as s, (select count(*)::int from facts where run_id=$1) as f", [id]);
  return { id: r.id, kind: r.kind, title: r.title, status: r.status, stage: r.stage, error: r.error, createdAt: iso(r.created_at)!, startedAt: iso(r.started_at), finishedAt: iso(r.finished_at), sources: c.s, facts: c.f, parentProductId: r.parent_product_id,
    events: events.map((e) => ({ id: Number(e.id), stage: e.stage, type: e.type, message: e.message, at: iso(e.created_at)! })) };
}
export async function universe(runId: string): Promise<Universe | null> {
  const [r] = await (await getDb()).query("select value from research_checkpoints where run_id=$1 and key='universe'", [runId]);
  return r?.value ?? null;
}

/** A report as one user may see it. Locked sections are removed on the server, not hidden in the browser. */
export type ViewReport = Omit<ProductReport, Exclude<SectionKey, "overview" | "conclusion">> & { [K in Exclude<SectionKey, "overview" | "conclusion">]: ProductReport[K] | null } & { locked: SectionKey[] };
export interface ProductView { id: string; runId: string; rank: number; saved: boolean; createdAt: string; report: ViewReport; summary: CardData }
export interface CardData {
  id: string; name: string; tagline: string; category: string; image: string | null; imageCredit: string | null; score: number; confidence: string; price: number; currency: string;
  grossMargin: number; contributionMargin: number; growth: ProductReport["market"]["growth"]; competition: "low" | "medium" | "high"; reason: string; verdict: ProductReport["conclusion"]["verdict"]; saved: boolean; capital: number;
}
const SECTIONS: Exclude<SectionKey, "overview" | "conclusion">[] = ["market", "demand", "competitors", "customers", "pricing", "suppliers", "financials", "marketing", "risks", "swot", "brand"];

export function restrict(report: ProductReport, sections: SectionKey[]): ViewReport {
  const locked = SECTIONS.filter((s) => !sections.includes(s));
  if (!locked.length) return { ...report, locked: [] };
  const open: any = { ...report, ...Object.fromEntries(locked.map((s) => [s, null])), locked };
  const { facts, sources, ...rest } = open, cited = new Set([...JSON.stringify(rest).matchAll(/"(F\d+)"/g)].map((m) => m[1]));
  open.facts = facts.filter((f: Fact) => cited.has(f.key));
  open.sources = sources.filter((s: Source) => open.facts.some((f: Fact) => f.sourceKey === s.key));
  return open;
}
export function card(id: string, saved: boolean, r: ProductReport): CardData {
  const src = r.image && r.sources.find((s) => s.key === r.image!.sourceKey), { unit, year } = r.financials.model.base;
  return { id, saved, name: r.name, tagline: r.tagline, category: r.category, image: r.image?.url ?? null, imageCredit: src ? src.domain : null, score: r.score.total, confidence: r.score.confidenceLabel, price: unit.priceInclVat, currency: r.currency,
    grossMargin: unit.grossMargin, contributionMargin: unit.contributionMargin, capital: year.capital.total, growth: r.market.growth, competition: r.competitors.intensity, reason: r.conclusion.mainReason.text, verdict: r.conclusion.verdict };
}
const view = (user: User, p: any): ProductView => ({ id: p.id, runId: p.run_id, rank: p.rank, saved: p.saved, createdAt: iso(p.created_at)!, report: restrict(p.report, user.entitlements.sections), summary: card(p.id, p.saved, p.report) });

export async function getProduct(user: User, id: string): Promise<ProductView | null> {
  if (!/^[0-9a-f-]{36}$/i.test(id)) return null;
  const [p] = await (await getDb()).query("select * from products where id=$1 and user_id=$2", [id, user.id]);
  return p ? view(user, p) : null;
}
export async function listProducts(user: User, where: { runId?: string; saved?: boolean } = {}): Promise<ProductView[]> {
  const rows = await (await getDb()).query("select * from products where user_id=$1 and ($2::uuid is null or run_id=$2) and ($3::boolean is null or saved=$3) order by created_at desc, rank limit 60", [user.id, where.runId ?? null, where.saved ?? null]);
  return rows.map((p) => view(user, p));
}
export interface Followup { id: string; question: string; at: string; answer: { claims: Claim[]; facts: Fact[]; sources: Source[]; unanswered: string[] } }
export async function followups(productId: string): Promise<Followup[]> {
  return (await (await getDb()).query("select id, question, created_at, answer from followups where product_id=$1 order by created_at desc", [productId])).map((f) => ({ id: f.id, question: f.question, at: iso(f.created_at)!, answer: f.answer }));
}
