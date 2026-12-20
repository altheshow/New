import type { Metadata } from "next";
import { Cormorant_Garamond, Inter } from "next/font/google";
import SiteFooter from "@/components/SiteFooter";
import SiteHeader from "@/components/SiteHeader";
import { HOUSE_NAME, HOUSE_TAGLINE } from "@/lib/site";
import "./globals.css";

const display = Cormorant_Garamond({
  subsets: ["latin"],
  weight: ["600", "700"],
  variable: "--font-display",
});

const body = Inter({
  subsets: ["latin"],
  variable: "--font-body",
});

export const metadata: Metadata = {
  title: `${HOUSE_NAME} — ${HOUSE_TAGLINE}`,
  description:
    "A discovery-only catalog. Every listing links home to the store that sells it, with a watchman stamp dated at the last home-store check.",
  authors: [{ name: "Al Schoffer" }],
  creator: "Al Schoffer",
  publisher: "Hunters & Watchmen",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={`${display.variable} ${body.variable}`}>
      <body>
        <SiteHeader />
        <main className="wrap">{children}</main>
        <SiteFooter />
      </body>
    </html>
  );
}
