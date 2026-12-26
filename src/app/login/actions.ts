"use server";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { z } from "zod";
import { allow, signIn, signOut, signUp } from "@/lib/auth";

export type LoginState = { error?: string; notice?: string; email?: string };
/** Only paths on this site are allowed as a destination after sign-in. */
const safe = (next: unknown) => (typeof next === "string" && /^\/(?![/\\])/.test(next) ? next : "/dashboard");

export async function login(_: LoginState, form: FormData): Promise<LoginState> {
  const email = String(form.get("email") ?? "").trim().toLowerCase(), password = String(form.get("password") ?? ""), creating = form.get("mode") === "signup";
  if (!z.email().safeParse(email).success) return { error: "Enter a valid email address.", email };
  if (password.length < 10 && creating) return { error: "Use at least 10 characters for your password.", email };
  if (password.length > 200) return { error: "That password is too long.", email };
  const ip = (await headers()).get("x-forwarded-for")?.split(",")[0].trim() ?? "local";
  if (!(await allow(`login:${email}`, 10, 900)) || !(await allow(`login-ip:${ip}`, 40, 900))) return { error: "Too many attempts. Wait 15 minutes and try again.", email };
  const r = creating ? await signUp(email, password) : await signIn(email, password);
  if (r.error) return { error: r.error, email };
  if ("confirm" in r && r.confirm) return { notice: `We sent a link to ${email}. Open it to finish creating your account.`, email };
  redirect(safe(form.get("next")));
}
export async function logout() { await signOut(); redirect("/"); }
