import Link from "next/link";
import { Report } from "@/components/report";
import { PrintButton } from "@/components/actions";
import { btn, Footer, Header } from "@/components/ui";
import { EXAMPLE } from "@/content/example";

export const metadata = { title: "Example report: acupressure mat" };
export default function Example() {
  return <><Header marketing /><main><div className="no-print border-b border-line bg-accent-soft"><p className="wrap py-3 text-[15px] text-ink">Example report on real data, researched by hand on 26 December 2026 through search excerpts. Prices may have changed since.</p></div>
    <Report r={{ ...EXAMPLE, locked: [] }} actions={<><Link href="/start?mode=direct" className={btn("primary")}>Research your own product</Link><PrintButton /></>} /></main><Footer /></>;
}
