"use client";
import { useActionState, useState } from "react";
import { login, type LoginState } from "./actions";

export function LoginForm({ next, signup }: { next: string; signup: boolean }) {
  const [creating, setCreating] = useState(signup), [state, action, busy] = useActionState<LoginState, FormData>(login, {});
  const field = "mt-1.5 w-full rounded-[10px] border border-[#c3ccda] bg-white px-3.5 py-2.5 text-ink";
  if (state.notice) return <p role="status" className="mt-8 rounded-[10px] bg-good-soft p-4 text-good">{state.notice}</p>;
  return <>
    <h1 className="text-[30px]">{creating ? "Create your account" : "Sign in"}</h1>
    <p className="mt-2">{creating ? "Your research and reports are saved to your account." : "Open your reports and start new research."}</p>
    <form action={action} className="mt-7 space-y-4">
      <input type="hidden" name="next" value={next} /><input type="hidden" name="mode" value={creating ? "signup" : "signin"} />
      <label className="block text-[15px] font-medium text-ink">Email<input className={field} name="email" type="email" autoComplete="email" required defaultValue={state.email} /></label>
      <label className="block text-[15px] font-medium text-ink">Password<input className={field} name="password" type="password" autoComplete={creating ? "new-password" : "current-password"} minLength={creating ? 10 : undefined} required />{creating && <span className="mt-1 block text-[14px] font-normal text-muted">At least 10 characters</span>}</label>
      {state.error && <p role="alert" className="rounded-[10px] bg-bad-soft px-3.5 py-2.5 text-[15px] text-bad">{state.error}</p>}
      <button disabled={busy} className="w-full rounded-[10px] bg-ink py-3 font-semibold text-white hover:bg-[#1b2a4a] disabled:opacity-60">{busy ? "One moment…" : creating ? "Create account" : "Sign in"}</button>
    </form>
    <p className="mt-6 text-[15px]">{creating ? "Already have an account?" : "New here?"} <button className="font-semibold text-accent underline underline-offset-3" onClick={() => setCreating(!creating)}>{creating ? "Sign in" : "Create an account"}</button></p>
  </>;
}
