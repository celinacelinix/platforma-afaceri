import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import "./globals.css";

if (process.env.AI_API_KEY || process.env.ANTHROPIC_API_KEY) {
  console.log("API AI/Anthropic conectat");
}

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "planurideafaceri.ro – Simulator pentru ideile tale",
  description: "Simulează-ți afacerea în lei: cash-flow, prag de rentabilitate, verdict și plan de afaceri.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="ro" className={`${geistSans.variable} ${geistMono.variable}`}>
      <body>{children}</body>
    </html>
  );
}
