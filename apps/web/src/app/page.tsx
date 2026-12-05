"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { AppShell } from "@/components/AppShell";

const QUICK_TOKENS = [
  { symbol: "JUP", address: "JUPyiwrYJFskUPiHa7hkeR8VUtAeFoSYbKedZNsDvCN" },
  { symbol: "BONK", address: "DezXAZ8z7PnrnRJjz3wXBoRgixCa6xjnB7YaB1pPB263" },
  { symbol: "WIF", address: "EKpQGSJtjMFqKZ9KQanSqYXRcF8fBopzLHYxdM65zcjm" },
  { symbol: "PYTH", address: "HZ1JovNiVvGrGNiiYvEozEVgZ58xaU3RKwX8eACQBCt3" },
];

export default function HomePage() {
  const router = useRouter();
  const [address, setAddress] = useState("");

  function handleInspect(e: React.FormEvent) {
    e.preventDefault();
    const cleaned = address.trim();
    if (!cleaned) return;
    router.push(`/token/${encodeURIComponent(cleaned)}`);
  }

  return (
    <AppShell>
      <div className="space-y-10">
        <section className="rounded-3xl border border-white/10 bg-gradient-to-br from-emerald-500/[0.08] via-white/[0.02] to-transparent p-8">
          <span className="inline-flex items-center gap-2 rounded-full border border-emerald-500/30 bg-emerald-500/10 px-3 py-1 text-xs font-medium text-emerald-300">
            Solana × CoinGecko Consumer Companion
          </span>
          <h1 className="mt-4 text-3xl font-bold tracking-tight text-white sm:text-4xl">
            Crypto intelligence, right where conversations happen.
          </h1>
          <p className="mt-3 max-w-2xl text-sm leading-relaxed text-zinc-400">
            Wrapped lives inside your Telegram groups to run plain-English pre-swap safety checks,
            remember past community research, stream live liquidity alerts, and prepare
            non-custodial Solana swaps via Jupiter V2.
          </p>

          <form onSubmit={handleInspect} className="mt-6 flex flex-col gap-3 sm:flex-row">
            <input
              type="text"
              value={address}
              onChange={(e) => setAddress(e.target.value)}
              placeholder="Paste any Solana token mint address…"
              className="flex-1 rounded-xl border border-white/15 bg-black/40 px-4 py-3 font-mono text-xs text-white placeholder:text-zinc-500 focus:border-emerald-400 focus:outline-none"
            />
            <button
              type="submit"
              className="rounded-xl bg-emerald-500 px-5 py-3 text-sm font-semibold text-zinc-950 transition hover:bg-emerald-400"
            >
              Inspect Token →
            </button>
          </form>

          <div className="mt-4 flex flex-wrap items-center gap-2 text-xs text-zinc-400">
            <span>Try quick tokens:</span>
            {QUICK_TOKENS.map((t) => (
              <Link
                key={t.symbol}
                href={`/token/${t.address}`}
                className="rounded-lg border border-white/10 bg-white/[0.04] px-2.5 py-1 font-medium text-zinc-200 transition hover:border-emerald-500/40 hover:text-emerald-300"
              >
                ${t.symbol}
              </Link>
            ))}
          </div>
        </section>

        <section className="grid gap-5 md:grid-cols-3">
          <div className="rounded-2xl border border-white/10 bg-white/[0.03] p-5">
            <p className="text-xs font-semibold uppercase tracking-wider text-emerald-400">
              4-Role Investigation
            </p>
            <h2 className="mt-2 text-base font-semibold text-white">Plain-English Risk Verdicts</h2>
            <p className="mt-2 text-xs leading-relaxed text-zinc-400">
              Combines CoinGecko Market, Pool Liquidity, Top Holder PnL, and Skeptic red-flag checks
              into beginner-friendly answers without jargon.
            </p>
          </div>

          <div className="rounded-2xl border border-white/10 bg-white/[0.03] p-5">
            <p className="text-xs font-semibold uppercase tracking-wider text-emerald-400">
              Memory + Live Alerts
            </p>
            <h2 className="mt-2 text-base font-semibold text-white">Tracks What Changed</h2>
            <p className="mt-2 text-xs leading-relaxed text-zinc-400">
              Remembers previous group checks per chat and streams CoinGecko WebSocket G1 alerts
              when watched pool liquidity drops or price spikes.
            </p>
          </div>

          <div className="rounded-2xl border border-white/10 bg-white/[0.03] p-5">
            <p className="text-xs font-semibold uppercase tracking-wider text-emerald-400">
              Non-Custodial Solana
            </p>
            <h2 className="mt-2 text-base font-semibold text-white">Simulate or Sign Swaps</h2>
            <p className="mt-2 text-xs leading-relaxed text-zinc-400">
              Review live Jupiter Swap V2 routes, run a zero-cost dry-run simulation, or sign
              directly with Phantom or Solflare via Wallet Standard.
            </p>
          </div>
        </section>
      </div>
    </AppShell>
  );
}
