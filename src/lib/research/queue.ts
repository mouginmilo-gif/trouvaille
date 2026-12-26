import { randomUUID } from "node:crypto";
import { getDb } from "../db";
import { env } from "../env";
import { log } from "../log";
import { Engine, type EngineDeps, type RunRow } from "./engine";
import { ClaudeLlm, PermanentError, type Usage } from "./llm";
import { dataProviders, ecbRates } from "./providers/data";
import { searchProvider } from "./providers/search";

const MAX_ATTEMPTS = 3, LEASE_SECONDS = 120;
class Lost extends Error {}

export type DepsFactory = (onUsage: (u: Usage) => void, signal: AbortSignal) => Promise<EngineDeps>;
const liveDeps: DepsFactory = async (onUsage, signal) => { const llm = new ClaudeLlm(onUsage, signal); return { llm, search: searchProvider(llm), data: dataProviders, fx: await ecbRates() }; };

/** Takes one job, runs it, and records the outcome. Returns false when there was nothing to do. */
export async function runNext(workerId: string, makeDeps: DepsFactory = liveDeps): Promise<boolean> {
  const db = await getDb();
  const [run] = await db.query(`update research_runs set status='running', worker_id=$1, attempts=attempts+1, started_at=coalesce(started_at,now()), lease_until=now()+make_interval(secs=>$2::int)
    where id=(select id from research_runs where (status='queued' and available_at<=now()) or (status='running' and lease_until<now()) order by created_at limit 1 for update skip locked) returning *`, [workerId, LEASE_SECONDS]);
  if (!run) return false;
  const finish = (status: string, error: string | null) => db.query("update research_runs set status=$3, error=$4, finished_at=now(), lease_until=null where id=$1 and worker_id=$2 and status='running'", [run.id, workerId, status, error]);
  if (run.attempts > MAX_ATTEMPTS) { await finish("failed", "Research stopped after repeated interruptions."); return true; }

  const abort = new AbortController(), rlog = log.child({ run: run.id });
  let cost = Number(run.cost_usd), usage: Usage = { inputTokens: 0, outputTokens: 0, searches: 0, calls: 0, costUsd: 0, ...run.usage };
  const save = () => db.query("update research_runs set cost_usd=$2, usage=$3::jsonb where id=$1", [run.id, cost, JSON.stringify(usage)]);
  const onUsage = (u: Usage) => {
    cost += u.costUsd;
    usage = { inputTokens: usage.inputTokens + u.inputTokens, outputTokens: usage.outputTokens + u.outputTokens, searches: usage.searches + u.searches, calls: usage.calls + u.calls, costUsd: cost };
    void save().catch(() => {});
    if (cost > env.maxRunCostUsd) abort.abort(new PermanentError(`This run reached its cost limit of $${env.maxRunCostUsd}.`));
  };
  // Renews the lease; if the row is no longer ours the user cancelled, or another worker took over.
  const beat = setInterval(async () => {
    try { const ok = await db.query("update research_runs set lease_until=now()+make_interval(secs=>$3::int) where id=$1 and worker_id=$2 and status='running' returning id", [run.id, workerId, LEASE_SECONDS]); if (!ok.length) abort.abort(new Lost()); }
    catch (e) { rlog.warn({ err: (e as Error).message }, "lease renewal failed"); }
  }, 5_000);

  try {
    rlog.info({ kind: run.kind, attempt: run.attempts }, "research started");
    const deps = await makeDeps(onUsage, abort.signal);
    await new Engine(run as RunRow, deps, () => { if (abort.signal.aborted) throw abort.signal.reason; }).execute();
    await save(); await finish("completed", null);
    rlog.info({ cost, usage }, "research completed");
  } catch (raw) {
    const e = (abort.signal.aborted ? abort.signal.reason : raw) as Error;
    if (e instanceof Lost) { rlog.info("research cancelled"); return true; }
    rlog.error({ err: e.message, stack: e.stack }, "research failed");
    await save();
    if (e instanceof PermanentError) await finish("failed", e.message);
    else if (run.attempts >= MAX_ATTEMPTS) await finish("failed", "The research could not be completed after several attempts. Start it again in a few minutes.");
    else {
      await db.query("update research_runs set status='queued', lease_until=null, available_at=now()+make_interval(secs=>$3::int) where id=$1 and worker_id=$2 and status='running'", [run.id, workerId, 20 * 2 ** run.attempts]);
      await db.query("insert into research_events(run_id,stage,type,message) values($1,$2,'info','A provider had a temporary problem. Resuming shortly from the last completed step.')", [run.id, run.stage ?? "preferences"]);
    }
  } finally { clearInterval(beat); }
  return true;
}

export function startWorkers(count = env.workerConcurrency) {
  let stopping = false;
  const loops = Array.from({ length: count }, async () => {
    const id = randomUUID();
    while (!stopping) {
      let busy = false;
      try { busy = await runNext(id); } catch (e) { log.error({ err: (e as Error).message }, "worker loop error"); }
      if (!busy) await new Promise((r) => setTimeout(r, 1500));
    }
  });
  log.info({ count }, "research workers started");
  return async () => { stopping = true; await Promise.all(loops); };
}
