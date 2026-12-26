import "server-only";
import { createHash, randomBytes, scrypt, timingSafeEqual } from "node:crypto";
import { promisify } from "node:util";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { createServerClient } from "@supabase/ssr";
import { cache } from "react";
import { getDb, json } from "../db";
import { env } from "../env";
import { PLANS, type Entitlements, type Plan } from "../plans";
import type { Profile } from "../research/profile";

export interface User { id: string; email: string; plan: Plan; entitlements: Entitlements; preferences: { profile?: Profile } }
const kdf = promisify(scrypt) as (p: string, s: Buffer, n: number) => Promise<Buffer>;
const COOKIE = "trouvaille_session", DAYS = 30;
const sha = (s: string) => createHash("sha256").update(s).digest("hex");

export async function supabase() {
  const jar = await cookies(), cfg = env.supabase!;
  return createServerClient(cfg.url, cfg.anonKey, { cookies: { getAll: () => jar.getAll(), setAll: (list) => { try { for (const c of list) jar.set(c.name, c.value, c.options); } catch { /* read-only during page render; the proxy refreshes the session */ } } } });
}

async function identity(): Promise<{ id: string; email: string } | null> {
  if (env.supabase) { const { data } = await (await supabase()).auth.getUser(); return data.user?.email ? { id: data.user.id, email: data.user.email } : null; }
  const token = (await cookies()).get(COOKIE)?.value;
  if (!token) return null;
  const [u] = await (await getDb()).query("select u.id, u.email from local_sessions s join local_users u on u.id=s.user_id where s.token_hash=$1 and s.expires_at>now()", [sha(token)]);
  return (u as { id: string; email: string }) ?? null;
}

export const currentUser = cache(async (): Promise<User | null> => {
  const who = await identity();
  if (!who) return null;
  const db = await getDb();
  await db.query("insert into profiles(user_id,email,plan) values($1,$2,$3) on conflict(user_id) do nothing", [who.id, who.email, env.defaultPlan]);
  const [p] = await db.query("select plan, preferences from profiles where user_id=$1", [who.id]);
  return { ...who, plan: p.plan, entitlements: PLANS[p.plan as Plan], preferences: p.preferences };
});
export async function requireUser(next: string): Promise<User> {
  return (await currentUser()) ?? redirect(`/login?next=${encodeURIComponent(next)}`);
}

export async function signUp(email: string, password: string): Promise<{ error?: string; confirm?: boolean }> {
  if (env.supabase) {
    const { data, error } = await (await supabase()).auth.signUp({ email, password, options: { emailRedirectTo: `${env.appUrl}/auth/callback` } });
    return error ? { error: error.message } : { confirm: !data.session };
  }
  const salt = randomBytes(16), hash = `${salt.toString("hex")}:${(await kdf(password, salt, 64)).toString("hex")}`;
  const [u] = await (await getDb()).query("insert into local_users(email,password_hash) values($1,$2) on conflict(email) do nothing returning id", [email, hash]);
  if (!u) return { error: "An account with this email already exists. Sign in instead." };
  await startSession(u.id);
  return {};
}
export async function signIn(email: string, password: string): Promise<{ error?: string }> {
  const wrong = { error: "Email or password is incorrect." };
  if (env.supabase) { const { error } = await (await supabase()).auth.signInWithPassword({ email, password }); return error ? { error: /confirm/i.test(error.message) ? "Confirm your email first: open the link we sent you." : wrong.error } : {}; }
  const [u] = await (await getDb()).query("select id, password_hash from local_users where email=$1", [email]);
  const [salt, hash] = (u?.password_hash ?? `${"0".repeat(32)}:${"0".repeat(128)}`).split(":");
  const got = await kdf(password, Buffer.from(salt, "hex"), 64); // always run, so timing does not reveal which emails exist
  if (!u || !timingSafeEqual(got, Buffer.from(hash, "hex"))) return wrong;
  await startSession(u.id);
  return {};
}
export async function signOut() {
  if (env.supabase) { await (await supabase()).auth.signOut(); return; }
  const jar = await cookies(), token = jar.get(COOKIE)?.value;
  if (token) await (await getDb()).query("delete from local_sessions where token_hash=$1", [sha(token)]);
  jar.delete(COOKIE);
}
async function startSession(userId: string) {
  const token = randomBytes(32).toString("base64url"), db = await getDb();
  await db.query("delete from local_sessions where expires_at<now()");
  await db.query("insert into local_sessions(token_hash,user_id,expires_at) values($1,$2,now()+make_interval(days=>$3::int))", [sha(token), userId, DAYS]);
  (await cookies()).set(COOKIE, token, { httpOnly: true, sameSite: "lax", secure: env.appUrl.startsWith("https"), path: "/", maxAge: DAYS * 86400 });
}

export async function savePreferences(userId: string, profile: Profile) {
  await (await getDb()).query("update profiles set preferences=$2::jsonb where user_id=$1", [userId, json({ profile })]);
}

/** Fixed-window limiter in Postgres, so it holds across server instances. */
export async function allow(key: string, max: number, windowSeconds: number): Promise<boolean> {
  const [r] = await (await getDb()).query(`insert into rate_limits(key,count,reset_at) values($1,1,now()+make_interval(secs=>$2::int))
    on conflict(key) do update set count=case when rate_limits.reset_at<now() then 1 else rate_limits.count+1 end, reset_at=case when rate_limits.reset_at<now() then excluded.reset_at else rate_limits.reset_at end returning count`, [key, windowSeconds]);
  return Number(r.count) <= max;
}
