import { readdir, readFile, mkdir } from "node:fs/promises";
import path from "node:path";
import { env } from "./env";

type Row = Record<string, any>;
export interface Db {
  query<T extends Row = Row>(text: string, params?: unknown[]): Promise<T[]>;
  exec(sql: string): Promise<void>;
  close(): Promise<void>;
}

/** One SQL dialect, two hosts: Supabase/Postgres in production, embedded Postgres (PGlite) locally. */
export async function connect(target: { url?: string; dir?: string }): Promise<Db> {
  if (target.url) {
    const { default: pg } = await import("pg");
    const pool = new pg.Pool({ connectionString: target.url, max: 10 });
    pool.on("error", () => {}); // idle connection dropped; the pool reconnects
    return {
      query: async (t, p) => (await pool.query(t, p as any[])).rows as any,
      exec: async (sql) => { await pool.query(sql); },
      close: () => pool.end(),
    };
  }
  const { PGlite } = await import("@electric-sql/pglite");
  if (target.dir) await mkdir(path.dirname(target.dir), { recursive: true });
  const lite = new PGlite(target.dir);
  await lite.waitReady;
  return {
    query: async (t, p) => (await lite.query(t, p as any[])).rows as any,
    exec: async (sql) => { await lite.exec(sql); },
    close: () => lite.close(),
  };
}

export async function migrate(db: Db, dir = path.join(process.cwd(), "supabase", "migrations")) {
  await db.exec("create table if not exists schema_migrations (name text primary key, applied_at timestamptz default now()); alter table schema_migrations enable row level security;");
  const done = new Set((await db.query("select name from schema_migrations")).map((r) => r.name));
  for (const name of (await readdir(/*turbopackIgnore: true*/ dir)).filter((f) => f.endsWith(".sql")).sort()) {
    if (done.has(name)) continue;
    const sql = await readFile(path.join(/*turbopackIgnore: true*/ dir, name), "utf8");
    await db.exec(`begin; ${sql}; insert into schema_migrations(name) values ('${name.replace(/'/g, "''")}'); commit;`);
  }
}

const g = globalThis as { __db?: Promise<Db> };
export function getDb(): Promise<Db> {
  return (g.__db ??= (async () => {
    // Against a real database, migrations are an explicit deploy step (`npm run migrate`).
    if (env.databaseUrl) return connect({ url: env.databaseUrl });
    const db = await connect({ dir: env.localDbDir });
    await migrate(db);
    return db;
  })().catch((e) => { g.__db = undefined; throw e; }));
}
export function setDb(db: Db) { g.__db = Promise.resolve(db); }
export const json = (v: unknown) => JSON.stringify(v);
