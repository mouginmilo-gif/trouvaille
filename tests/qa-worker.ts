/** QA only: runs queued jobs with the test stand-ins against DATABASE_URL, slowly enough to watch. Refuses non-local databases. */
import { runNext } from "@/lib/research/queue";
import { StubLlm, stubDeps } from "./stub";
if (!/@(localhost|127\.0\.0\.1)[:/]/.test(process.env.DATABASE_URL ?? "")) throw new Error("Local databases only");
const delay = Number(process.env.QA_DELAY ?? 60);
(async () => { for (;;) { const llm = new StubLlm(), g = llm.generate.bind(llm); llm.generate = async (r) => { await new Promise((ok) => setTimeout(ok, delay)); return g(r); }; if (!(await runNext("qa", async () => stubDeps(llm)))) await new Promise((r) => setTimeout(r, 300)); } })();
