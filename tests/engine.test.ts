import { beforeEach, describe, expect, it } from "vitest";
import { connect, migrate, setDb, type Db } from "@/lib/db";
import { runNext, type DepsFactory } from "@/lib/research/queue";
import { DEFAULT_PROFILE } from "@/lib/research/profile";
import { STAGE_KEYS } from "@/lib/research/stages";
import type { ProductReport } from "@/lib/research/types";
import { StubLlm, stubDeps } from "./stub";
import { PermanentError } from "@/lib/research/llm";

const USER = "11111111-1111-4111-8111-111111111111"; let db: Db;
beforeEach(async () => { db = await connect(process.env.TEST_DATABASE_URL ? { url: process.env.TEST_DATABASE_URL } : {}); if (process.env.TEST_DATABASE_URL) await db.exec("drop schema public cascade; create schema public;"); await migrate(db); setDb(db); return () => db.close(); });
const add = async (input: object, depth = "extended", parent: string | null = null) => (await db.query("insert into research_runs(user_id,kind,title,input,depth,currency,parent_product_id) values($1,$2,'t',$3::jsonb,$4,'EUR',$5) returning id", [USER, (input as any).kind, JSON.stringify(input), depth, parent]))[0].id as string;
const run = async (id: string) => (await db.query("select * from research_runs where id=$1", [id]))[0];
const using = (llm: StubLlm): DepsFactory => async () => stubDeps(llm);
const discovery = { kind: "discovery", profile: DEFAULT_PROFILE };

describe("research engine", () => {
  it("returns exactly three independent reports, with only verified evidence", async () => {
    const id = await add(discovery), llm = new StubLlm(); await runNext("w", using(llm));
    expect(await run(id)).toMatchObject({ status: "completed", error: null });
    const products = await db.query("select * from products where run_id=$1 order by rank", [id]);
    expect(products.map((p) => p.rank)).toEqual([1, 2, 3]); expect(new Set(products.map((p) => p.name)).size).toBe(3);
    for (const { report } of products as { report: ProductReport }[]) {
      expect(report.facts.length).toBeGreaterThan(10); expect(JSON.stringify(report)).not.toContain("999,999"); expect(JSON.stringify(report)).not.toContain("48,000");
      expect(report.audit.factsRejected).toBeGreaterThan(0); expect(report.audit.claimsRemoved).toBeGreaterThan(0);
      expect(report.conclusion.answers).toHaveLength(10); expect(report.competitors.list).toHaveLength(5); expect(report.pricing.observed!.count).toBeGreaterThan(0);
      const ids = new Set(report.facts.map((f) => f.key)), src = new Set(report.sources.map((s) => s.key));
      for (const m of JSON.stringify(report).matchAll(/"factIds":\[([^\]]*)\]/g)) for (const k of m[1].match(/F\d+/g) ?? []) expect(ids.has(k)).toBe(true);
      expect(report.facts.every((f) => src.has(f.sourceKey))).toBe(true); expect(report.sources.some((s) => s.access === "excerpt")).toBe(true);
    }
    const stages = await db.query("select stage from research_events where run_id=$1 and type='stage' order by id", [id]);
    expect(stages.map((s) => s.stage)).toEqual(STAGE_KEYS);
  });
  it("replaces a finalist that loses money, and never recommends entering one", async () => {
    const id = await add(discovery); await runNext("w", using(new StubLlm(["Alpha", "Beta", "Gamma"])));
    const names = (await db.query("select name from products where run_id=$1", [id])).map((p) => p.name);
    expect(names).toContain("Delta lamp"); expect(names).toContain("Epsilon band"); expect(names).toHaveLength(3);
    const loser = (await db.query("select report from products where run_id=$1 and name in ('Alpha mat','Beta roller','Gamma pillow')", [id]))[0].report as ProductReport;
    expect(loser.financials.model.base.unit.contribution).toBeLessThan(0); expect(loser.conclusion.verdict).not.toBe("enter");
  });
  it("resumes after a failure without repeating finished work", async () => {
    const id = await add({ kind: "direct", query: "acupressure mat", profile: DEFAULT_PROFILE }), llm = new StubLlm(); llm.failOnce.add("ratings");
    await runNext("w", using(llm)); expect(await run(id)).toMatchObject({ status: "queued", attempts: 1 });
    expect(await runNext("w", using(llm))).toBe(false); // backs off first
    await db.query("update research_runs set available_at=now()"); await runNext("w", using(llm));
    expect((await run(id)).status).toBe("completed"); expect(llm.calls.filter((c) => c.startsWith("research plan"))).toHaveLength(1);
    expect(await db.query("select 1 from products where run_id=$1", [id])).toHaveLength(1);
  });
  it("fails clearly on permanent errors", async () => {
    const id = await add(discovery); await runNext("w", async () => { throw new PermanentError("No key"); });
    expect(await run(id)).toMatchObject({ status: "failed", error: "No key" });
  });
  it("stops at the cost limit", async () => {
    process.env.MAX_RUN_COST_USD = "1"; const id = await add(discovery);
    await runNext("w", async (onUsage) => { const llm = new StubLlm(), g = llm.generate.bind(llm); llm.generate = async (r) => { onUsage({ inputTokens: 1, outputTokens: 1, searches: 0, calls: 1, costUsd: 0.4 }); return g(r); }; return stubDeps(llm); });
    delete process.env.MAX_RUN_COST_USD; expect((await run(id)).error).toMatch(/cost limit/); expect((await run(id)).status).toBe("failed");
  });
  it("answers a follow-up question on a saved product", async () => {
    const id = await add({ kind: "direct", query: "acupressure mat", profile: DEFAULT_PROFILE }); await runNext("w", using(new StubLlm()));
    const [p] = await db.query("select id from products where run_id=$1", [id]); const f = await add({ kind: "followup", productId: p.id, question: "What are return rates?" }, "extended", p.id);
    await runNext("w", using(new StubLlm())); expect((await run(f)).status).toBe("completed");
    const [a] = await db.query("select answer from followups where product_id=$1", [p.id]); expect(a.answer.claims.length).toBeGreaterThan(0); expect(a.answer.facts.length).toBeGreaterThan(0);
  });
  it("two workers never take the same job", async () => {
    await add(discovery, "basic"); const r = await Promise.all([runNext("a", using(new StubLlm())), runNext("b", using(new StubLlm()))]); expect(r.filter(Boolean)).toHaveLength(1);
  });
});
