import type {
  CoinGeckoClient,
  OnchainPoolsResponse,
  OnchainTokenInfoResponse,
  OnchainTokenResponse,
  OnchainTopHoldersResponse,
  OnchainTradesResponse,
} from "../coingecko/client.js";
import type {
  LiquidityAnalysis,
  MarketAnalysis,
  SecurityAnalysis,
  TopHolderSummary,
} from "./types.js";

function toNumber(val: string | number | null | undefined): number | null {
  if (val === null || val === undefined || val === "") return null;
  const parsed = typeof val === "number" ? val : Number(val);
  return Number.isFinite(parsed) ? parsed : null;
}

export function parseAuthorityFlag(
  authority: string | boolean | null | undefined,
): boolean | null {
  if (authority === undefined) return null;
  if (authority === null || authority === false) return false;
  if (authority === true) return true;
  const normalized = authority.trim().toLowerCase();
  if (!normalized || normalized === "unknown" || normalized === "n/a") {
    return null;
  }
  if (
    normalized === "none" ||
    normalized === "null" ||
    normalized === "revoked" ||
    normalized === "no" ||
    normalized === "false" ||
    normalized === "disabled" ||
    normalized === "0"
  ) {
    return false;
  }
  return true;
}

export function parseHoneypotFlag(value: boolean | string | null | undefined): boolean | null {
  if (value === true) return true;
  if (value === false) return false;
  if (typeof value === "string") {
    const normalized = value.trim().toLowerCase();
    if (normalized === "yes" || normalized === "true" || normalized === "1") return true;
    if (normalized === "no" || normalized === "false" || normalized === "0") return false;
  }
  return null;
}

export interface RawAnalystBundle {
  market: MarketAnalysis;
  liquidity: LiquidityAnalysis;
  security: SecurityAnalysis;
  dataLimitations: string[];
}

/**
 * Runs 3 parallel CoinGecko Pro data analysts for a Solana token address:
 * 1. Market Analyst (token price, FDV, market cap, volume)
 * 2. Liquidity & Flow Analyst (top pools, pool age, 24h txns, recent trades)
 * 3. Security & Holder Analyst (GT Score, authorities, holder distribution, top 10 PnL)
 *
 * Uses Promise.allSettled so partial API availability never crashes an investigation
 * and missing signals are explicitly reported as dataLimitations.
 */
export async function runParallelDataAnalysts(
  address: string,
  coingecko: CoinGeckoClient,
  nowMs: number = Date.now(),
): Promise<RawAnalystBundle> {
  const dataLimitations: string[] = [];

  const [tokenRes, infoRes, poolsRes, holdersRes] = await Promise.allSettled([
    coingecko.getSolanaToken(address),
    coingecko.getSolanaTokenInfo(address),
    coingecko.getSolanaTokenTopPools(address, 1),
    coingecko.getSolanaTokenTopHolders(address, { holders: 10, includePnl: true }),
  ]);

  const tokenData: OnchainTokenResponse | null =
    tokenRes.status === "fulfilled" ? tokenRes.value : null;
  const infoData: OnchainTokenInfoResponse | null =
    infoRes.status === "fulfilled" ? infoRes.value : null;
  const poolsData: OnchainPoolsResponse | null =
    poolsRes.status === "fulfilled" ? poolsRes.value : null;
  const holdersData: OnchainTopHoldersResponse | null =
    holdersRes.status === "fulfilled" ? holdersRes.value : null;

  if (!tokenData && !infoData && !poolsData) {
    throw new Error(
      `Token ${address} could not be found on CoinGecko Solana onchain endpoints.`,
    );
  }

  const tokenAttr = tokenData?.data?.attributes;
  const infoAttr = infoData?.data?.attributes;
  const pools = poolsData?.data ?? [];
  const topPool = pools[0];
  const topPoolAttr = topPool?.attributes;

  // Fetch recent trades on the most liquid pool for buy/sell pressure
  let tradesData: OnchainTradesResponse | null = null;
  if (topPoolAttr?.address) {
    try {
      tradesData = await coingecko.getSolanaPoolTrades(topPoolAttr.address);
    } catch {
      dataLimitations.push("Recent pool trades were temporarily unavailable.");
    }
  } else {
    dataLimitations.push("No active DEX pool was returned for recent trade flow.");
  }

  if (!infoData) {
    dataLimitations.push("Token security & metadata info endpoint returned no data.");
  }
  if (!holdersData) {
    dataLimitations.push("Top holder distribution & PnL data is unavailable for this token.");
  }

  // 1. Market Analyst
  const priceUsd =
    toNumber(tokenAttr?.price_usd) ?? toNumber(topPoolAttr?.base_token_price_usd);
  const fdvUsd = toNumber(tokenAttr?.fdv_usd) ?? toNumber(topPoolAttr?.fdv_usd);
  const marketCapUsd =
    toNumber(tokenAttr?.market_cap_usd) ?? toNumber(topPoolAttr?.market_cap_usd);
  const volume24hUsd =
    toNumber(tokenAttr?.volume_usd?.h24) ?? toNumber(topPoolAttr?.volume_usd?.h24);

  const market: MarketAnalysis = {
    address,
    name: tokenAttr?.name ?? infoAttr?.name ?? "Unknown Token",
    symbol: (tokenAttr?.symbol ?? infoAttr?.symbol ?? "TOKEN").toUpperCase(),
    imageUrl: tokenAttr?.image_url ?? infoAttr?.image_url ?? null,
    coingeckoCoinId: tokenAttr?.coingecko_coin_id ?? infoAttr?.coingecko_coin_id ?? null,
    priceUsd,
    priceChange24hPct: toNumber(topPoolAttr?.price_change_percentage?.h24),
    priceChange1hPct: toNumber(topPoolAttr?.price_change_percentage?.h1),
    fdvUsd,
    marketCapUsd,
    volume24hUsd,
  };

  // 2. Liquidity & Flow Analyst
  const summedPoolLiquidity = pools.reduce(
    (sum, p) => sum + (toNumber(p.attributes.reserve_in_usd) ?? 0),
    0,
  );
  const totalLiquidityUsd =
    toNumber(tokenAttr?.total_reserve_in_usd) ??
    (summedPoolLiquidity > 0 ? summedPoolLiquidity : null);
  const topPoolLiquidityUsd = toNumber(topPoolAttr?.reserve_in_usd);

  let topPoolAgeHours: number | null = null;
  if (topPoolAttr?.pool_created_at) {
    const createdMs = Date.parse(topPoolAttr.pool_created_at);
    if (Number.isFinite(createdMs)) {
      topPoolAgeHours = Math.max(0, (nowMs - createdMs) / (1000 * 60 * 60));
    }
  }

  const liquidityToFdvRatio =
    totalLiquidityUsd !== null && fdvUsd !== null && fdvUsd > 0
      ? totalLiquidityUsd / fdvUsd
      : null;

  let recentBuyVolumeUsd: number | null = null;
  let recentSellVolumeUsd: number | null = null;
  let sellPressurePct: number | null = null;

  if (tradesData?.data && tradesData.data.length > 0) {
    let buyVol = 0;
    let sellVol = 0;
    for (const trade of tradesData.data) {
      const vol = toNumber(trade.attributes.volume_in_usd) ?? 0;
      if (trade.attributes.kind === "sell") {
        sellVol += vol;
      } else if (trade.attributes.kind === "buy") {
        buyVol += vol;
      }
    }
    recentBuyVolumeUsd = buyVol;
    recentSellVolumeUsd = sellVol;
    const totalRecent = buyVol + sellVol;
    sellPressurePct = totalRecent > 0 ? (sellVol / totalRecent) * 100 : null;
  }

  const liquidity: LiquidityAnalysis = {
    totalLiquidityUsd,
    topPoolAddress: topPoolAttr?.address ?? null,
    topPoolName: topPoolAttr?.name ?? null,
    topPoolDex: topPool?.relationships?.dex?.data?.id ?? null,
    topPoolLiquidityUsd,
    topPoolAgeHours,
    liquidityToFdvRatio,
    buys24h: topPoolAttr?.transactions?.h24?.buys ?? null,
    sells24h: topPoolAttr?.transactions?.h24?.sells ?? null,
    recentBuyVolumeUsd,
    recentSellVolumeUsd,
    sellPressurePct,
    poolCount: pools.length,
  };

  // 3. Security & Holder Analyst
  const topHoldersRaw = holdersData?.data?.attributes?.holders ?? [];
  const topHolders: TopHolderSummary[] = topHoldersRaw.slice(0, 10).map((h) => ({
    rank: h.rank,
    address: h.address,
    label: h.label,
    percentage: toNumber(h.percentage),
    valueUsd: toNumber(h.value),
    unrealizedPnlPct: toNumber(h.unrealized_pnl_percentage),
  }));

  const top10FromInfo = toNumber(infoAttr?.holders?.distribution_percentage?.top_10);
  const top10FromHolders =
    topHolders.length > 0
      ? topHolders.reduce((acc, h) => acc + (h.percentage ?? 0), 0)
      : null;

  const launchpadGraduated =
    infoAttr?.launchpad_details &&
    typeof infoAttr.launchpad_details === "object" &&
    "completed" in infoAttr.launchpad_details
      ? Boolean((infoAttr.launchpad_details as { completed?: unknown }).completed)
      : null;

  const security: SecurityAnalysis = {
    gtScore: toNumber(infoAttr?.gt_score),
    mintAuthorityActive: parseAuthorityFlag(infoAttr?.mint_authority),
    freezeAuthorityActive: parseAuthorityFlag(infoAttr?.freeze_authority),
    isHoneypot: parseHoneypotFlag(infoAttr?.is_honeypot),
    holderCount: infoAttr?.holders?.count ?? null,
    top10HolderPct: top10FromInfo ?? top10FromHolders,
    topHolders,
    launchpadGraduated,
  };

  return {
    market,
    liquidity,
    security,
    dataLimitations,
  };
}
