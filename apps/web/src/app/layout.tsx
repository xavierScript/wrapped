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
  title: "Wrapped — Ask, check, and act on Solana without leaving your chat",
  description:
    "Paste a token address, send a voice note, or share a chart screenshot in Telegram or on the web. Check live Solana data, track group memory and liquidity alerts, and swap safely with your own wallet.",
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
