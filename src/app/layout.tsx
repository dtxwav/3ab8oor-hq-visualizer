import type { Metadata } from "next";
import { Geist_Mono, Newsreader, Syne } from "next/font/google";
import "./globals.css";

const syne = Syne({
  variable: "--font-hq-display",
  subsets: ["latin"],
  weight: ["500", "600", "700", "800"],
});

const newsreader = Newsreader({
  variable: "--font-hq-sans",
  subsets: ["latin"],
  weight: ["400", "500", "600"],
  style: ["normal", "italic"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "3ab8oor — عبقور",
  description:
    "Search, browse, mind-map, and talk to HQ — RAWI’s personal notes and life data UI.",
  icons: {
    icon: [{ url: "/favicon.png", type: "image/png" }],
    apple: [{ url: "/apple-touch-icon.png" }],
  },
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="en"
      className={`${syne.variable} ${newsreader.variable} ${geistMono.variable} h-full antialiased`}
    >
      <body className="min-h-full flex flex-col bg-[var(--hq-ink)] text-[var(--hq-cream)]">
        {children}
      </body>
    </html>
  );
}
