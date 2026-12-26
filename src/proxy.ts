import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";

/** Refreshes the Supabase session cookie. Does nothing when local accounts are used. */
export async function proxy(req: NextRequest) {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL, key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  let res = NextResponse.next({ request: req });
  if (!url || !key) return res;
  const client = createServerClient(url, key, { cookies: { getAll: () => req.cookies.getAll(), setAll: (list) => {
    for (const c of list) req.cookies.set(c.name, c.value);
    res = NextResponse.next({ request: req });
    for (const c of list) res.cookies.set(c.name, c.value, c.options);
  } } });
  await client.auth.getUser();
  return res;
}
export const config = { matcher: ["/((?!_next/|favicon|icon).*)"] };
