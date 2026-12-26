import { createHash } from "node:crypto";
import { getDb, json } from "../db";

/** Shared research cache: search responses and page texts. Keyed by a hash so queries are not stored in clear. */
export async function cached<T>(kind: string, key: string, ttlHours: number, make: () => Promise<T>): Promise<T> {
  const db = await getDb(), id = `${kind}:${createHash("sha256").update(key).digest("hex")}`;
  const [hit] = await db.query("select value from cache where key=$1 and expires_at>now()", [id]);
  if (hit) return hit.value.v as T;
  const v = await make();
  await db.query("insert into cache(key,value,expires_at) values($1,$2::jsonb,now()+make_interval(hours=>$3::int)) on conflict(key) do update set value=excluded.value,expires_at=excluded.expires_at", [id, json({ v }).replace(/\\u0000/g, ""), ttlHours]);
  return v;
}
