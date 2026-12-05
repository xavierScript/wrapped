import { prisma } from "../db/client.js";
import type { TokenInvestigationReport } from "../analysts/types.js";

export interface StoredSnapshotLike {
  tokenAddress: string;
  symbol: string;
  priceUsd: number | null;
  liquidityUsd: number | null;
  top10Pct: number | null;
  riskLevel: string;
  summary: string;
  createdAt: Date;
}

export interface SnapshotDiff {
  previousCheckedAt: string;
  elapsedLabel: string;
  priceDeltaPct: number | null;
  liquidityDeltaPct: number | null;
  top10DeltaPts: number | null;
  riskChanged: { from: string; to: string } | null;
  bullets: string[];
}

export function formatElapsedTime(from: Date, now: Date = new Date()): string {
  const diffMs = Math.max(0, now.getTime() - from.getTime());
  const mins = Math.floor(diffMs / 60_000);
  if (mins < 1) return "just now";
  if (mins < 60) return `${mins}m ago`;
  const hours = Math.floor(mins / 60);
  if (hours < 24) return `${hours}h ago`;
  const days = Math.floor(hours / 24);
  return `${days}d ago`;
}

function pctDelta(prev: number | null, curr: number | null): number | null {
  if (prev === null || curr === null || prev === 0) return null;
  return ((curr - prev) / Math.abs(prev)) * 100;
}

/**
 * Pure deterministic diff comparing a chat's previous investigation snapshot
 * against a fresh live CoinGecko report.
 */
export function computeSnapshotDiff(
  previous: StoredSnapshotLike,
  current: TokenInvestigationReport,
  now: Date = new Date(),
): SnapshotDiff {
  const elapsedLabel = formatElapsedTime(previous.createdAt, now);
  const priceDeltaPct = pctDelta(previous.priceUsd, current.market.priceUsd);
  const liquidityDeltaPct = pctDelta(previous.liquidityUsd, current.liquidity.totalLiquidityUsd);
  const top10DeltaPts =
    previous.top10Pct !== null && current.security.top10HolderPct !== null
      ? current.security.top10HolderPct - previous.top10Pct
      : null;

  const riskChanged =
    previous.riskLevel !== current.skeptic.riskLevel
      ? { from: previous.riskLevel, to: current.skeptic.riskLevel }
      : null;

  const bullets: string[] = [];

  if (priceDeltaPct !== null) {
    const sign = priceDeltaPct >= 0 ? "+" : "";
    bullets.push(`Price ${sign}${priceDeltaPct.toFixed(1)}%`);
  }
  if (liquidityDeltaPct !== null) {
    const sign = liquidityDeltaPct >= 0 ? "+" : "";
    const warn = liquidityDeltaPct <= -15 ? " ⚠️" : "";
    bullets.push(`Liquidity ${sign}${liquidityDeltaPct.toFixed(1)}%${warn}`);
  }
  if (top10DeltaPts !== null && Math.abs(top10DeltaPts) >= 0.5) {
    const sign = top10DeltaPts >= 0 ? "+" : "";
    bullets.push(`Top-10 holders ${sign}${top10DeltaPts.toFixed(1)} pts`);
  }
  if (riskChanged) {
    bullets.push(`Risk ${riskChanged.from} → ${riskChanged.to}`);
  }

  return {
    previousCheckedAt: previous.createdAt.toISOString(),
    elapsedLabel,
    priceDeltaPct,
    liquidityDeltaPct,
    top10DeltaPts,
    riskChanged,
    bullets,
  };
}

export async function isMemoryEnabled(chatId: string): Promise<boolean> {
  const settings = await prisma.groupSettings.findUnique({ where: { chatId } });
  return settings ? settings.memoryEnabled : true;
}

export async function setMemoryEnabled(chatId: string, enabled: boolean): Promise<void> {
  await prisma.groupSettings.upsert({
    where: { chatId },
    update: { memoryEnabled: enabled },
    create: { chatId, memoryEnabled: enabled },
  });
}

export async function getLatestTokenSnapshot(
  chatId: string,
  tokenAddress: string,
): Promise<StoredSnapshotLike | null> {
  return prisma.tokenSnapshot.findFirst({
    where: { chatId, tokenAddress },
    orderBy: { createdAt: "desc" },
  });
}

export async function getRecentChatSnapshots(chatId: string, limit = 10) {
  return prisma.tokenSnapshot.findMany({
    where: { chatId },
    orderBy: { createdAt: "desc" },
    take: limit,
  });
}

/**
 * Persists a group-scoped investigation snapshot if memory is enabled for this chatId.
 * Returns any diff against the immediately preceding snapshot for this (chatId, tokenAddress).
 */
export async function recordAndDiffTokenInvestigation(
  chatId: string,
  report: TokenInvestigationReport,
): Promise<SnapshotDiff | null> {
  if (!chatId) return null;
  const enabled = await isMemoryEnabled(chatId);
  if (!enabled) return null;

  const previous = await getLatestTokenSnapshot(chatId, report.address);

  await prisma.tokenSnapshot.create({
    data: {
      chatId,
      tokenAddress: report.address,
      symbol: report.market.symbol,
      name: report.market.name,
      priceUsd: report.market.priceUsd,
      liquidityUsd: report.liquidity.totalLiquidityUsd,
      fdvUsd: report.market.fdvUsd,
      volume24hUsd: report.market.volume24hUsd,
      top10Pct: report.security.top10HolderPct,
      gtScore: report.security.gtScore,
      riskLevel: report.skeptic.riskLevel,
      summary: report.plainEnglishSummary,
    },
  });

  if (!previous) return null;
  return computeSnapshotDiff(previous, report);
}

/**
 * Clears all stored memory snapshots for a chat (or a single token within that chat).
 */
export async function forgetChatMemory(
  chatId: string,
  tokenAddress?: string,
): Promise<number> {
  const result = await prisma.tokenSnapshot.deleteMany({
    where: tokenAddress ? { chatId, tokenAddress } : { chatId },
  });
  return result.count;
}
