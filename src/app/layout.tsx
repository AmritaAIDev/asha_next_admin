import type { Metadata } from "next";
import { Playfair_Display, Roboto } from "next/font/google";
import { Suspense } from "react";
import { AppProviders } from "@/lib/session";
import "./globals.css";

const playfair = Playfair_Display({ subsets: ["latin"], weight: ["600", "700"], variable: "--font-playfair" });
const roboto = Roboto({ subsets: ["latin"], weight: ["400", "500", "700"], variable: "--font-roboto" });

export const metadata: Metadata = {
  title: { default: "ASHA – Your calm companion for life’s challenges", template: "%s | ASHA" },
  description: "ASHA is an AI-powered support system for adolescents and young adults.",
  icons: { icon: "/favicon.png" },
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={`${playfair.variable} ${roboto.variable}`}>
      <body>
        <AppProviders>
          <Suspense fallback={<div className="center">Loading…</div>}>{children}</Suspense>
        </AppProviders>
      </body>
    </html>
  );
}
