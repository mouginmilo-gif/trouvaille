import { NextResponse } from "next/server";
import { supabase } from "@/lib/auth";
import { env } from "@/lib/env";

export async function GET(req: Request) {
  const code = new URL(req.url).searchParams.get("code");
  if (code && env.supabase) { const { error } = await (await supabase()).auth.exchangeCodeForSession(code); if (!error) return NextResponse.redirect(`${env.appUrl}/start?resume=1`); }
  return NextResponse.redirect(`${env.appUrl}/login`);
}
