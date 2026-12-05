export interface G1StreamTick {
  c: "G1";
  n: string; // network e.g. "solana"
  ta: string; // token address
  p?: number; // price usd
  pp?: number; // 24h price change %
  m?: number; // market cap
  v?: number; // 24h volume
  r?: number; // top pool liquidity reserve usd
  tr?: number; // total liquidity reserve usd
  pa?: string; // top pool address
  t?: number; // unix timestamp
}

export interface WatchItemState {
  id: string;
  chatId: string;
  tokenAddress: string;
  symbol: string;
  baselinePriceUsd: number | null;
  baselineLiquidityUsd: number | null;
  priceAlertPct: number;
  liquidityDropPct: number;
  lastAlertAt: Date | null;
}

export interface WatchAlertTrigger {
  watchItemId: string;
  chatId: string;
  tokenAddress: string;
  symbol: string;
  kind: "liquidity_drop" | "price_surge" | "price_drop";
  currentPriceUsd: number | null;
  currentLiquidityUsd: number | null;
  priceDeltaPct: number | null;
  liquidityDeltaPct: number | null;
  headline: string;
  explanation: string;
}

const DEFAULT_COOLDOWN_MS = 30 * 60 * 1000; // 30 minutes

/**
 * Pure deterministic alert evaluator for CoinGecko G1 WebSocket ticks.
 * Prioritizes liquidity drops (highest consumer safety signal), then sharp price swings.
 */
export function evaluateWatchAlert(
  item: WatchItemState,
  tick: G1StreamTick,
  nowMs: number = Date.now(),
  cooldownMs: number = DEFAULT_COOLDOWN_MS,
): WatchAlertTrigger | null {
  if (item.lastAlertAt && nowMs - item.lastAlertAt.getTime() < cooldownMs) {
    return null;
  }

  const currentPriceUsd = typeof tick.p === "number" && Number.isFinite(tick.p) ? tick.p : null;
  const currentLiquidityUsd =
    typeof tick.tr === "number" && Number.isFinite(tick.tr)
      ? tick.tr
      : typeof tick.r === "number" && Number.isFinite(tick.r)
        ? tick.r
        : null;

  const priceDeltaPct =
    item.baselinePriceUsd && item.baselinePriceUsd > 0 && currentPriceUsd !== null
      ? ((currentPriceUsd - item.baselinePriceUsd) / item.baselinePriceUsd) * 100
      : null;

  const liquidityDeltaPct =
    item.baselineLiquidityUsd && item.baselineLiquidityUsd > 0 && currentLiquidityUsd !== null
      ? ((currentLiquidityUsd - item.baselineLiquidityUsd) / item.baselineLiquidityUsd) * 100
      : null;

  // 1. Liquidity drop alert (highest priority)
  if (liquidityDeltaPct !== null && liquidityDeltaPct <= -Math.abs(item.liquidityDropPct)) {
    return {
      watchItemId: item.id,
      chatId: item.chatId,
      tokenAddress: item.tokenAddress,
      symbol: item.symbol,
      kind: "liquidity_drop",
      currentPriceUsd,
      currentLiquidityUsd,
      priceDeltaPct,
      liquidityDeltaPct,
      headline: `💧 Liquidity Drop Alert: ${item.symbol}`,
      explanation: `Tracked Solana pool liquidity dropped ${Math.abs(liquidityDeltaPct).toFixed(1)}% from your baseline (now ~$${Math.round(currentLiquidityUsd ?? 0).toLocaleString()}). Thinner liquidity increases slippage and exit risk.`,
    };
  }

  // 2. Price move alert (surge or drop)
  if (priceDeltaPct !== null && Math.abs(priceDeltaPct) >= Math.abs(item.priceAlertPct)) {
    const isUp = priceDeltaPct > 0;
    return {
      watchItemId: item.id,
      chatId: item.chatId,
      tokenAddress: item.tokenAddress,
      symbol: item.symbol,
      kind: isUp ? "price_surge" : "price_drop",
      currentPriceUsd,
      currentLiquidityUsd,
      priceDeltaPct,
      liquidityDeltaPct,
      headline: isUp
        ? `📈 Price Surge Alert: ${item.symbol}`
        : `📉 Price Drop Alert: ${item.symbol}`,
      explanation: `${item.symbol} moved ${isUp ? "+" : ""}${priceDeltaPct.toFixed(1)}% since your watchlist baseline.${
        currentLiquidityUsd !== null
          ? ` Total tracked pool liquidity is ~$${Math.round(currentLiquidityUsd).toLocaleString()}.`
          : ""
      }`,
    };
  }

  return null;
}
