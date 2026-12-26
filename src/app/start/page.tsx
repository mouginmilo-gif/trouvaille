import { currentUser } from "@/lib/auth";
import { engineReady } from "@/lib/env";
import { Logo } from "@/components/ui";
import { DEFAULT_PROFILE } from "@/lib/research/profile";
import { Questionnaire } from "./questionnaire";

export const metadata = { title: "New research" };
export default async function Start({ searchParams }: { searchParams: Promise<{ mode?: string; resume?: string }> }) {
  const q = await searchParams, user = await currentUser();
  return <main className="mx-auto flex min-h-dvh max-w-[680px] flex-col px-5 py-7">
    <Logo />
    <Questionnaire direct={q.mode === "direct"} resume={!!q.resume} signedIn={!!user} ready={engineReady()} initial={user?.preferences.profile ?? DEFAULT_PROFILE} returning={!!user?.preferences.profile} />
  </main>;
}
