"use client";

import Link from "next/link";
import type { ReactNode } from "react";
import { WalletConnectButton } from "./WalletConnectButton";

export function AppShell({ children }: { children: ReactNode }) {
  return (
    <div className="mx-auto flex min-h-screen max-w-5xl flex-col justify-between px-6 py-8">
      <div>
        <header className="flex flex-wrap items-center justify-between gap-4 border-b border-white/10 pb-5">
          <div className="flex items-center gap-6">
            <Link href="/" className="flex items-center gap-2.5">
              <span className="inline-flex h-7 w-7 items-center justify-center rounded-lg bg-emerald-500/20 text-sm font-bold text-emerald-400 ring-1 ring-emerald-500/40">
                W
              </span>
              <span className="text-lg font-bold tracking-tight text-white">Wrapped</span>
            </Link>
            <nav className="flex items-center gap-4 text-sm text-zinc-400">
              <Link href="/" className="transition hover:text-white">
                Home
              </Link>
              <Link
                href="/token/JUPyiwrYJFskUPiHa7hkeR8VUtAeFoSYbKedZNsDvCN"
                className="transition hover:text-white"
              >
                Sample Token
              </Link>
              <Link href="/wallet" className="transition hover:text-white">
                Wallet PnL
              </Link>
            </nav>
          </div>
          <WalletConnectButton />
        </header>

        <main className="py-8">{children}</main>
      </div>

      <footer className="flex flex-wrap items-center justify-between gap-4 border-t border-white/10 pt-5 text-xs text-zinc-500">
        <span>Wrapped · Non-custodial Solana × CoinGecko Companion</span>
        <a
          href="https://www.coingecko.com/en/api"
          target="_blank"
          rel="noreferrer"
          className="text-zinc-300 underline decoration-emerald-500/50 underline-offset-4 hover:text-emerald-300"
        >
          Market &amp; onchain data by CoinGecko
        </a>
      </footer>
    </div>
  );
}
