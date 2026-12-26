/** Makes one small live request to each configured provider: npm run check:providers */
import { existsSync } from "node:fs";
if (existsSync(".env.local")) process.loadEnvFile(".env.local");
import { z } from "zod";
import { connect, migrate, setDb } from "../src/lib/db";
import { env, integrations } from "../src/lib/env";
import { ClaudeLlm, type Usage } from "../src/lib/research/llm";
import { dataProviders, ecbRates } from "../src/lib/research/providers/data";
import { searchProvider } from "../src/lib/research/providers/search";

let bad = 0, cost = 0;
const line = (state: "ok" | "FAILED" | "not set", name: string, note = "") => { if (state === "FAILED") bad++; console.log(`${state.padEnd(8)} ${name.padEnd(26)} ${note}`); };
const attempt = async (name: string, run: () => Promise<string>) => { try { line("ok", name, await run()); } catch (e) { line("FAILED", name, (e as Error).message.slice(0, 160)); } };

async function main() {
  const cache = await connect({}); await migrate(cache); setDb(cache); // in memory, so every check is live
  for (const i of integrations()) if (!i.configured) line(i.required ? "FAILED" : "not set", i.name, i.envVars.join(i.id === "search" ? " or " : ", "));
  const llm = new ClaudeLlm((u: Usage) => { cost += u.costUsd; });
  if (env.anthropicKey) await attempt(`Claude (${env.model})`, async () => { const r = await llm.generate({ name: "check", system: "Answer in the requested format.", prompt: "Set ok to true.", schema: z.object({ ok: z.boolean() }), effort: "low" }); return `structured output: ${r.ok}`; });
  if (integrations().find((i) => i.id === "search")!.configured) { const s = searchProvider(llm); await attempt(s.name, async () => `${(await s.search("acupressure mat price", "DE")).length} results`); }
  if (env.serpApiKey || env.dataForSeo || env.youtubeKey) for (const d of await dataProviders.fetch("acupressure mat", ["acupressure mat"], "DE")) if (!/not set/.test(d.note)) line(d.status === "unavailable" ? "FAILED" : "ok", d.name, d.note);
  await attempt("ECB exchange rates", async () => { const r = await ecbRates(); if (!r) throw new Error("unreachable; prices in other currencies will not be converted"); return `rates of ${r.date}`; });
  if (env.databaseUrl) await attempt("Database", async () => { const db = await connect({ url: env.databaseUrl! }); await db.query("select 1 from research_runs limit 1"); await db.close(); return "connected, schema present"; });
  else line("ok", "Database", `embedded, ${env.localDbDir}`);
  if (env.supabase) await attempt("Supabase Auth", async () => { const r = await fetch(`${env.supabase!.url}/auth/v1/health`, { headers: { apikey: env.supabase!.anonKey } }); if (!r.ok) throw new Error(`HTTP ${r.status}`); return "reachable"; });
  else line("ok", "Sign-in", "local accounts");
  if (cost) console.log(`\nModel usage of this check: $${cost.toFixed(4)}`);
  process.exit(bad ? 1 : 0);
}
void main();
