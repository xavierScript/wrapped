"use client";

import { useEffect, useState } from "react";
import { useConnectedWallet } from "@solana/kit-plugin-wallet/react";
import { solanaClient } from "@/app/providers";
import { AppShell } from "@/components/AppShell";
import { apiFetch, formatUsd, type WalletReportResponse } from "@/lib/api";

export default function WalletPnlPage() {
  const connected = useConnectedWallet(solanaClient);
  const [addressInput, setAddressInput] = useState("");
  const [report, setReport] = useState<WalletReportResponse | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function lookupWallet(addr: string) {
    const cleaned = addr.trim();
    if (!cleaned) return;
    setLoading(true);
    setError(null);
    try {
      const res = await apiFetch<WalletReportResponse>(
        `/api/wallet/${encodeURIComponent(cleaned)}`,
      );
      setReport(res);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to fetch wallet PnL");
      setReport(null);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    if (connected) {
      const addr = String(connected.account.address);
      setAddressInput(addr);
      void lookupWallet(addr);
    }
  }, [connected]);

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    void lookupWallet(addressInput);
  }

  return (
    <AppShell>
      <div className="mx-auto max-w-3xl space-y-6">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wider text-emerald-400">
            CoinGecko Onchain Wallet Intelligence
          </p>
          <h1 className="mt-1 text-2xl font-bold text-white">Solana Wallet Holdings &amp; PnL</h1>
          <p className="mt-1 text-sm text-zinc-400">
            Connect your Solana wallet above or paste any Solana address to inspect token balances,
            realized PnL, and unrealized PnL.
          </p>
        </div>

        <form onSubmit={handleSubmit} className="flex flex-col gap-3 sm:flex-row">
          <input
            type="text"
            value={addressInput}
            onChange={(e) => setAddressInput(e.target.value)}
            placeholder="Paste any Solana wallet address…"
            className="flex-1 rounded-xl border border-white/15 bg-black/40 px-4 py-3 font-mono text-xs text-white placeholder:text-zinc-500 focus:border-emerald-400 focus:outline-none"
          />
          <button
            type="submit"
            disabled={loading}
            className="rounded-xl bg-emerald-500 px-5 py-3 text-sm font-semibold text-zinc-950 transition hover:bg-emerald-400 disabled:opacity-50"
          >
            {loading ? "Checking…" : "Check Wallet"}
          </button>
        </form>

        {error && (
          <div className="rounded-xl border border-rose-500/40 bg-rose-500/10 p-4 text-sm text-rose-200">
            {error}
          </div>
        )}

        {report && (
          <>
            <section className="grid gap-4 sm:grid-cols-3">
              <div className="rounded-2xl border border-white/10 bg-white/[0.03] p-5">
                <p className="text-xs text-zinc-500">Estimated Balance</p>
                <p className="mt-1 text-xl font-bold text-white">
                  {formatUsd(report.totalBalanceUsd)}
                </p>
              </div>
              <div className="rounded-2xl border border-white/10 bg-white/[0.03] p-5">
                <p className="text-xs text-zinc-500">Realized PnL</p>
                <p
                  className={`mt-1 text-xl font-bold ${
                    (report.realizedPnlUsd ?? 0) >= 0 ? "text-emerald-400" : "text-rose-400"
                  }`}
                >
                  {formatUsd(report.realizedPnlUsd)}
                </p>
              </div>
              <div className="rounded-2xl border border-white/10 bg-white/[0.03] p-5">
                <p className="text-xs text-zinc-500">Unrealized PnL</p>
                <p
                  className={`mt-1 text-xl font-bold ${
                    (report.unrealizedPnlUsd ?? 0) >= 0 ? "text-emerald-400" : "text-rose-400"
                  }`}
                >
                  {formatUsd(report.unrealizedPnlUsd)}
                </p>
              </div>
            </section>

            <section className="rounded-2xl border border-white/10 bg-white/[0.03] p-6">
              <h2 className="text-sm font-semibold text-white">Top Token Holdings</h2>
              {report.topHoldings.length > 0 ? (
                <div className="mt-4 divide-y divide-white/5 text-sm">
                  {report.topHoldings.map((h, i) => (
                    <div key={`${h.symbol}-${i}`} className="flex items-center justify-between py-3">
                      <div>
                        <span className="font-semibold text-white">{h.symbol}</span>
                        <span className="ml-2 text-xs text-zinc-500">{h.network}</span>
                      </div>
                      <div className="text-right">
                        <p className="font-medium text-zinc-200">{formatUsd(h.valueUsd)}</p>
                        <p className="text-xs text-zinc-500">
                          {h.amount !== null
                            ? h.amount.toLocaleString("en-US", { maximumFractionDigits: 4 })
                            : "?"}{" "}
                          {h.symbol}
                        </p>
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <p className="mt-3 text-xs text-zinc-400">
                  No tracked token holdings were returned for this wallet.
                </p>
              )}

              {report.dataNotes.length > 0 && (
                <p className="mt-4 text-xs text-zinc-500">{report.dataNotes.join(" ")}</p>
              )}
            </section>
          </>
        )}
      </div>
    </AppShell>
  );
}
