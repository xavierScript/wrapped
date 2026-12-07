import {
  COINGECKO_ATTRIBUTION,
  type CoinGeckoClient,
  type OnchainPoolsResponse,
} from "../coingecko/client.js";
import { WELL_KNOWN_SOLANA_MINTS } from "../jupiter/client.js";
import { isLikelySolanaAddress } from "../utils/context.js";

export interface RadarPoolToken {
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

export interface SolanaRadarFeed {
  fetchedAt: string;
  activePools: RadarPoolToken[];
  freshLaunches: RadarPoolToken[];
  attribution: {
    label: string;
    url: string;
  };
}

const SKIP_BASE_MINTS = new Set<string>([
  WELL_KNOWN_SOLANA_MINTS.SOL,
  WELL_KNOWN_SOLANA_MINTS.USDC,
  WELL_KNOWN_SOLANA_MINTS.USDT,
]);

function toNum(v: unknown): number | null {
  if (v === null || v === undefined || v === "") return null;
  const n = typeof v === "number" ? v : Number(v);
  return Number.isFinite(n) ? n : null;
}

function extractRadarTokens(
  res: OnchainPoolsResponse,
  mode: "active" | "fresh",
  limit = 5,
  nowMs = Date.now(),
): RadarPoolToken[] {
  const includedMap = new Map<string, Record<string, unknown>>();
  for (const item of res.included ?? []) {
    includedMap.set(item.id, item.attributes);
  }

  const seenMints = new Set<string>();
  const out: RadarPoolToken[] = [];

  for (const pool of res.data ?? []) {
    if (out.length >= limit) break;
    const baseId = pool.relationships?.base_token?.data?.id ?? "";
    if (!baseId.startsWith("solana_")) continue;
    const address = baseId.slice("solana_".length);
    if (!isLikelySolanaAddress(address) || SKIP_BASE_MINTS.has(address) || seenMints.has(address)) {
      continue;
    }

    const tokenMeta = includedMap.get(baseId);
    const poolAttr = pool.attributes;
    const symbol = String(
      tokenMeta?.symbol ?? poolAttr.name.split("/")[0]?.trim() ?? "TOKEN",
    ).toUpperCase();
    // Skip homoglyph / non-ASCII spoof tickers (e.g. Cyrillic/Cherokee fake USDT) in Active Pools
    if (mode === "active" && !/^[\x20-\x7E]+$/.test(symbol)) {
      continue;
    }
    const name = String(tokenMeta?.name ?? symbol);
    const imageUrl = typeof tokenMeta?.image_url === "string" ? tokenMeta.image_url : null;

    const liquidityUsd = toNum(poolAttr.reserve_in_usd);
    const volume24hUsd = toNum(poolAttr.volume_usd?.h24);
    const priceUsd = toNum(poolAttr.base_token_price_usd);
    const priceChange24hPct = toNum(poolAttr.price_change_percentage?.h24);

    let poolAgeHours: number | null = null;
    if (poolAttr.pool_created_at) {
      const created = Date.parse(poolAttr.pool_created_at);
      if (Number.isFinite(created)) {
        poolAgeHours = Math.max(0, (nowMs - created) / (1000 * 60 * 60));
      }
    }

    const tag: RadarPoolToken["tag"] =
      liquidityUsd !== null && liquidityUsd < 35_000
        ? "Thin Liquidity"
        : mode === "fresh"
          ? "Fresh Launch"
          : "Liquid & Active";

    seenMints.add(address);
    out.push({
      address,
      symbol,
      name,
      imageUrl,
      poolName: poolAttr.name,
      dex: pool.relationships?.dex?.data?.id ?? null,
      priceUsd,
      priceChange24hPct,
      liquidityUsd,
      volume24hUsd,
      poolAgeHours,
      tag,
    });
  }

  return out;
}

let cachedFeed: { feed: SolanaRadarFeed; expiresAt: number } | null = null;
const RADAR_CACHE_TTL_MS = 60_000;

/**
 * Fetches live Solana pools using CoinGecko Analyst's /onchain/pools/megafilter endpoint,
 * returning both Active Liquid pools and Fresh Launches (<48h) with a 60s cache.
 */
export async function getSolanaRadarFeed(
  coingecko: CoinGeckoClient,
  forceRefresh = false,
): Promise<SolanaRadarFeed> {
  if (!forceRefresh && cachedFeed && Date.now() < cachedFeed.expiresAt) {
    return cachedFeed.feed;
  }

  const [activeRes, freshRes] = await Promise.allSettled([
    coingecko.getSolanaMegafilterPools({
      reserveUsdMin: 100_000,
      h24VolumeUsdMin: 50_000,
      checks: "on_coingecko,good_gt_score",
      sort: "h24_volume_usd_desc",
    }),
    coingecko.getSolanaMegafilterPools({
      poolCreatedHourMax: 48,
      h24VolumeUsdMin: 5_000,
      sort: "h24_volume_usd_desc",
    }),
  ]);

  const activePools =
    activeRes.status === "fulfilled" ? extractRadarTokens(activeRes.value, "active", 5) : [];
  const freshLaunches =
    freshRes.status === "fulfilled" ? extractRadarTokens(freshRes.value, "fresh", 5) : [];

  const feed: SolanaRadarFeed = {
    fetchedAt: new Date().toISOString(),
    activePools,
    freshLaunches,
    attribution: {
      label: COINGECKO_ATTRIBUTION.label,
      url: COINGECKO_ATTRIBUTION.url,
    },
  };

  cachedFeed = { feed, expiresAt: Date.now() + RADAR_CACHE_TTL_MS };
  return feed;
}
