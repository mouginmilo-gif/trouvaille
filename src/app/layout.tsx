import type { Metadata } from "next";
import "./globals.css";
import { BRAND } from "@/lib/brand";
import { env } from "@/lib/env";

export const metadata: Metadata = {
  metadataBase: new URL(env.appUrl),
  title: { default: `${BRAND.name}: ${BRAND.tagline}`, template: `%s · ${BRAND.name}` },
  description: "AI-powered market intelligence that identifies the three best product opportunities based on your budget, goals and market.",
};
export default function RootLayout({ children }: { children: React.ReactNode }) {
  return <html lang="en"><body>{children}</body></html>;
}
