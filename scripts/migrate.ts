import { existsSync } from "node:fs";
if (existsSync(".env.local")) process.loadEnvFile(".env.local");
import { connect, migrate } from "../src/lib/db";
import { env } from "../src/lib/env";

async function main() {
const db = await connect(env.databaseUrl ? { url: env.databaseUrl } : { dir: env.localDbDir });
await migrate(db);
console.log(`Migrations applied to ${env.databaseUrl ? "DATABASE_URL" : env.localDbDir}`);
await db.close();
}
void main();
