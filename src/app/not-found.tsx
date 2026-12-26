import Link from "next/link";
import { Page } from "@/components/ui";
export default function NotFound() { return <Page title="Page not found" lead="The link may be old, or the report belongs to another account."><Link className="mt-6 inline-block font-semibold text-accent underline underline-offset-3" href="/dashboard">Open dashboard</Link></Page>; }
