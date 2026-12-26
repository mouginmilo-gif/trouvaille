import { existsSync } from "node:fs";
if (existsSync(".env.local")) process.loadEnvFile(".env.local");
import { env } from "./src/lib/env";
import { startWorkers } from "./src/lib/research/queue";

if (!env.databaseUrl) { console.error("The standalone worker needs DATABASE_URL. Without it, jobs run inside the web process."); process.exit(1); }
const stop = startWorkers();
// An interrupted run is picked up by another worker once its lease expires and resumes from its last checkpoint.
for (const s of ["SIGTERM", "SIGINT"] as const) process.on(s, () => { void stop(); setTimeout(() => process.exit(0), 5000); });
