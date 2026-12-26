import { redirect } from "next/navigation";
import { currentUser } from "@/lib/auth";
import { Logo } from "@/components/ui";
import { LoginForm } from "./form";

export const metadata = { title: "Sign in" };
export default async function Login({ searchParams }: { searchParams: Promise<{ next?: string; new?: string }> }) {
  const q = await searchParams, next = q.next && /^\/(?![/\\])/.test(q.next) ? q.next : "/dashboard";
  if (await currentUser()) redirect(next);
  return <main className="mx-auto max-w-[400px] px-5 py-14"><Logo /><div className="mt-12"><LoginForm next={next} signup={!!q.new} /></div></main>;
}
