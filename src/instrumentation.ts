export async function register() {
  if (process.env.NEXT_RUNTIME !== "nodejs" || process.env.NEXT_PHASE === "phase-production-build") return;
  const { env } = await import("./lib/env");
  const g = globalThis as { __workers?: unknown };
  if (env.embeddedWorker && !g.__workers) { const { startWorkers } = await import("./lib/research/queue"); g.__workers = startWorkers(); }
}
