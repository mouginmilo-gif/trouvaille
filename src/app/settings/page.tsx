import Link from "next/link";
import { logout } from "@/app/login/actions";
import { Tag } from "@/components/bits";
import { btn, Page } from "@/components/ui";
import { requireUser } from "@/lib/auth";
import { integrations } from "@/lib/env";
import { buildBrief } from "@/lib/research/profile";
import { usageThisMonth } from "@/lib/runs";

export const metadata = { title: "Settings" };
export default async function Settings() {
  const user = await requireUser("/settings"), used = await usageThisMonth(user.id), p = user.preferences.profile;
  return <Page title="Settings"><div className="mt-10 max-w-3xl space-y-12">
    <section><h2 className="text-[22px]">Research preferences</h2><p className="mt-1">Your last answers. They are filled in when you start new research.</p>{p ? <dl className="mt-4 divide-y divide-line border-y border-line">{buildBrief(p).text.split("\n").map((l) => { const [k, ...v] = l.split(": "); return <div key={k} className="grid gap-x-6 py-2.5 sm:grid-cols-[17rem_1fr]"><dt>{k}</dt><dd className="font-medium text-ink">{v.join(": ")}</dd></div>; })}</dl> : <p className="mt-4 text-muted">None yet.</p>}<Link className={`${btn("quiet")} mt-4`} href="/start">{p ? "Change answers" : "Answer the questions"}</Link></section>
    <section><h2 className="text-[22px]">Plan</h2><p className="mt-2"><b className="text-ink">{user.entitlements.label}</b>: {used} of {user.entitlements.runsPerMonth} research runs used this month.</p><p className="mt-1 text-muted">{user.email}</p><form action={logout} className="mt-3"><button className="text-accent underline underline-offset-3">Sign out</button></form></section>
    <section><h2 className="text-[22px]">Data sources on this server</h2><p className="mt-1">Reports state clearly when a source is not connected.</p><ul className="mt-4 divide-y divide-line border-y border-line">{integrations().map((i) => <li key={i.id} className="flex items-start justify-between gap-4 py-3"><div><b className="text-ink">{i.name}</b>{i.required && <span className="ml-2 text-[14px] text-muted">required</span>}<span className="block text-[15px]">{i.provides}</span>{!i.configured && <code className="text-[13px] break-all text-muted">{i.envVars.join(i.id === "search" ? " or " : ", ")}</code>}</div><Tag tone={i.configured ? "good" : i.required ? "bad" : "plain"}>{i.configured ? "Key set" : "Not set"}</Tag></li>)}</ul></section>
  </div></Page>;
}
