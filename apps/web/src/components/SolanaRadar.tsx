"use client";

import { useState } from "react";
import Link from "next/link";
import useSWR from "swr";
import { ArrowRight, Flame, Sparkles } from "lucide-react";
import { apiFetch, formatPrice, formatUsd } from "@/lib/api";

interface RadarPoolToken {
  address: string;
  symbol: string;
  name: string;
  imageUrl: string | null;
  poolName: string;
  dex: string | null;
  priceUsd: number | null;
  priceChange24hPct: number | null;
  liquidityUsd: number | null;
  volume24hUsd: number | null;
  poolAgeHours: number | null;
  tag: "Liquid & Active" | "Fresh Launch" | "Thin Liquidity";
}

interface SolanaRadarResponse {
  fetchedAt: string;
  activePools: RadarPoolToken[];
  freshLaunches: RadarPoolToken[];
}

function formatAgeShort(hours: number | null): string {
  if (hours === null) return "—";
  if (hours < 24) return `${hours.toFixed(0)}h`;
  return `${Math.floor(hours / 24)}d`;
}

function tagStyle(tag: RadarPoolToken["tag"]): string {
  if (tag === "Thin Liquidity") {
    return "border-[#FECACA] bg-[#FEE2E2] text-[#991B1B]";
  }
  if (tag === "Fresh Launch") {
    return "border-[#FDE68A] bg-[#FEF9C3] text-[#92400E]";
  }
  return "border-[#BBF7D0] bg-[#ECFDF3] text-[#166534]";
}

export function SolanaRadar() {
  const [tab, setTab] = useState<"active" | "fresh">("active");
  const { data, isLoading } = useSWR<SolanaRadarResponse>(
    "/api/radar",
    (path: string) => apiFetch<SolanaRadarResponse>(path),
    { revalidateOnFocus: false, shouldRetryOnError: false },
  );

  const items = tab === "active" ? data?.activePools ?? [] : data?.freshLaunches ?? [];

  if (!isLoading && (!data || (data.activePools.length === 0 && data.freshLaunches.length === 0))) {
    return null;
  }

  return (
    <section className="space-y-4">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h2 className="text-xl font-bold tracking-[-0.025em] text-[#141518]">
            Live on Solana right now
          </h2>
          <p className="mt-1 text-xs text-[#575A63]">
            Click any live pool — including brand-new launches — to run Wrapped’s full safety check
            and $100 round-trip exit test.
          </p>
        </div>

        <div className="inline-flex rounded-xl border border-[#E7E5DE] bg-[#F1EFEA] p-1 text-xs">
          <button
            type="button"
            onClick={() => setTab("active")}
            className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 font-semibold transition ${
              tab === "active"
                ? "bg-white text-[#141518] shadow-[0_1px_2px_rgba(20,21,24,0.06)]"
                : "text-[#575A63] hover:text-[#141518]"
            }`}
          >
            <Flame className="h-3.5 w-3.5 text-[#0F5C4D]" strokeWidth={1.6} />
            <span>Active Pools</span>
          </button>
          <button
            type="button"
            onClick={() => setTab("fresh")}
            className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 font-semibold transition ${
              tab === "fresh"
                ? "bg-white text-[#141518] shadow-[0_1px_2px_rgba(20,21,24,0.06)]"
                : "text-[#575A63] hover:text-[#141518]"
            }`}
          >
            <Sparkles className="h-3.5 w-3.5 text-[#B45309]" strokeWidth={1.6} />
            <span>Fresh Launches (&lt;48h)</span>
          </button>
        </div>
      </div>

      <div className="surface-card overflow-hidden rounded-2xl">
        {isLoading ? (
          <div className="divide-y divide-[#F1EFEA] p-4">
            {[0, 1, 2, 3].map((i) => (
              <div key={i} className="flex items-center justify-between py-3.5">
                <div className="h-4 w-40 animate-pulse rounded bg-[#F1EFEA]" />
                <div className="h-4 w-28 animate-pulse rounded bg-[#F1EFEA]" />
              </div>
            ))}
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-[#E7E5DE] bg-[#FAF9F6] text-[11px] font-medium text-[#878A94]">
                  <th className="px-5 py-3">Token</th>
                  <th className="px-3 py-3 text-right">Price</th>
                  <th className="px-3 py-3 text-right">24h</th>
                  <th className="px-3 py-3 text-right">Liquidity</th>
                  <th className="hidden px-3 py-3 text-right sm:table-cell">Pool Age</th>
                  <th className="hidden px-3 py-3 md:table-cell">Signal</th>
                  <th className="px-5 py-3 text-right">Check</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#F1EFEA]">
                {items.map((item) => (
                  <tr key={item.address} className="transition hover:bg-[#FAF9F6]">
                    <td className="px-5 py-3.5">
                      <div className="flex items-center gap-2.5">
                        {item.imageUrl ? (
                          // eslint-disable-next-line @next/next/no-img-element
                          <img
                            src={item.imageUrl}
                            alt={item.symbol}
                            className="h-7 w-7 rounded-full border border-[#E7E5DE] bg-[#F8F7F4] object-cover"
                          />
                        ) : (
                          <span className="flex h-7 w-7 items-center justify-center rounded-full border border-[#E7E5DE] bg-[#F1EFEA] font-mono text-[10px] font-bold text-[#0F5C4D]">
                            {item.symbol.slice(0, 3)}
                          </span>
                        )}
                        <div>
                          <p className="font-semibold text-[#141518]">{item.symbol}</p>
                          <p className="max-w-[140px] truncate text-[11px] text-[#878A94]">
                            {item.name}
                          </p>
                        </div>
                      </div>
                    </td>
                    <td className="px-3 py-3.5 text-right font-mono font-medium text-[#141518] tabular-nums">
                      {formatPrice(item.priceUsd)}
                    </td>
                    <td
                      className={`px-3 py-3.5 text-right font-mono font-semibold tabular-nums ${
                        (item.priceChange24hPct ?? 0) >= 0 ? "text-[#166534]" : "text-[#991B1B]"
                      }`}
                    >
                      {item.priceChange24hPct !== null
                        ? `${item.priceChange24hPct > 0 ? "+" : ""}${item.priceChange24hPct.toFixed(1)}%`
                        : "—"}
                    </td>
                    <td className="px-3 py-3.5 text-right font-mono text-[#575A63] tabular-nums">
                      {formatUsd(item.liquidityUsd)}
                    </td>
                    <td className="hidden px-3 py-3.5 text-right font-mono text-[#575A63] tabular-nums sm:table-cell">
                      {formatAgeShort(item.poolAgeHours)}
                    </td>
                    <td className="hidden px-3 py-3.5 md:table-cell">
                      <span
                        className={`inline-flex rounded-full border px-2 py-0.5 text-[10px] font-semibold ${tagStyle(item.tag)}`}
                      >
                        {item.tag}
                      </span>
                    </td>
                    <td className="px-5 py-3.5 text-right">
                      <Link
                        href={`/token/${encodeURIComponent(item.address)}`}
                        className="inline-flex items-center gap-1 rounded-lg border border-[#E7E5DE] bg-white px-2.5 py-1.5 text-[11px] font-semibold text-[#0F5C4D] transition hover:border-[#0F5C4D]/40 hover:bg-[#EBF5F2]"
                      >
                        <span>Inspect</span>
                        <ArrowRight className="h-3 w-3" strokeWidth={1.75} />
                      </Link>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        <div className="flex items-center justify-between border-t border-[#E7E5DE] bg-[#FAF9F6] px-5 py-2.5 text-[11px] text-[#878A94]">
          <span>Screened live across Solana DEXes</span>
          <span>Powered by CoinGecko Megafilter</span>
        </div>
      </div>
    </section>
  );
}
