import { COINGECKO_ATTRIBUTION, type CoinGeckoClient } from "../coingecko/client.js";

export interface WalletHoldingItem {
  symbol: string;
  name: string | null;
  network: string;
  address: string | null;
  amount: number | null;
  valueUsd: number | null;
}

export interface WalletReport {
  address: string;
  checkedAt: string;
  totalBalanceUsd: number | null;
  realizedPnlUsd: number | null;
  unrealizedPnlUsd: number | null;
  totalPnlUsd: number | null;
  winRatePct: number | null;
  topHoldings: WalletHoldingItem[];
  dataNotes: string[];
  attribution: {
    label: string;
    url: string;
  };
}

function asNumber(val: unknown): number | null {
  if (typeof val === "number" && Number.isFinite(val)) return val;
  if (typeof val === "string" && val.trim() !== "") {
    const n = Number(val);
    return Number.isFinite(n) ? n : null;
  }
  return null;
}

function asRecord(val: unknown): Record<string, unknown> | null {
  return val && typeof val === "object" && !Array.isArray(val)
    ? (val as Record<string, unknown>)
    : null;
}

/**
 * Fetches wallet token balances and realized/unrealized PnL using CoinGecko Analyst
 * Wallet endpoints (/onchain/wallets/{address}/balances & /pnl).
 */
export async function analyzeSolanaWallet(
  address: string,
  coingecko: CoinGeckoClient,
): Promise<WalletReport> {
  const dataNotes: string[] = [];

  const [balancesRes, pnlRes] = await Promise.allSettled([
    coingecko.getWalletBalances(address),
    coingecko.getWalletPnl(address),
  ]);

  let totalBalanceUsd: number | null = null;
  const topHoldings: WalletHoldingItem[] = [];

  if (balancesRes.status === "fulfilled") {
    const root = asRecord(balancesRes.value);
    const data = asRecord(root?.data) ?? root;
    const attrs = asRecord(data?.attributes) ?? data;

    totalBalanceUsd =
      asNumber(attrs?.total_value_usd) ??
      asNumber(attrs?.total_balance_usd) ??
      asNumber(attrs?.net_worth_usd);

    const rawTokens =
      (Array.isArray(attrs?.tokens) ? attrs.tokens : null) ??
      (Array.isArray(attrs?.balances) ? attrs.balances : null) ??
      (Array.isArray(root?.data) ? root.data : []);

    for (const item of rawTokens) {
      const rec = asRecord(item);
      const itemAttr = asRecord(rec?.attributes) ?? rec;
      if (!itemAttr) continue;
      const valueUsd =
        asNumber(itemAttr.value_usd) ??
        asNumber(itemAttr.usd_value) ??
        asNumber(itemAttr.balance_usd);
      const amount =
        asNumber(itemAttr.amount) ??
        asNumber(itemAttr.balance) ??
        asNumber(itemAttr.quantity);
      const symbol = String(itemAttr.symbol ?? itemAttr.token_symbol ?? "TOKEN").toUpperCase();
      topHoldings.push({
        symbol,
        name: typeof itemAttr.name === "string" ? itemAttr.name : null,
        network: String(itemAttr.network ?? itemAttr.network_id ?? "solana"),
        address:
          typeof itemAttr.address === "string"
            ? itemAttr.address
            : typeof itemAttr.token_address === "string"
              ? itemAttr.token_address
              : null,
        amount,
        valueUsd,
      });
    }

    topHoldings.sort((a, b) => (b.valueUsd ?? 0) - (a.valueUsd ?? 0));
    if (totalBalanceUsd === null && topHoldings.length > 0) {
      const sum = topHoldings.reduce((acc, h) => acc + (h.valueUsd ?? 0), 0);
      if (sum > 0) totalBalanceUsd = sum;
    }
  } else {
    dataNotes.push("Wallet token balances could not be retrieved from CoinGecko.");
  }

  let realizedPnlUsd: number | null = null;
  let unrealizedPnlUsd: number | null = null;
  let totalPnlUsd: number | null = null;
  let winRatePct: number | null = null;

  if (pnlRes.status === "fulfilled") {
    const root = asRecord(pnlRes.value);
    const data = asRecord(root?.data) ?? root;
    const attrs = asRecord(data?.attributes) ?? data;
    const summary = asRecord(attrs?.summary) ?? attrs;

    realizedPnlUsd =
      asNumber(summary?.realized_pnl_usd) ?? asNumber(summary?.total_realized_pnl_usd);
    unrealizedPnlUsd =
      asNumber(summary?.unrealized_pnl_usd) ?? asNumber(summary?.total_unrealized_pnl_usd);
    totalPnlUsd =
      asNumber(summary?.total_pnl_usd) ??
      (realizedPnlUsd !== null && unrealizedPnlUsd !== null
        ? realizedPnlUsd + unrealizedPnlUsd
        : null);
    winRatePct = asNumber(summary?.win_rate) ?? asNumber(summary?.win_rate_percentage);
    if (winRatePct === null && Array.isArray(attrs?.token_stats) && attrs.token_stats.length > 0) {
      let profitable = 0;
      let counted = 0;
      for (const stat of attrs.token_stats) {
        const rec = asRecord(stat);
        if (!rec) continue;
        const r = asNumber(rec.realized_pnl_usd) ?? 0;
        const u = asNumber(rec.unrealized_pnl_usd) ?? 0;
        const net = r + u;
        if (net !== 0) {
          counted += 1;
          if (net > 0) profitable += 1;
        }
      }
      if (counted > 0) {
        winRatePct = Number(((profitable / counted) * 100).toFixed(1));
      }
    }
  } else {
    dataNotes.push("Wallet PnL metrics were unavailable for this address.");
  }

  return {
    address,
    checkedAt: new Date().toISOString(),
    totalBalanceUsd,
    realizedPnlUsd,
    unrealizedPnlUsd,
    totalPnlUsd,
    winRatePct,
    topHoldings: topHoldings.slice(0, 6),
    dataNotes,
    attribution: {
      label: COINGECKO_ATTRIBUTION.label,
      url: COINGECKO_ATTRIBUTION.url,
    },
  };
}
