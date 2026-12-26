import Link from "next/link";
import type { ReactNode } from "react";
import { BRAND } from "@/lib/brand";
import { currentUser } from "@/lib/auth";
import { logout } from "@/app/login/actions";

const BTN = { primary: "bg-ink text-white hover:bg-[#1b2a4a]", accent: "bg-accent text-white hover:bg-[#174fb1]", quiet: "border border-line bg-white text-ink hover:border-[#c3ccda] hover:bg-mist" };
export const btn = (kind: keyof typeof BTN = "primary", size: "md" | "lg" = "md") => `inline-flex items-center justify-center gap-2 rounded-[10px] font-semibold whitespace-nowrap transition-colors disabled:opacity-50 disabled:pointer-events-none ${BTN[kind]} ${size === "lg" ? "px-6 py-3.5 text-[17px]" : "px-4 py-2 text-[15px]"}`;

export function Logo() {
  return <Link href="/" className="flex items-center gap-2 font-semibold text-ink text-[18px] tracking-tight">
    <svg width="22" height="22" viewBox="0 0 32 32" aria-hidden><rect width="32" height="32" rx="8" fill="#0b1730" /><rect x="8" y="17" width="4" height="7" rx="1" fill="#84b9f3" /><rect x="14" y="13" width="4" height="11" rx="1" fill="#84b9f3" /><rect x="20" y="8" width="4" height="16" rx="1" fill="#fff" /></svg>{BRAND.name}</Link>;
}
export async function Header({ marketing }: { marketing?: boolean }) {
  const user = await currentUser();
  const link = "hidden sm:inline rounded-md px-2 py-1 hover:text-ink";
  return <header className="no-print sticky top-0 z-30 border-b border-line bg-white/95">
    <div className="wrap flex h-16 items-center justify-between gap-4">
      <Logo />
      <nav className="flex items-center gap-1 text-[15px] text-body sm:gap-3" aria-label="Main">
        {marketing && <><a className={link} href="/#how">How it works</a><Link className={link} href="/example">Example report</Link></>}
        {user ? <><Link className="rounded-md px-2 py-1 hover:text-ink" href="/dashboard">Dashboard</Link><Link className="rounded-md px-2 py-1 hover:text-ink" href="/settings">Settings</Link>
          <form action={logout}><button className={link}>Sign out</button></form><Link href="/start" className={`${btn("primary")} max-sm:hidden`}>New research</Link></>
          : <><Link className="rounded-md px-2 py-1 hover:text-ink" href="/login">Sign in</Link><Link href="/start" className={`${btn("primary")} max-sm:hidden`}>Find my 3 products</Link></>}
      </nav>
    </div>
  </header>;
}
export function Footer() {
  return <footer className="no-print mt-24 border-t border-line bg-mist"><div className="wrap flex flex-col gap-6 py-10 text-[15px] text-muted sm:flex-row sm:justify-between">
    <div className="max-w-sm"><Logo /><p className="mt-3">Research to support your decision, not financial or legal advice. Projections depend on the assumptions shown in each report.</p></div>
    <nav className="grid grid-cols-2 gap-x-12 gap-y-2 self-start" aria-label="Footer"><a href="/#how" className="hover:text-ink">How it works</a><a href="/#method" className="hover:text-ink">Methodology</a><Link href="/example" className="hover:text-ink">Example report</Link><a href="/#faq" className="hover:text-ink">Questions</a><Link href="/start" className="hover:text-ink">Find products</Link><Link href="/start?mode=direct" className="hover:text-ink">Research one product</Link></nav>
  </div></footer>;
}
export function Page({ children, title, lead, actions }: { children: ReactNode; title: string; lead?: ReactNode; actions?: ReactNode }) {
  return <><Header /><main className="wrap py-10 sm:py-14"><div className="flex flex-wrap items-end justify-between gap-4"><div className="max-w-2xl"><h1 className="text-[32px]">{title}</h1>{lead && <p className="mt-2">{lead}</p>}</div>{actions}</div>{children}</main><Footer /></>;
}
