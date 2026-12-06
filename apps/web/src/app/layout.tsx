import type { Metadata } from "next";
import { JetBrains_Mono, Plus_Jakarta_Sans } from "next/font/google";
import "./globals.css";
import { Providers } from "./providers";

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
  title: "Wrapped — Solana Intelligence for Everyday Conversations",
  description:
    "Plain-English Solana token risk checks, liquidity verification, wallet PnL, and non-custodial Jupiter swaps bridged directly from Telegram.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className={`${plusJakarta.variable} ${jetbrainsMono.variable}`}>
      <body className="min-h-screen bg-[#F8F7F4] text-[#141518] antialiased selection:bg-[#0F5C4D]/15 selection:text-[#0F5C4D]">
        <Providers>{children}</Providers>
      </body>
    </html>
  );
}
