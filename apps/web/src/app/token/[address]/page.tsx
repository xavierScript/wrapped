"use client";

import { useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import Link from "next/link";
import {
  AlertTriangle,
  ArrowLeft,
  ArrowRight,
  Bell,
  CheckCircle2,
  Clock,
  ExternalLink,
  Image as ImageIcon,
  Send,
  ShieldAlert,
  ShieldCheck,
  Users,
} from "lucide-react";
import { AppShell } from "@/components/AppShell";
import { CopyButton } from "@/components/CopyButton";
import { OhlcvChart } from "@/components/OhlcvChart";
import { RealityCheckCard } from "@/components/RealityCheckCard";
import { RiskBadge, RiskMeterBar } from "@/components/RiskBadge";
import { useBotHealth } from "@/hooks/useBotHealth";
import {
  apiFetch,
  formatPrice,
  formatUsd,
  type TokenInvestigationResponse,
} from "@/lib/api";

const SOL_PRESETS = ["0.01", "0.05", "0.1", "0.5"];

function formatPoolAge(hours: number | null): { text: string; isCaution: boolean } {
  if (hours === null) return { text: "Unknown", isCaution: false };
  if (hours < 24) return { text: `${hours.toFixed(1)} hours (very new)`, isCaution: true };
  const days = Math.floor(hours / 24);
  if (days < 30) return { text: `${days} days`, isCaution: days < 7 };
  if (days < 365) return { text: `${days} days`, isCaution: false };
  return { text: `${(days / 365).toFixed(1)} years`, isCaution: false };
}

function TokenDossierSkeleton() {
  return (
    <div className="space-y-6">
      <div className="surface-card rounded-2xl p-6">
        <div className="flex items-center gap-3">
          <div className="h-2 w-2 animate-pulse rounded-full bg-[#0F5C4D]" />
          <p className="text-xs font-medium text-[#575A63]">
            Investigating onchain market data · pool liquidity · authorities &amp; top holders ·
            skeptic review…
          </p>
        </div>
        <div className="mt-5 flex items-center gap-4">
          <div className="h-12 w-12 animate-pulse rounded-full bg-[#F1EFEA]" />
          <div className="space-y-2">
            <div className="h-6 w-48 animate-pulse rounded bg-[#F1EFEA]" />
            <div className="h-3.5 w-72 animate-pulse rounded bg-[#F1EFEA]" />
          </div>
        </div>
      </div>

      <div className="grid gap-6 lg:grid-cols-12">
        <div className="space-y-6 lg:col-span-8">
          <div className="surface-card h-52 animate-pulse rounded-2xl p-6" />
          <div className="surface-card h-48 animate-pulse rounded-2xl p-6" />
          <div className="surface-card h-56 animate-pulse rounded-2xl p-6" />
        </div>
        <div className="space-y-6 lg:col-span-4">
          <div className="surface-card h-64 animate-pulse rounded-2xl p-6" />
          <div className="surface-card h-52 animate-pulse rounded-2xl p-6" />
        </div>
      </div>
    </div>
  );
}

export default function TokenDetailPage() {
  const params = useParams<{ address: string }>();
  const router = useRouter();
  const address = params?.address;
  const { botUsername } = useBotHealth();
  const [pageUrl, setPageUrl] = useState("");

  useEffect(() => {
    if (typeof window !== "undefined") {
      setPageUrl(window.location.href);
    }
  }, [address]);

  const [report, setReport] = useState<TokenInvestigationResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [swapAmount, setSwapAmount] = useState("0.05");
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
    const numeric = Number(swapAmount);
    if (!Number.isFinite(numeric) || numeric <= 0) {
      setError("Enter a valid SOL amount greater than 0.");
      return;
    }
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

  const poolAge = report ? formatPoolAge(report.liquidity.topPoolAgeHours) : null;
  const sellPct =
    report?.liquidity.sellPressurePct !== null && report?.liquidity.sellPressurePct !== undefined
      ? Math.max(0, Math.min(100, report.liquidity.sellPressurePct))
      : report &&
          report.liquidity.buys24h !== null &&
          report.liquidity.sells24h !== null &&
          report.liquidity.buys24h + report.liquidity.sells24h > 0
        ? (report.liquidity.sells24h / (report.liquidity.buys24h + report.liquidity.sells24h)) * 100
        : null;
  const buyPct = sellPct !== null ? 100 - sellPct : null;

  return (
    <AppShell>
      <div className="space-y-6">
        <div className="flex items-center justify-between">
          <Link
            href="/"
            className="inline-flex items-center gap-1.5 text-xs font-medium text-[#575A63] transition hover:text-[#141518]"
          >
            <ArrowLeft className="h-3.5 w-3.5" strokeWidth={1.6} />
            <span>Back to search</span>
          </Link>
          <span className="text-[11px] text-[#878A94]">Data powered by CoinGecko</span>
        </div>

        {loading && <TokenDossierSkeleton />}

        {error && (
          <div className="rounded-xl border border-[#FECACA] bg-[#FEE2E2]/70 p-4 text-sm text-[#991B1B]">
            {error}
          </div>
        )}

        {report && (
          <>
            {/* Top Token Identity Header */}
            <header className="surface-card rounded-2xl p-5 sm:p-6">
              <div className="flex flex-wrap items-start justify-between gap-4">
                <div className="flex items-start gap-3.5">
                  {report.market.imageUrl ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      src={report.market.imageUrl}
                      alt={report.market.name}
                      className="h-12 w-12 rounded-full border border-[#E7E5DE] bg-[#F8F7F4] object-cover"
                    />
                  ) : (
                    <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full border border-[#E7E5DE] bg-[#F1EFEA] font-mono text-sm font-bold text-[#0F5C4D]">
                      {report.market.symbol.slice(0, 3)}
                    </div>
                  )}

                  <div>
                    <div className="flex flex-wrap items-center gap-2.5">
                      <h1 className="text-2xl font-bold tracking-[-0.025em] text-[#141518]">
                        {report.market.name}
                      </h1>
                      <span className="rounded-md bg-[#F1EFEA] px-2 py-0.5 font-mono text-xs font-semibold text-[#575A63]">
                        {report.market.symbol}
                      </span>
                      <RiskBadge level={report.skeptic.riskLevel} score={report.skeptic.riskScore} />
                    </div>

                    <div className="mt-2 flex flex-wrap items-center gap-2">
                      <span className="font-mono text-xs text-[#575A63] tabular-nums">
                        {report.address.slice(0, 10)}…{report.address.slice(-8)}
                      </span>
                      <CopyButton value={report.address} label="Copy address" />
                      <a
                        href={`https://solscan.io/token/${report.address}`}
                        target="_blank"
                        rel="noreferrer"
                        className="inline-flex items-center gap-1 rounded-md border border-[#E7E5DE] bg-[#F8F7F4] px-2 py-1 text-xs font-medium text-[#575A63] transition hover:border-[#D6D3C9] hover:text-[#141518]"
                      >
                        <span>Solscan</span>
                        <ExternalLink className="h-3 w-3" strokeWidth={1.5} />
                      </a>
                      <a
                        href={`/api/card/token/${encodeURIComponent(report.address)}`}
                        target="_blank"
                        rel="noreferrer"
                        className="inline-flex items-center gap-1 rounded-md border border-[#0F5C4D]/25 bg-[#EBF5F2] px-2 py-1 text-xs font-medium text-[#0F5C4D] transition hover:bg-[#0F5C4D] hover:text-white"
                      >
                        <ImageIcon className="h-3 w-3" strokeWidth={1.6} />
                        <span>Share Card (PNG)</span>
                      </a>
                      {botUsername && (
                        <a
                          href={`https://t.me/${botUsername}?start=watch_${encodeURIComponent(report.address)}`}
                          target="_blank"
                          rel="noreferrer"
                          className="inline-flex items-center gap-1 rounded-md border border-[#E7E5DE] bg-white px-2 py-1 text-xs font-medium text-[#141518] transition hover:border-[#0F5C4D]/40 hover:text-[#0F5C4D]"
                        >
                          <Bell className="h-3 w-3 text-[#0F5C4D]" strokeWidth={1.6} />
                          <span>Watch in Telegram</span>
                        </a>
                      )}
                      {pageUrl && (
                        <a
                          href={`https://t.me/share/url?url=${encodeURIComponent(pageUrl)}&text=${encodeURIComponent(`Wrapped Safety Report for $${report.market.symbol} (${report.skeptic.riskLevel} · ${report.skeptic.riskScore}/100)`)}`}
                          target="_blank"
                          rel="noreferrer"
                          className="inline-flex items-center gap-1 rounded-md border border-[#E7E5DE] bg-white px-2 py-1 text-xs font-medium text-[#575A63] transition hover:border-[#D6D3C9] hover:text-[#141518]"
                        >
                          <Send className="h-3 w-3" strokeWidth={1.6} />
                          <span>Share to Chat</span>
                        </a>
                      )}
                    </div>
                  </div>
                </div>

                <div className="text-left sm:text-right">
                  <p className="font-mono text-2xl font-bold tracking-tight text-[#141518] tabular-nums">
                    {formatPrice(report.market.priceUsd)}
                  </p>
                  <p
                    className={`mt-0.5 font-mono text-xs font-semibold tabular-nums ${
                      (report.market.priceChange24hPct ?? 0) >= 0
                        ? "text-[#166534]"
                        : "text-[#991B1B]"
                    }`}
                  >
                    {report.market.priceChange24hPct !== null
                      ? `${report.market.priceChange24hPct > 0 ? "+" : ""}${report.market.priceChange24hPct.toFixed(2)}% (24h)`
                      : "24h change N/A"}
                  </p>
                </div>
              </div>
            </header>

            {/* 8 / 4 Two-Column Editorial Dossier */}
            <div className="grid items-start gap-6 lg:grid-cols-12">
              {/* Left Main Column */}
              <div className="space-y-6 lg:col-span-8">
                {/* 1. Plain-English Summary & Skeptic Counter-View */}
                <section className="surface-card rounded-2xl p-5 sm:p-6">
                  <h2 className="text-sm font-semibold text-[#141518]">Plain-English Assessment</h2>
                  <p className="mt-2.5 text-[15px] leading-relaxed text-[#141518]">
                    {report.plainEnglishSummary}
                  </p>

                  {/* Skeptic Counter-View Callout */}
                  <div className="mt-5 rounded-xl border border-[#FDE68A] border-l-4 border-l-[#B45309] bg-[#FFFBEB] p-4">
                    <div className="flex items-center gap-2 text-xs font-semibold text-[#92400E]">
                      <AlertTriangle className="h-4 w-4 shrink-0" strokeWidth={1.75} />
                      <span>Skeptic’s Counter-View</span>
                    </div>
                    <p className="mt-1.5 text-sm leading-relaxed text-[#78350F]">
                      {report.skepticVerdict}
                    </p>
                  </div>

                  {/* Positives & Watchouts */}
                  {(report.skeptic.positives.length > 0 || report.skeptic.redFlags.length > 0) && (
                    <div className="mt-5 grid gap-4 border-t border-[#E7E5DE] pt-5 sm:grid-cols-2">
                      <div>
                        <p className="text-xs font-semibold text-[#166534]">Positive signals</p>
                        {report.skeptic.positives.length > 0 ? (
                          <ul className="mt-2 space-y-1.5 text-xs text-[#575A63]">
                            {report.skeptic.positives.map((p, i) => (
                              <li key={i} className="flex items-start gap-2">
                                <CheckCircle2
                                  className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#166534]"
                                  strokeWidth={1.75}
                                />
                                <span>{p}</span>
                              </li>
                            ))}
                          </ul>
                        ) : (
                          <p className="mt-2 text-xs text-[#878A94]">
                            No strong automated positives found.
                          </p>
                        )}
                      </div>

                      <div>
                        <p className="text-xs font-semibold text-[#9A3412]">Risk flags</p>
                        {report.skeptic.redFlags.length > 0 ? (
                          <ul className="mt-2 space-y-1.5 text-xs text-[#575A63]">
                            {report.skeptic.redFlags.map((flag, i) => (
                              <li key={i} className="flex items-start gap-2">
                                <ShieldAlert
                                  className={`mt-0.5 h-3.5 w-3.5 shrink-0 ${
                                    flag.severity === "critical"
                                      ? "text-[#991B1B]"
                                      : "text-[#B45309]"
                                  }`}
                                  strokeWidth={1.75}
                                />
                                <span>{flag.message}</span>
                              </li>
                            ))}
                          </ul>
                        ) : (
                          <p className="mt-2 text-xs text-[#878A94]">
                            No automated red flags triggered.
                          </p>
                        )}
                      </div>
                    </div>
                  )}
                </section>

                {/* 1.5. Plain-English Reality Check ($100 Round-Trip + Whale Shock) */}
                <RealityCheckCard
                  exitTest={report.exitTest}
                  whaleShock={report.whaleShock}
                  riskLevel={report.skeptic.riskLevel}
                />

                {/* 2. Interactive 24h OHLCV Area Chart */}
                {report.ohlcv24h && report.ohlcv24h.length > 1 && (
                  <OhlcvChart candles={report.ohlcv24h} />
                )}

                {/* 3. Complete Safety & Liquidity Checklist Grid */}
                <section className="surface-card rounded-2xl p-5 sm:p-6">
                  <div className="flex items-center justify-between gap-2">
                    <h2 className="text-sm font-semibold text-[#141518]">
                      Safety &amp; Liquidity Checklist
                    </h2>
                    <span className="text-[11px] text-[#878A94]">Verified onchain metrics</span>
                  </div>

                  <div className="mt-4 grid gap-3 sm:grid-cols-2">
                    {/* Mint Authority */}
                    <div className="rounded-xl border border-[#E7E5DE] bg-[#F8F7F4] p-3.5">
                      <div className="flex items-center justify-between">
                        <span className="text-xs font-medium text-[#575A63]">Mint Authority</span>
                        {report.security.mintAuthorityActive === false ? (
                          <span className="inline-flex items-center gap-1 text-xs font-semibold text-[#166534]">
                            <ShieldCheck className="h-3.5 w-3.5" strokeWidth={1.75} />
                            Revoked
                          </span>
                        ) : report.security.mintAuthorityActive === true ? (
                          <span className="inline-flex items-center gap-1 text-xs font-semibold text-[#9A3412]">
                            <ShieldAlert className="h-3.5 w-3.5" strokeWidth={1.75} />
                            Active
                          </span>
                        ) : (
                          <span className="text-xs font-medium text-[#878A94]">Not reported</span>
                        )}
                      </div>
                      <p className="mt-1 text-[11px] text-[#878A94]">
                        {report.security.mintAuthorityActive === false
                          ? "Creator cannot print extra tokens to dilute supply."
                          : report.security.mintAuthorityActive === true
                            ? "Supply could still be increased by the mint authority."
                            : "Authority status was not returned for this token."}
                      </p>
                    </div>

                    {/* Freeze Authority */}
                    <div className="rounded-xl border border-[#E7E5DE] bg-[#F8F7F4] p-3.5">
                      <div className="flex items-center justify-between">
                        <span className="text-xs font-medium text-[#575A63]">Freeze Authority</span>
                        {report.security.freezeAuthorityActive === false ? (
                          <span className="inline-flex items-center gap-1 text-xs font-semibold text-[#166534]">
                            <ShieldCheck className="h-3.5 w-3.5" strokeWidth={1.75} />
                            Revoked
                          </span>
                        ) : report.security.freezeAuthorityActive === true ? (
                          <span className="inline-flex items-center gap-1 text-xs font-semibold text-[#991B1B]">
                            <ShieldAlert className="h-3.5 w-3.5" strokeWidth={1.75} />
                            Active
                          </span>
                        ) : (
                          <span className="text-xs font-medium text-[#878A94]">Not reported</span>
                        )}
                      </div>
                      <p className="mt-1 text-[11px] text-[#878A94]">
                        {report.security.freezeAuthorityActive === false
                          ? "Holder token accounts cannot be frozen."
                          : report.security.freezeAuthorityActive === true
                            ? "Warning: holder accounts could be frozen by authority."
                            : "Freeze authority status was not reported."}
                      </p>
                    </div>

                    {/* Top Pool Age */}
                    <div className="rounded-xl border border-[#E7E5DE] bg-[#F8F7F4] p-3.5">
                      <div className="flex items-center justify-between">
                        <span className="inline-flex items-center gap-1.5 text-xs font-medium text-[#575A63]">
                          <Clock className="h-3.5 w-3.5 text-[#878A94]" strokeWidth={1.6} />
                          Top Pool Age
                        </span>
                        <span
                          className={`font-mono text-xs font-semibold tabular-nums ${
                            poolAge?.isCaution ? "text-[#9A3412]" : "text-[#141518]"
                          }`}
                        >
                          {poolAge?.text ?? "Unknown"}
                        </span>
                      </div>
                      <p className="mt-1 text-[11px] text-[#878A94]">
                        {report.liquidity.topPoolName
                          ? `Main pool: ${report.liquidity.topPoolName}${report.liquidity.topPoolDex ? ` (${report.liquidity.topPoolDex})` : ""}`
                          : `${report.liquidity.poolCount} tracked Solana pool(s)`}
                      </p>
                    </div>

                    {/* CoinGecko GT Score */}
                    <div className="rounded-xl border border-[#E7E5DE] bg-[#F8F7F4] p-3.5">
                      <div className="flex items-center justify-between">
                        <span className="text-xs font-medium text-[#575A63]">
                          CoinGecko Trust Score
                        </span>
                        <span className="font-mono text-xs font-semibold text-[#141518] tabular-nums">
                          {report.security.gtScore !== null
                            ? `${report.security.gtScore.toFixed(0)} / 100`
                            : "N/A"}
                        </span>
                      </div>
                      <p className="mt-1 text-[11px] text-[#878A94]">
                        Composite onchain liquidity, pool, and contract signal from CoinGecko.
                      </p>
                    </div>

                    {/* Top-10 Holder Concentration */}
                    <div className="rounded-xl border border-[#E7E5DE] bg-[#F8F7F4] p-3.5">
                      <div className="flex items-center justify-between">
                        <span className="inline-flex items-center gap-1.5 text-xs font-medium text-[#575A63]">
                          <Users className="h-3.5 w-3.5 text-[#878A94]" strokeWidth={1.6} />
                          Top 10 Holder Share
                        </span>
                        <span className="font-mono text-xs font-semibold text-[#141518] tabular-nums">
                          {report.security.top10HolderPct !== null
                            ? `${report.security.top10HolderPct.toFixed(1)}%`
                            : "N/A"}
                        </span>
                      </div>
                      {report.security.top10HolderPct !== null && (
                        <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-[#E7E5DE]">
                          <div
                            className={`h-full rounded-full ${
                              report.security.top10HolderPct >= 50
                                ? "bg-[#B91C1C]"
                                : report.security.top10HolderPct >= 35
                                  ? "bg-[#B45309]"
                                  : "bg-[#0F5C4D]"
                            }`}
                            style={{
                              width: `${Math.min(100, Math.max(3, report.security.top10HolderPct))}%`,
                            }}
                          />
                        </div>
                      )}
                      <p className="mt-1.5 text-[11px] text-[#878A94]">
                        {report.security.holderCount !== null
                          ? `${report.security.holderCount.toLocaleString()} total tracked holders.`
                          : "Lower concentration reduces single-whale sell risk."}
                      </p>
                    </div>

                    {/* Recent Buy vs Sell Pressure */}
                    <div className="rounded-xl border border-[#E7E5DE] bg-[#F8F7F4] p-3.5">
                      <div className="flex items-center justify-between">
                        <span className="text-xs font-medium text-[#575A63]">
                          Recent Buy vs. Sell Flow
                        </span>
                        <span className="font-mono text-xs font-semibold tabular-nums text-[#141518]">
                          {buyPct !== null && sellPct !== null
                            ? `${buyPct.toFixed(0)}% / ${sellPct.toFixed(0)}%`
                            : "N/A"}
                        </span>
                      </div>
                      {buyPct !== null && sellPct !== null && (
                        <div className="mt-2 flex h-1.5 w-full overflow-hidden rounded-full bg-[#E7E5DE]">
                          <div className="h-full bg-[#166534]" style={{ width: `${buyPct}%` }} />
                          <div className="h-full bg-[#B91C1C]" style={{ width: `${sellPct}%` }} />
                        </div>
                      )}
                      <p className="mt-1.5 text-[11px] text-[#878A94]">
                        {report.liquidity.buys24h !== null && report.liquidity.sells24h !== null
                          ? `24h activity: ${report.liquidity.buys24h.toLocaleString()} buys · ${report.liquidity.sells24h.toLocaleString()} sells.`
                          : "Derived from recent trades on the most liquid Solana pool."}
                      </p>
                    </div>
                  </div>
                </section>

                {/* 4. Top Holders Editorial Table */}
                {report.security.topHolders.length > 0 && (
                  <section className="surface-card rounded-2xl p-5 sm:p-6">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div>
                        <h2 className="text-sm font-semibold text-[#141518]">
                          Top Holders &amp; Unrealized PnL
                        </h2>
                        <p className="text-xs text-[#878A94]">
                          Largest tracked wallets holding {report.market.symbol}
                        </p>
                      </div>
                      <span className="text-[11px] text-[#878A94]">CoinGecko Onchain</span>
                    </div>

                    <div className="mt-4 overflow-x-auto">
                      <table className="w-full text-left text-xs">
                        <thead>
                          <tr className="border-b border-[#E7E5DE] text-[11px] font-medium text-[#878A94]">
                            <th className="pb-2.5 pr-3">#</th>
                            <th className="pb-2.5 pr-3">Wallet</th>
                            <th className="pb-2.5 pr-3 text-right">Supply %</th>
                            <th className="pb-2.5 pr-3 text-right">Est. Value</th>
                            <th className="pb-2.5 text-right">Unrealized PnL</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-[#F1EFEA]">
                          {report.security.topHolders.slice(0, 8).map((h) => (
                            <tr
                              key={h.address}
                              className="transition hover:bg-[#FAF9F6]"
                            >
                              <td className="py-3 pr-3 font-mono text-[#878A94] tabular-nums">
                                {h.rank}
                              </td>
                              <td className="py-3 pr-3">
                                <div className="flex items-center gap-2">
                                  <a
                                    href={`https://solscan.io/account/${h.address}`}
                                    target="_blank"
                                    rel="noreferrer"
                                    className="font-mono text-[#141518] underline decoration-[#E7E5DE] underline-offset-2 hover:text-[#0F5C4D] hover:decoration-[#0F5C4D]"
                                  >
                                    {h.address.slice(0, 6)}…{h.address.slice(-4)}
                                  </a>
                                  {h.label && (
                                    <span className="rounded bg-[#F1EFEA] px-1.5 py-0.5 text-[10px] font-medium text-[#575A63]">
                                      {h.label}
                                    </span>
                                  )}
                                </div>
                              </td>
                              <td className="py-3 pr-3 text-right font-mono font-medium text-[#141518] tabular-nums">
                                {h.percentage !== null ? `${h.percentage.toFixed(2)}%` : "—"}
                              </td>
                              <td className="py-3 pr-3 text-right font-mono text-[#575A63] tabular-nums">
                                {formatUsd(h.valueUsd)}
                              </td>
                              <td className="py-3 text-right font-mono font-semibold tabular-nums">
                                {h.unrealizedPnlPct !== null ? (
                                  <span
                                    className={
                                      h.unrealizedPnlPct >= 0
                                        ? "text-[#166534]"
                                        : "text-[#991B1B]"
                                    }
                                  >
                                    {h.unrealizedPnlPct > 0 ? "+" : ""}
                                    {h.unrealizedPnlPct.toFixed(1)}%
                                  </span>
                                ) : (
                                  <span className="text-[#878A94]">—</span>
                                )}
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </section>
                )}
              </div>

              {/* Right Sticky Action Rail */}
              <aside className="space-y-5 lg:sticky lg:top-24 lg:col-span-4">
                {/* Quick Swap Launcher Card */}
                <section className="surface-elevated rounded-2xl p-5">
                  <div className="flex items-center justify-between">
                    <h2 className="text-sm font-semibold text-[#141518]">
                      Swap into {report.market.symbol}
                    </h2>
                    <span className="text-[11px] font-medium text-[#878A94]">Jupiter V2</span>
                  </div>
                  <p className="mt-1 text-xs text-[#575A63]">
                    Preview live route, run a $0 simulation, or sign directly in your wallet.
                  </p>

                  <div className="mt-4">
                    <label
                      htmlFor="swap-sol-amount"
                      className="block text-[11px] font-medium text-[#575A63]"
                    >
                      Pay with SOL
                    </label>
                    <div className="mt-1.5 flex items-center rounded-xl border border-[#E7E5DE] bg-[#F8F7F4] px-3.5 py-2.5 focus-within:border-[#0F5C4D] focus-within:bg-white">
                      <input
                        id="swap-sol-amount"
                        type="number"
                        step="0.01"
                        min="0.001"
                        value={swapAmount}
                        onChange={(e) => setSwapAmount(e.target.value)}
                        className="w-full bg-transparent font-mono text-base font-semibold text-[#141518] tabular-nums focus:outline-none"
                      />
                      <span className="ml-2 font-mono text-xs font-semibold text-[#575A63]">
                        SOL
                      </span>
                    </div>

                    <div className="mt-2.5 grid grid-cols-4 gap-1.5">
                      {SOL_PRESETS.map((amt) => (
                        <button
                          key={amt}
                          type="button"
                          onClick={() => setSwapAmount(amt)}
                          className={`rounded-lg border py-1.5 font-mono text-xs font-medium tabular-nums transition ${
                            swapAmount === amt
                              ? "border-[#0F5C4D] bg-[#EBF5F2] text-[#0F5C4D]"
                              : "border-[#E7E5DE] bg-white text-[#575A63] hover:border-[#D6D3C9] hover:text-[#141518]"
                          }`}
                        >
                          {amt}
                        </button>
                      ))}
                    </div>
                  </div>

                  <button
                    type="button"
                    disabled={creatingIntent}
                    onClick={() => void handleStartSwap()}
                    className="mt-5 inline-flex w-full items-center justify-center gap-2 rounded-xl bg-[#0F5C4D] px-4 py-3 text-sm font-semibold text-white transition hover:bg-[#0B463B] disabled:opacity-50"
                  >
                    <span>
                      {creatingIntent
                        ? "Preparing safety checkout…"
                        : "Review Swap & Safety Check"}
                    </span>
                    <ArrowRight className="h-4 w-4" strokeWidth={1.75} />
                  </button>
                  <p className="mt-2.5 text-center text-[11px] text-[#878A94]">
                    Non-custodial · Nothing executes until you sign
                  </p>
                </section>

                {/* Key Market Stats Summary List */}
                <section className="surface-card rounded-2xl p-5">
                  <RiskMeterBar
                    level={report.skeptic.riskLevel}
                    score={report.skeptic.riskScore}
                  />

                  <dl className="mt-5 divide-y divide-[#F1EFEA] text-xs">
                    <div className="flex items-center justify-between py-2.5">
                      <dt className="text-[#575A63]">Pool Liquidity</dt>
                      <dd className="font-mono font-semibold text-[#141518] tabular-nums">
                        {formatUsd(report.liquidity.totalLiquidityUsd)}
                      </dd>
                    </div>
                    <div className="flex items-center justify-between py-2.5">
                      <dt className="text-[#575A63]">24h Trading Volume</dt>
                      <dd className="font-mono font-semibold text-[#141518] tabular-nums">
                        {formatUsd(report.market.volume24hUsd)}
                      </dd>
                    </div>
                    <div className="flex items-center justify-between py-2.5">
                      <dt>
                        <span className="text-[#575A63]">Fully Diluted Value</span>
                        <span className="block text-[10px] text-[#878A94]">
                          Price × total max supply
                        </span>
                      </dt>
                      <dd className="font-mono font-semibold text-[#141518] tabular-nums">
                        {formatUsd(report.market.fdvUsd)}
                      </dd>
                    </div>
                    <div className="flex items-center justify-between py-2.5">
                      <dt className="text-[#575A63]">Tracked DEX Pools</dt>
                      <dd className="font-mono font-semibold text-[#141518] tabular-nums">
                        {report.liquidity.poolCount}
                      </dd>
                    </div>
                  </dl>
                </section>
              </aside>
            </div>
          </>
        )}
      </div>
    </AppShell>
  );
}
