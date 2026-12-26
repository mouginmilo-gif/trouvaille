"use client";
export default function ErrorPage({ reset }: { reset: () => void }) { return <main className="mx-auto max-w-md px-5 py-24"><h1 className="text-[28px]">Something went wrong</h1><p className="mt-2">Your research is saved. Try loading the page again.</p><button onClick={reset} className="mt-6 rounded-[10px] bg-ink px-4 py-2 font-semibold text-white">Try again</button></main>; }
