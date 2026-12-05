import type { Metadata } from "next";
import "./globals.css";
import { Providers } from "./providers";

export const metadata: Metadata = {
  title: "Wrapped — Conversational Crypto Intelligence for Solana",
  description:
    "Inspect Solana tokens, compare liquidity, track watchlists, and simulate or execute Jupiter swaps right from your Telegram conversations.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body className="min-h-screen antialiased">
        <Providers>{children}</Providers>
      </body>
    </html>
  );
}
