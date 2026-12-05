"use client";

import { useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import { AppShell } from "@/components/AppShell";
import {
  apiFetch,
  formatPrice,
  formatUsd,
  type RiskLevel,
  type TokenInvestigationResponse,
} from "@/lib/api";

function riskBadgeStyle(level: RiskLevel): string {
  switch (level) {
    case "LOW":
      return "border-emerald-500/40 bg-emerald-500/10 text-emerald-300";
    case "MODERATE":
      return "border-amber-500/40 bg-amber-500/10 text-amber-300";
    case "HIGH":
      return "border-orange-500/40 bg-orange-500/10 text-orange-300";
    case "EXTREME":
      return "border-rose-500/40 bg-rose-500/10 text-rose-300";
  }
}

function OhlcvSparkline({ candles }: { candles: Array<[number, number, number, number, number, number]> }) {
  if (!candles || candles.length < 2) return null;
  const closes = [...candles].reverse().map((c) => c[4]);
  const min = Math.min(...closes);
  const max = Math.max(...closes);
  const range = max - min || 1;
  const width = 460;
  const height = 90;

  const points = closes
    .map((val, idx) => {
      const x = (idx / (closes.length - 1)) * width;
      const y = height - ((val - min) / range) * (height - 16) - 8;
      return `${x.toFixed(1)},${y.toFixed(1)}`;
    })
    .join(" ");

  const isUp = (closes[closes.length - 1] ?? 0) >= (closes[0] ?? 0);

  return (
    <div className="rounded-2xl border border-white/10 bg-white/[0.03] p-5">
      <div className="mb-3 flex items-center justify-between text-xs text-zinc-400">
        <span>24h Price Trend (CoinGecko Onchain OHLCV)</span>
        <span className={isUp ? "text-emerald-400" : "text-rose-400"}>
          Range: {formatPrice(min)} – {formatPrice(max)}
        </span>
      </div>
      <svg viewBox={`0 0 ${width} ${height}`} className="h-24 w-full">
        <polyline
          fill="none"
          stroke={isUp ? "#34d399" : "#fb7185"}
          strokeWidth="2.5"
          strokeLinejoin="round"
          strokeLinecap="round"
          points={points}
        />
      </svg>
    </div>
  );
}

export default function TokenDetailPage() {
  const params = useParams<{ address: string }>();
  const router = useRouter();
  const address = params?.address;

  const [report, setReport] = useState<TokenInvestigationResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [swapAmount, setSwapAmount] = useState("0.01");
  const [creatingIntent, setCreatingIntent] = useState(false);

  useEffect(() => {
    if (!address) return;
    let active = true;
    setLoading(true);
    setError(null);

    apiFetch<TokenInvestigationResponse>(`/api/token/${encodeURIComponent(address)}?deep=true`)
      .then((res) => {
        if (active) setReport(res);
      })
      .catch((err) => {
        if (active) setError(err instanceof Error ? err.message : "Failed to load token");
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [address]);

  async function handleStartSwap() {
    if (!report) return;
    setCreatingIntent(true);
    setError(null);
    try {
      const res = await apiFetch<{ intentId: string }>("/api/swap/intent", {
        method: "POST",
        body: JSON.stringify({
          outputMint: report.address,
          outputSymbol: report.market.symbol,
          amountUi: swapAmount,
        }),
      });
      router.push(`/swap/${res.intentId}`);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to prepare swap");
      setCreatingIntent(false);
    }
  }

  return (
    <AppShell>
      <div className="space-y-6">
        {loading && (
          <div className="rounded-2xl border border-white/10 bg-white/[0.03] p-8 text-sm text-zinc-400">
            Running 4-role CoinGecko investigation on Solana…
          </div>
        )}

        {error && (
          <div className="rounded-xl border border-rose-500/40 bg-rose-500/10 p-4 text-sm text-rose-200">
            {error}
          </div>
        )}

        {report && (
          <>
            <header className="flex flex-wrap items-start justify-between gap-4 rounded-2xl border border-white/10 bg-white/[0.03] p-6">
              <div>
                <div className="flex flex-wrap items-center gap-3">
                  <h1 className="text-2xl font-bold text-white">
                    {report.market.name} ({report.market.symbol})
                  </h1>
                  <span
                    className={`rounded-full border px-3 py-1 text-xs font-semibold ${riskBadgeStyle(report.skeptic.riskLevel)}`}
                  >
                    {report.skeptic.riskLevel} RISK · {report.skeptic.riskScore}/100
                  </span>
                </div>
                <p className="mt-1 font-mono text-xs text-zinc-400 break-all">{report.address}</p>
              </div>

              <div className="flex items-center gap-2">
                <input
                  type="number"
                  step="0.01"
                  min="0.001"
                  value={swapAmount}
                  onChange={(e) => setSwapAmount(e.target.value)}
                  className="w-24 rounded-lg border border-white/15 bg-black/40 px-3 py-2 text-xs text-white"
                  aria-label="SOL amount"
                />
                <button
                  type="button"
                  disabled={creatingIntent}
                  onClick={() => void handleStartSwap()}
                  className="rounded-xl bg-emerald-500 px-4 py-2 text-xs font-semibold text-zinc-950 transition hover:bg-emerald-400 disabled:opacity-50"
                >
                  {creatingIntent ? "Preparing…" : `Swap ${swapAmount} SOL → ${report.market.symbol}`}
                </button>
              </div>
            </header>

            <section className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              <div className="rounded-2xl border border-white/10 bg-white/[0.03] p-4">
                <p className="text-xs text-zinc-500">Price (24h)</p>
                <p className="mt-1 text-lg font-bold text-white">
                  {formatPrice(report.market.priceUsd)}
                </p>
                <p
                  className={`text-xs ${
                    (report.market.priceChange24hPct ?? 0) >= 0
                      ? "text-emerald-400"
                      : "text-rose-400"
                  }`}
                >
                  {report.market.priceChange24hPct !== null
                    ? `${report.market.priceChange24hPct > 0 ? "+" : ""}${report.market.priceChange24hPct.toFixed(2)}%`
                    : "N/A"}
                </p>
              </div>
              <div className="rounded-2xl border border-white/10 bg-white/[0.03] p-4">
                <p className="text-xs text-zinc-500">Total Liquidity</p>
                <p className="mt-1 text-lg font-bold text-white">
                  {formatUsd(report.liquidity.totalLiquidityUsd)}
                </p>
                <p className="text-xs text-zinc-400">
                  {report.liquidity.poolCount} tracked pool(s)
                </p>
              </div>
              <div className="rounded-2xl border border-white/10 bg-white/[0.03] p-4">
                <p className="text-xs text-zinc-500">24h Volume / FDV</p>
                <p className="mt-1 text-lg font-bold text-white">
                  {formatUsd(report.market.volume24hUsd)}
                </p>
                <p className="text-xs text-zinc-400">FDV {formatUsd(report.market.fdvUsd)}</p>
              </div>
              <div className="rounded-2xl border border-white/10 bg-white/[0.03] p-4">
                <p className="text-xs text-zinc-500">Security &amp; Top 10</p>
                <p className="mt-1 text-lg font-bold text-white">
                  GT {report.security.gtScore !== null ? `${report.security.gtScore.toFixed(0)}/100` : "N/A"}
                </p>
                <p className="text-xs text-zinc-400">
                  Top 10:{" "}
                  {report.security.top10HolderPct !== null
                    ? `${report.security.top10HolderPct.toFixed(1)}%`
                    : "N/A"}
                </p>
              </div>
            </section>

            {report.ohlcv24h && report.ohlcv24h.length > 1 && (
              <OhlcvSparkline candles={report.ohlcv24h} />
            )}

            <section className="grid gap-5 md:grid-cols-2">
              <div className="rounded-2xl border border-white/10 bg-white/[0.03] p-6">
                <h2 className="text-sm font-semibold uppercase tracking-wider text-emerald-400">
                  Plain-English Summary
                </h2>
                <p className="mt-3 text-sm leading-relaxed text-zinc-200">
                  {report.plainEnglishSummary}
                </p>
                {report.skeptic.positives.length > 0 && (
                  <ul className="mt-4 space-y-1 text-xs text-emerald-300/90">
                    {report.skeptic.positives.map((p, i) => (
                      <li key={i}>✓ {p}</li>
                    ))}
                  </ul>
                )}
              </div>

              <div className="rounded-2xl border border-white/10 bg-white/[0.03] p-6">
                <h2 className="text-sm font-semibold uppercase tracking-wider text-amber-400">
                  Skeptic Verdict &amp; Watchouts
                </h2>
                <p className="mt-3 text-sm leading-relaxed text-zinc-200">
                  {report.skepticVerdict}
                </p>
                {report.skeptic.redFlags.length > 0 && (
                  <ul className="mt-4 space-y-1.5 text-xs text-rose-300">
                    {report.skeptic.redFlags.map((flag, i) => (
                      <li key={i}>• {flag.message}</li>
                    ))}
                  </ul>
                )}
              </div>
            </section>

            {report.security.topHolders.length > 0 && (
              <section className="rounded-2xl border border-white/10 bg-white/[0.03] p-6">
                <h2 className="text-sm font-semibold text-white">
                  Top Holders &amp; Unrealized PnL (CoinGecko Analyst)
                </h2>
                <div className="mt-4 overflow-x-auto">
                  <table className="w-full text-left text-xs">
                    <thead className="border-b border-white/10 text-zinc-500">
                      <tr>
                        <th className="py-2 pr-4">#</th>
                        <th className="py-2 pr-4">Wallet</th>
                        <th className="py-2 pr-4">Supply %</th>
                        <th className="py-2 pr-4">Value</th>
                        <th className="py-2">Unrealized PnL</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-white/5 text-zinc-300">
                      {report.security.topHolders.slice(0, 8).map((h) => (
                        <tr key={h.address}>
                          <td className="py-2 pr-4 text-zinc-500">{h.rank}</td>
                          <td className="py-2 pr-4 font-mono">
                            {h.address.slice(0, 6)}…{h.address.slice(-4)}
                            {h.label ? (
                              <span className="ml-2 rounded bg-white/10 px-1.5 py-0.5 font-sans text-[10px] text-zinc-300">
                                {h.label}
                              </span>
                            ) : null}
                          </td>
                          <td className="py-2 pr-4">
                            {h.percentage !== null ? `${h.percentage.toFixed(2)}%` : "N/A"}
                          </td>
                          <td className="py-2 pr-4">{formatUsd(h.valueUsd)}</td>
                          <td
                            className={`py-2 ${
                              (h.unrealizedPnlPct ?? 0) >= 0
                                ? "text-emerald-400"
                                : "text-rose-400"
                            }`}
                          >
                            {h.unrealizedPnlPct !== null
                              ? `${h.unrealizedPnlPct > 0 ? "+" : ""}${h.unrealizedPnlPct.toFixed(1)}%`
                              : "N/A"}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </section>
            )}
          </>
        )}
      </div>
    </AppShell>
  );
}
