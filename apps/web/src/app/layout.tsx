import type { Metadata } from "next";
import Script from "next/script";
import { JetBrains_Mono, Plus_Jakarta_Sans } from "next/font/google";
import "./globals.css";
import { Providers } from "./providers";
import { TelegramMiniAppInit } from "@/components/TelegramMiniAppInit";

const plusJakarta = Plus_Jakarta_Sans({
  subsets: ["latin"],
  variable: "--font-plus-jakarta",
  weight: ["400", "500", "600", "700"],
  display: "swap",
});

const jetbrainsMono = JetBrains_Mono({
  subsets: ["latin"],
  variable: "--font-jetbrains-mono",
  weight: ["400", "500", "600"],
  display: "swap",
});

export const metadata: Metadata = {
  metadataBase: new URL("https://usewrapped.vercel.app"),
  title: "Wrapped — Check before you buy. Swap and pay safely on Solana.",
  description:
    "Whether a friend drops a token in chat or you need to split a bill in local currency, Wrapped gives you straight answers without trading jargon — live in Telegram and on the web.",
  openGraph: {
    title: "Wrapped — Check before you buy. Swap and pay safely on Solana.",
    description:
      "Plain-English Solana token checks, live $100 exit tests, multi-currency /pay links, and weekly /wrapped cards — live in Telegram and on the web.",
    url: "https://usewrapped.vercel.app",
    siteName: "Wrapped",
    type: "website",
    images: [
      {
        url: "/og-banner.png",
        width: 1500,
        height: 500,
        alt: "Wrapped — Check before you buy. Swap and pay safely on Solana.",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: "Wrapped — Check before you buy. Swap and pay safely on Solana.",
    description:
      "Whether a friend drops a token in chat or you need to split a bill in local currency, Wrapped gives you straight answers without trading jargon — live in Telegram and on the web.",
    images: ["/og-banner.png"],
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className={`${plusJakarta.variable} ${jetbrainsMono.variable}`}>
      <body className="min-h-screen bg-[#F8F7F4] text-[#141518] antialiased selection:bg-[#0F5C4D]/15 selection:text-[#0F5C4D]">
        <Script
          src="https://telegram.org/js/telegram-web-app.js"
          strategy="afterInteractive"
        />
        <TelegramMiniAppInit />
        <Providers>{children}</Providers>
      </body>
    </html>
  );
}
