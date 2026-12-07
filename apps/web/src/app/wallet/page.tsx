"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import {
  ChevronRight,
  ClipboardPaste,
  ExternalLink,
  Image as ImageIcon,
  Search,
  Wallet,
} from "lucide-react";
import { useConnectedWallet } from "@solana/kit-plugin-wallet/react";
import { solanaClient } from "@/app/providers";
import { AppShell } from "@/components/AppShell";
import { CopyButton } from "@/components/CopyButton";
import { apiFetch, formatUsd, type WalletReportResponse } from "@/lib/api";

// Well-known public Solana treasury / ecosystem wallet for zero-friction judging demos
const SAMPLE_WALLET = "vines1vzrYbzLMRdu58ou5XTby4qAqVRLmqo36NKPTg";

function WalletSkeleton() {
  return (
    <div className="space-y-6">
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {[0, 1, 2, 3].map((i) => (
          <div key={i} className="surface-card h-24 animate-pulse rounded-2xl p-5" />
        ))}
      </div>
      <div className="surface-card h-64 animate-pulse rounded-2xl p-6" />
    </div>
  );
}

export default function WalletPnlPage() {
  const connected = useConnectedWallet(solanaClient);
  const [addressInput, setAddressInput] = useState("");
  const [report, setReport] = useState<WalletReportResponse | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function lookupWallet(addr: string) {
    const cleaned = addr.trim();
    if (!cleaned) return;
    setAddressInput(cleaned);
    setLoading(true);
    setError(null);
    try {
      const res = await apiFetch<WalletReportResponse>(
        `/api/wallet/${encodeURIComponent(cleaned)}`,
      );
      setReport(res);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to fetch wallet holdings & PnL");
      setReport(null);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    if (connected) {
      const addr = String(connected.account.address);
      void lookupWallet(addr);
    }
  }, [connected]);

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    void lookupWallet(addressInput);
  }

  async function handlePaste() {
    try {
      const text = (await navigator.clipboard.readText()).trim();
      if (text) setAddressInput(text);
    } catch {
      // Ignore if clipboard blocked
    }
  }

  return (
    <AppShell>
      <div className="mx-auto max-w-4xl space-y-8">
        <div>
          <h1 className="text-2xl font-bold tracking-[-0.025em] text-[#141518] sm:text-3xl">
            Wallet Holdings &amp; PnL
          </h1>
          <p className="mt-1.5 text-sm text-[#575A63]">
            Connect your Solana wallet or inspect any public Solana address for balances, realized
            gains, and open positions — powered by CoinGecko Onchain Wallet endpoints.
          </p>
        </div>

        {/* Elevated Wallet Search */}
        <div>
          <form onSubmit={handleSubmit}>
            <div className="surface-elevated flex flex-col gap-2 rounded-2xl p-2 sm:flex-row sm:items-center">
              <div className="flex flex-1 items-center gap-2.5 px-3 py-1.5">
                <Search className="h-4 w-4 shrink-0 text-[#878A94]" strokeWidth={1.6} />
                <input
                  type="text"
                  value={addressInput}
                  onChange={(e) => setAddressInput(e.target.value)}
                  placeholder="Paste any Solana wallet address…"
                  aria-label="Solana wallet address"
                  className="w-full bg-transparent font-mono text-xs text-[#141518] placeholder:font-sans placeholder:text-sm placeholder:text-[#878A94] focus:outline-none"
                />
                <button
                  type="button"
                  onClick={() => void handlePaste()}
                  className="inline-flex shrink-0 items-center gap-1 rounded-md border border-[#E7E5DE] bg-[#F8F7F4] px-2 py-1 text-[11px] font-medium text-[#575A63] transition hover:border-[#D6D3C9] hover:text-[#141518]"
                >
                  <ClipboardPaste className="h-3 w-3" strokeWidth={1.6} />
                  <span>Paste</span>
                </button>
              </div>
              <button
                type="submit"
                disabled={loading}
                className="rounded-xl bg-[#0F5C4D] px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-[#0B463B] disabled:opacity-50"
              >
                {loading ? "Checking…" : "Check Wallet"}
              </button>
            </div>
          </form>

          {!connected && !report && !loading && (
            <div className="mt-3 flex flex-wrap items-center gap-2 text-xs text-[#878A94]">
              <span>No wallet handy?</span>
              <button
                type="button"
                onClick={() => void lookupWallet(SAMPLE_WALLET)}
                className="rounded-lg border border-[#E7E5DE] bg-white px-2.5 py-1 font-medium text-[#141518] transition hover:border-[#0F5C4D]/40 hover:text-[#0F5C4D]"
              >
                Try a Sample Solana Wallet
              </button>
            </div>
          )}
        </div>

        {error && (
          <div className="rounded-xl border border-[#FECACA] bg-[#FEE2E2]/70 p-4 text-sm text-[#991B1B]">
            {error}
          </div>
        )}

        {loading && <WalletSkeleton />}

        {!loading && !report && !error && (
          <section className="surface-card rounded-2xl p-10 text-center">
            <div className="mx-auto flex h-11 w-11 items-center justify-center rounded-full border border-[#E7E5DE] bg-[#F8F7F4] text-[#0F5C4D]">
              <Wallet className="h-5 w-5" strokeWidth={1.6} />
            </div>
            <h2 className="mt-3 text-sm font-semibold text-[#141518]">
              Inspect any Solana wallet
            </h2>
            <p className="mx-auto mt-1 max-w-md text-xs leading-relaxed text-[#575A63]">
              See a clear breakdown of token balances, realized PnL, unrealized PnL, and click any
              token holding to run a full safety dossier.
            </p>
          </section>
        )}

        {report && !loading && (
          <div className="space-y-6">
            {/* Wallet Identity Bar */}
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex flex-wrap items-center gap-2">
                <span className="font-mono text-xs font-medium text-[#575A63] tabular-nums">
                  {report.address.slice(0, 10)}…{report.address.slice(-8)}
                </span>
                <CopyButton value={report.address} label="Copy" />
                <a
                  href={`https://solscan.io/account/${report.address}`}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1 rounded-md border border-[#E7E5DE] bg-white px-2 py-1 text-xs font-medium text-[#575A63] hover:text-[#141518]"
                >
                  <span>Solscan</span>
                  <ExternalLink className="h-3 w-3" strokeWidth={1.5} />
                </a>
                <a
                  href={`/api/card/wallet/${encodeURIComponent(report.address)}`}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1 rounded-md border border-[#0F5C4D]/25 bg-[#EBF5F2] px-2 py-1 text-xs font-medium text-[#0F5C4D] transition hover:bg-[#0F5C4D] hover:text-white"
                >
                  <ImageIcon className="h-3 w-3" strokeWidth={1.6} />
                  <span>Wrapped Card (PNG)</span>
                </a>
              </div>
              <span className="text-[11px] text-[#878A94]">Data powered by CoinGecko</span>
            </div>

            {/* 4-Metric Summary Strip */}
            <section className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              <div className="surface-card rounded-2xl p-5">
                <p className="text-xs font-medium text-[#878A94]">Estimated Balance</p>
                <p className="mt-1.5 font-mono text-2xl font-bold text-[#141518] tabular-nums">
                  {formatUsd(report.totalBalanceUsd)}
                </p>
              </div>
              <div className="surface-card rounded-2xl p-5">
                <p className="text-xs font-medium text-[#878A94]">Realized PnL</p>
                <p
                  className={`mt-1.5 font-mono text-2xl font-bold tabular-nums ${
                    report.realizedPnlUsd === null
                      ? "text-[#141518]"
                      : report.realizedPnlUsd >= 0
                        ? "text-[#166534]"
                        : "text-[#991B1B]"
                  }`}
                >
                  {formatUsd(report.realizedPnlUsd)}
                </p>
              </div>
              <div className="surface-card rounded-2xl p-5">
                <p className="text-xs font-medium text-[#878A94]">Unrealized PnL</p>
                <p
                  className={`mt-1.5 font-mono text-2xl font-bold tabular-nums ${
                    report.unrealizedPnlUsd === null
                      ? "text-[#141518]"
                      : report.unrealizedPnlUsd >= 0
                        ? "text-[#166534]"
                        : "text-[#991B1B]"
                  }`}
                >
                  {formatUsd(report.unrealizedPnlUsd)}
                </p>
              </div>
              <div className="surface-card rounded-2xl p-5">
                <p className="text-xs font-medium text-[#878A94]">Win Rate</p>
                <p className="mt-1.5 font-mono text-2xl font-bold text-[#141518] tabular-nums">
                  {report.winRatePct !== null ? `${report.winRatePct.toFixed(1)}%` : "N/A"}
                </p>
              </div>
            </section>

            {/* Clickable Top Holdings */}
            <section className="surface-card rounded-2xl p-5 sm:p-6">
              <div className="flex items-center justify-between">
                <div>
                  <h2 className="text-sm font-semibold text-[#141518]">Top Token Holdings</h2>
                  <p className="text-xs text-[#878A94]">
                    Click any Solana token to open its safety &amp; liquidity dossier
                  </p>
                </div>
              </div>

              {report.topHoldings.length > 0 ? (
                <div className="mt-4 divide-y divide-[#F1EFEA]">
                  {report.topHoldings.map((h, i) => {
                    const rowInner = (
                      <div className="flex items-center justify-between gap-4 py-3.5">
                        <div className="flex items-center gap-3">
                          <div className="flex h-8 w-8 items-center justify-center rounded-full border border-[#E7E5DE] bg-[#F8F7F4] font-mono text-[11px] font-bold text-[#0F5C4D]">
                            {h.symbol.slice(0, 3)}
                          </div>
                          <div>
                            <div className="flex items-center gap-2">
                              <span className="text-sm font-semibold text-[#141518]">
                                {h.symbol}
                              </span>
                              <span className="rounded bg-[#F1EFEA] px-1.5 py-0.5 text-[10px] font-medium uppercase text-[#575A63]">
                                {h.network}
                              </span>
                            </div>
                            {h.name && <p className="text-xs text-[#878A94]">{h.name}</p>}
                          </div>
                        </div>

                        <div className="flex items-center gap-4">
                          <div className="text-right">
                            <p className="font-mono text-sm font-semibold text-[#141518] tabular-nums">
                              {formatUsd(h.valueUsd)}
                            </p>
                            <p className="font-mono text-xs text-[#878A94] tabular-nums">
                              {h.amount !== null
                                ? h.amount.toLocaleString("en-US", { maximumFractionDigits: 4 })
                                : "—"}{" "}
                              {h.symbol}
                            </p>
                          </div>
                          {h.address && h.network.toLowerCase().includes("solana") && (
                            <span className="inline-flex items-center gap-0.5 text-xs font-medium text-[#0F5C4D]">
                              <span className="hidden sm:inline">Inspect</span>
                              <ChevronRight className="h-4 w-4" strokeWidth={1.6} />
                            </span>
                          )}
                        </div>
                      </div>
                    );

                    return h.address && h.network.toLowerCase().includes("solana") ? (
                      <Link
                        key={`${h.symbol}-${i}`}
                        href={`/token/${encodeURIComponent(h.address)}`}
                        className="block rounded-xl px-2 transition hover:bg-[#FAF9F6]"
                      >
                        {rowInner}
                      </Link>
                    ) : (
                      <div key={`${h.symbol}-${i}`} className="px-2">
                        {rowInner}
                      </div>
                    );
                  })}
                </div>
              ) : (
                <p className="mt-4 text-xs text-[#575A63]">
                  No tracked token holdings were returned for this wallet.
                </p>
              )}

              {report.dataNotes.length > 0 && (
                <p className="mt-4 border-t border-[#F1EFEA] pt-3 text-xs text-[#878A94]">
                  {report.dataNotes.join(" ")}
                </p>
              )}
            </section>
          </div>
        )}
      </div>
    </AppShell>
  );
}
