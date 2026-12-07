import { COINGECKO_ATTRIBUTION, type CoinGeckoClient } from "../coingecko/client.js";
import { prisma } from "../db/client.js";
import { analyzeSolanaWallet, type WalletReport } from "../analysts/walletAnalyzer.js";

export interface DigestSnapshotInput {
  tokenAddress: string;
  symbol: string;
  name?: string | null;
  priceUsd: number | null;
  liquidityUsd: number | null;
  riskLevel: string;
  createdAt: Date;
}

export interface LiveTokenMetrics {
  priceUsd: number | null;
  liquidityUsd: number | null;
}

export interface BacktestedTokenRow {
  address: string;
  symbol: string;
  firstCheckedAt: string;
  initialPriceUsd: number | null;
  currentPriceUsd: number | null;
  priceChangePct: number | null;
  initialLiquidityUsd: number | null;
  currentLiquidityUsd: number | null;
  liquidityChangePct: number | null;
  highestRiskFlagged: string;
  wasRugDodged: boolean;
}

export interface GroupWrappedDigest {
  chatId: string;
  windowDays: number;
  generatedAt: string;
  totalChecks: number;
  uniqueTokens: number;
  highRiskFlaggedCount: number;
  rugsDodgedCount: number;
  rugsDodged: BacktestedTokenRow[];
  bestCall: BacktestedTokenRow | null;
  worstDrop: BacktestedTokenRow | null;
  tokens: BacktestedTokenRow[];
  headline: string;
  attribution: {
    label: string;
    url: string;
  };
}

export interface WalletWrappedDigest {
  address: string;
  generatedAt: string;
  wallet: WalletReport;
  recentTradeCount: number | null;
  headline: string;
  attribution: {
    label: string;
    url: string;
  };
}

const RISK_RANK: Record<string, number> = {
  LOW: 1,
  MODERATE: 2,
  HIGH: 3,
  EXTREME: 4,
};

function pctChange(from: number | null, to: number | null): number | null {
  if (from === null || to === null || from <= 0) return null;
  return Number((((to - from) / from) * 100).toFixed(2));
}

/**
 * Pure deterministic backtest of a group's stored token checks against live CoinGecko metrics.
 * Quantifies how many high-risk rugs the group dodged and which token performed best since checked.
 */
export function computeGroupBacktest(
  chatId: string,
  snapshots: DigestSnapshotInput[],
  liveByAddress: Record<string, LiveTokenMetrics>,
  windowDays = 7,
): GroupWrappedDigest {
  const byToken = new Map<
    string,
    {
      earliest: DigestSnapshotInput;
      highestRisk: string;
    }
  >();

  for (const snap of snapshots) {
    const existing = byToken.get(snap.tokenAddress);
    if (!existing) {
      byToken.set(snap.tokenAddress, {
        earliest: snap,
        highestRisk: snap.riskLevel,
      });
    } else {
      if (snap.createdAt.getTime() < existing.earliest.createdAt.getTime()) {
        existing.earliest = snap;
      }
      if ((RISK_RANK[snap.riskLevel] ?? 0) > (RISK_RANK[existing.highestRisk] ?? 0)) {
        existing.highestRisk = snap.riskLevel;
      }
    }
  }

  const rows: BacktestedTokenRow[] = [];
  for (const [address, entry] of byToken.entries()) {
    const live = liveByAddress[address] ?? { priceUsd: null, liquidityUsd: null };
    const priceChangePct = pctChange(entry.earliest.priceUsd, live.priceUsd);
    const liquidityChangePct = pctChange(entry.earliest.liquidityUsd, live.liquidityUsd);

    const flaggedHighRisk = entry.highestRisk === "HIGH" || entry.highestRisk === "EXTREME";
    const severeDrop =
      (priceChangePct !== null && priceChangePct <= -30) ||
      (liquidityChangePct !== null && liquidityChangePct <= -30);
    const wasRugDodged = flaggedHighRisk && severeDrop;

    rows.push({
      address,
      symbol: entry.earliest.symbol.toUpperCase(),
      firstCheckedAt: entry.earliest.createdAt.toISOString(),
      initialPriceUsd: entry.earliest.priceUsd,
      currentPriceUsd: live.priceUsd,
      priceChangePct,
      initialLiquidityUsd: entry.earliest.liquidityUsd,
      currentLiquidityUsd: live.liquidityUsd,
      liquidityChangePct,
      highestRiskFlagged: entry.highestRisk,
      wasRugDodged,
    });
  }

  const highRiskFlaggedCount = rows.filter(
    (r) => r.highestRiskFlagged === "HIGH" || r.highestRiskFlagged === "EXTREME",
  ).length;
  const rugsDodged = rows.filter((r) => r.wasRugDodged);

  const withPriceDelta = rows.filter((r) => r.priceChangePct !== null);
  const sortedByGain = [...withPriceDelta].sort(
    (a, b) => (b.priceChangePct ?? -Infinity) - (a.priceChangePct ?? -Infinity),
  );
  const bestCall =
    sortedByGain[0] && (sortedByGain[0].priceChangePct ?? 0) > 0 ? sortedByGain[0] : null;
  const lastRow = sortedByGain[sortedByGain.length - 1];
  const worstDrop = lastRow && (lastRow.priceChangePct ?? 0) < 0 ? lastRow : null;

  let headline = `Your group checked ${rows.length} Solana token${rows.length === 1 ? "" : "s"} in the last ${windowDays} days.`;
  if (rows.length === 0) {
    headline = `No token checks recorded in the last ${windowDays} days yet — paste a Solana address to start your Wrapped history.`;
  } else if (rugsDodged.length > 0 && bestCall) {
    headline = `Dodged ${rugsDodged.length} high-risk drop${rugsDodged.length === 1 ? "" : "s"} and spotted ${bestCall.symbol} (+${bestCall.priceChangePct?.toFixed(1)}%).`;
  } else if (rugsDodged.length > 0) {
    headline = `Wrapped flagged ${rugsDodged.length} risky token${rugsDodged.length === 1 ? "" : "s"} that dropped 30%+ after your check.`;
  } else if (bestCall) {
    headline = `Top group spot: ${bestCall.symbol} is up +${bestCall.priceChangePct?.toFixed(1)}% since your chat first checked it.`;
  }

  return {
    chatId,
    windowDays,
    generatedAt: new Date().toISOString(),
    totalChecks: snapshots.length,
    uniqueTokens: rows.length,
    highRiskFlaggedCount,
    rugsDodgedCount: rugsDodged.length,
    rugsDodged,
    bestCall,
    worstDrop,
    tokens: rows.sort(
      (a, b) => Math.abs(b.priceChangePct ?? 0) - Math.abs(a.priceChangePct ?? 0),
    ),
    headline,
    attribution: {
      label: COINGECKO_ATTRIBUTION.label,
      url: COINGECKO_ATTRIBUTION.url,
    },
  };
}

export async function buildGroupWrappedDigest(
  chatId: string,
  coingecko: CoinGeckoClient,
  windowDays = 7,
): Promise<GroupWrappedDigest> {
  const since = new Date(Date.now() - windowDays * 24 * 60 * 60 * 1000);
  const snapshots = await prisma.tokenSnapshot.findMany({
    where: {
      chatId,
      createdAt: { gte: since },
    },
    orderBy: { createdAt: "asc" },
    take: 100,
  });

  const uniqueAddresses = Array.from(new Set(snapshots.map((s) => s.tokenAddress))).slice(0, 15);
  const liveByAddress: Record<string, LiveTokenMetrics> = {};

  const results = await Promise.allSettled(
    uniqueAddresses.map(async (addr) => {
      const token = await coingecko.getSolanaToken(addr);
      const attr = token.data.attributes;
      return {
        addr,
        priceUsd: attr.price_usd ? Number(attr.price_usd) : null,
        liquidityUsd: attr.total_reserve_in_usd ? Number(attr.total_reserve_in_usd) : null,
      };
    }),
  );

  for (const r of results) {
    if (r.status === "fulfilled") {
      liveByAddress[r.value.addr] = {
        priceUsd: Number.isFinite(r.value.priceUsd) ? r.value.priceUsd : null,
        liquidityUsd: Number.isFinite(r.value.liquidityUsd) ? r.value.liquidityUsd : null,
      };
    }
  }

  return computeGroupBacktest(chatId, snapshots, liveByAddress, windowDays);
}

export async function buildWalletWrappedDigest(
  address: string,
  coingecko: CoinGeckoClient,
): Promise<WalletWrappedDigest> {
  const [wallet, tradesRes] = await Promise.all([
    analyzeSolanaWallet(address, coingecko),
    coingecko.getSolanaWalletTrades(address).catch(() => null),
  ]);

  let recentTradeCount: number | null = null;
  if (tradesRes && typeof tradesRes === "object" && "data" in tradesRes) {
    const dataField = (tradesRes as { data?: unknown }).data;
    if (Array.isArray(dataField)) {
      recentTradeCount = dataField.length;
    }
  }

  const topHolding = wallet.topHoldings[0];
  let headline = "Your Solana holdings and onchain PnL, summarized in plain English.";
  if (wallet.totalPnlUsd !== null && wallet.totalPnlUsd >= 0) {
    headline = `Net positive PnL (+$${Math.round(wallet.totalPnlUsd).toLocaleString()})${topHolding ? ` led by ${topHolding.symbol}` : ""}.`;
  } else if (wallet.totalPnlUsd !== null) {
    headline = `Net PnL stands at -$${Math.abs(Math.round(wallet.totalPnlUsd)).toLocaleString()}${topHolding ? ` with ${topHolding.symbol} as top holding` : ""}.`;
  } else if (topHolding) {
    headline = `Top tracked holding is ${topHolding.symbol}${wallet.totalBalanceUsd ? ` in an est. $${Math.round(wallet.totalBalanceUsd).toLocaleString()} portfolio` : ""}.`;
  }

  return {
    address,
    generatedAt: new Date().toISOString(),
    wallet,
    recentTradeCount,
    headline,
    attribution: {
      label: COINGECKO_ATTRIBUTION.label,
      url: COINGECKO_ATTRIBUTION.url,
    },
  };
}
