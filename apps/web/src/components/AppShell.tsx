"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import type { ReactNode } from "react";
import { MessageCircle } from "lucide-react";
import { WalletConnectButton } from "./WalletConnectButton";

function WrappedBrandMark() {
  return (
    <svg
      width="26"
      height="26"
      viewBox="0 0 28 28"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden="true"
    >
      {/* Layered conversation + protective shield ribbon */}
      <rect x="2" y="3" width="24" height="22" rx="7" fill="#0F5C4D" />
      <path
        d="M8 10.5C8 9.67157 8.67157 9 9.5 9H18.5C19.3284 9 20 9.67157 20 10.5V15C20 15.8284 19.3284 16.5 18.5 16.5H13.4L10.2 19.3C9.68 19.75 8.88 19.38 8.88 18.7V16.5H9.5C8.67157 16.5 8 15.8284 8 15V10.5Z"
        stroke="#F8F7F4"
        strokeWidth="1.75"
        strokeLinejoin="round"
      />
      <path
        d="M11.75 12.8L13.35 14.35L16.5 11.2"
        stroke="#A7F3D0"
        strokeWidth="1.75"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

export function AppShell({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const isInspect = pathname === "/" || pathname.startsWith("/token") || pathname.startsWith("/swap");
  const isWallet = pathname.startsWith("/wallet");

  return (
    <div className="flex min-h-screen flex-col bg-[#F8F7F4] text-[#141518]">
      <header className="sticky top-0 z-40 border-b border-[#E7E5DE] bg-[#F8F7F4]/90 backdrop-blur-md">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-4 px-4 sm:px-6">
          <div className="flex items-center gap-6 sm:gap-8">
            <Link href="/" className="flex items-center gap-2.5">
              <WrappedBrandMark />
              <span className="text-[17px] font-bold tracking-[-0.025em] text-[#141518]">
                Wrapped
              </span>
            </Link>

            <nav className="flex items-center gap-1 sm:gap-2" aria-label="Primary">
              <Link
                href="/"
                className={`rounded-lg px-3 py-1.5 text-sm font-medium transition ${
                  isInspect
                    ? "bg-white text-[#141518] shadow-[0_1px_2px_rgba(20,21,24,0.05)] ring-1 ring-[#E7E5DE]"
                    : "text-[#575A63] hover:text-[#141518]"
                }`}
              >
                Inspect
              </Link>
              <Link
                href="/wallet"
                className={`rounded-lg px-3 py-1.5 text-sm font-medium transition ${
                  isWallet
                    ? "bg-white text-[#141518] shadow-[0_1px_2px_rgba(20,21,24,0.05)] ring-1 ring-[#E7E5DE]"
                    : "text-[#575A63] hover:text-[#141518]"
                }`}
              >
                Wallet
              </Link>
            </nav>
          </div>

          <div className="flex items-center gap-2.5">
            <span className="hidden items-center gap-1.5 rounded-lg border border-[#E7E5DE] bg-[#F1EFEA] px-2.5 py-1.5 text-xs font-medium text-[#575A63] md:inline-flex">
              <MessageCircle className="h-3.5 w-3.5 text-[#0F5C4D]" strokeWidth={1.6} />
              <span>Telegram Companion</span>
            </span>
            <WalletConnectButton />
          </div>
        </div>
      </header>

      <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-8 sm:px-6 sm:py-10">
        {children}
      </main>

      <footer className="border-t border-[#E7E5DE] bg-[#F8F7F4]">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-4 px-4 py-6 text-xs text-[#878A94] sm:px-6">
          <div className="flex flex-wrap items-center gap-2">
            <span className="font-medium text-[#575A63]">Wrapped</span>
            <span>·</span>
            <span>Non-custodial Solana companion · Risk checks are informational, not financial advice.</span>
          </div>
          <a
            href="https://www.coingecko.com/en/api"
            target="_blank"
            rel="noreferrer"
            className="font-medium text-[#575A63] underline decoration-[#D6D3C9] underline-offset-4 transition hover:text-[#0F5C4D] hover:decoration-[#0F5C4D]"
          >
            Data powered by CoinGecko
          </a>
        </div>
      </footer>
    </div>
  );
}
