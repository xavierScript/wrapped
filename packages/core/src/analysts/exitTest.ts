import type { CoinGeckoClient } from "../coingecko/client.js";
import { WELL_KNOWN_SOLANA_MINTS, type JupiterSwapClient } from "../jupiter/client.js";
import type {
  RoundTripExitTestResult,
  TopHolderSummary,
  WhaleShockResult,
} from "./types.js";

const INFRA_LABEL_PATTERNS = [
  "raydium",
  "orca",
  "meteora",
  "pool",
  "lp",
  "liquidity",
  "vault",
  "burn",
  "dead",
  "binance",
  "coinbase",
  "okx",
  "bybit",
  "kraken",
  "kucoin",
  "gate.io",
  "jupiter",
  "program",
  "authority",
  "treasury",
  "escrow",
  "staking",
  "lock",
];

function isLikelyInfraHolder(label: string | null | undefined): boolean {
  if (!label) return false;
  const lower = label.toLowerCase();
  return INFRA_LABEL_PATTERNS.some((p) => lower.includes(p));
}

function formatCompactUsd(val: number): string {
  if (val >= 1_000_000_000) return `$${(val / 1_000_000_000).toFixed(2)}B`;
  if (val >= 1_000_000) return `$${(val / 1_000_000).toFixed(2)}M`;
  if (val >= 1_000) return `$${(val / 1_000).toFixed(1)}K`;
  return `$${val.toFixed(0)}`;
}

function parseImpact(val: string | number | undefined): number | null {
  if (val === undefined || val === null || val === "") return null;
  const n = typeof val === "number" ? val : Number(val);
  return Number.isFinite(n) ? n : null;
}

/**
 * Live Jupiter Swap API V2 Round-Trip Exit Test (SOL -> Token -> SOL).
 *
 * CoinGecko's onchain honeypot flag is not available on Solana; running a live
 * forward buy quote followed immediately by a reverse sell quote catches hidden
 * sell taxes, unexitable pools, and severe real-world slippage in plain dollars.
 */
export async function runRoundTripExitTest(
  tokenAddress: string,
  deps: {
    coingecko: CoinGeckoClient;
    jupiter: JupiterSwapClient;
  },
  testAmountUsd = 100,
): Promise<RoundTripExitTestResult> {
  if (tokenAddress === WELL_KNOWN_SOLANA_MINTS.SOL) {
    return {
      status: "NATIVE_SOL",
      testAmountUsd,
      estimatedReturnUsd: testAmountUsd,
      roundTripRetentionPct: 100,
      roundTripLossPct: 0,
      forwardPriceImpactPct: 0,
      reversePriceImpactPct: 0,
      canSellBack: true,
      summary: "SOL is Solana's native asset with deep ecosystem-wide liquidity.",
    };
  }

  let solPriceUsd: number | null = null;
  try {
    const prices = await deps.coingecko.getSimplePrices(["solana"], ["usd"]);
    const p = prices.solana?.usd;
    if (typeof p === "number" && Number.isFinite(p) && p > 0) {
      solPriceUsd = p;
    }
  } catch {
    // Handled below
  }

  if (!solPriceUsd) {
    return {
      status: "UNAVAILABLE",
      testAmountUsd,
      estimatedReturnUsd: null,
      roundTripRetentionPct: null,
      roundTripLossPct: null,
      forwardPriceImpactPct: null,
      reversePriceImpactPct: null,
      canSellBack: false,
      summary: "Could not fetch live SOL reference price to run the $100 round-trip exit test.",
    };
  }

  const solAmountLamports = BigInt(
    Math.max(1_000_000, Math.round((testAmountUsd / solPriceUsd) * 1e9)),
  );

  // Step 1: Forward buy quote (SOL -> Token)
  let forwardOrder;
  try {
    forwardOrder = await deps.jupiter.getOrder({
      inputMint: WELL_KNOWN_SOLANA_MINTS.SOL,
      outputMint: tokenAddress,
      amount: solAmountLamports.toString(),
    });
  } catch {
    return {
      status: "NO_BUY_ROUTE",
      testAmountUsd,
      estimatedReturnUsd: null,
      roundTripRetentionPct: null,
      roundTripLossPct: null,
      forwardPriceImpactPct: null,
      reversePriceImpactPct: null,
      canSellBack: false,
      summary: `Jupiter has no live swap route to buy $${testAmountUsd} of this token right now.`,
    };
  }

  const boughtAtomic = BigInt(forwardOrder.outAmount || "0");
  if (boughtAtomic <= 0n) {
    return {
      status: "NO_BUY_ROUTE",
      testAmountUsd,
      estimatedReturnUsd: null,
      roundTripRetentionPct: null,
      roundTripLossPct: null,
      forwardPriceImpactPct: parseImpact(forwardOrder.priceImpactPct),
      reversePriceImpactPct: null,
      canSellBack: false,
      summary: `Forward buy quote returned zero output for $${testAmountUsd}.`,
    };
  }

  // Step 2: Immediate reverse sell quote (Token -> SOL)
  let reverseOrder;
  try {
    reverseOrder = await deps.jupiter.getOrder({
      inputMint: tokenAddress,
      outputMint: WELL_KNOWN_SOLANA_MINTS.SOL,
      amount: boughtAtomic.toString(),
    });
  } catch {
    return {
      status: "EXIT_TRAP",
      testAmountUsd,
      estimatedReturnUsd: 0,
      roundTripRetentionPct: 0,
      roundTripLossPct: 100,
      forwardPriceImpactPct: parseImpact(forwardOrder.priceImpactPct),
      reversePriceImpactPct: null,
      canSellBack: false,
      summary: `Exit trap warning: you could buy $${testAmountUsd} of this token, but Jupiter found NO live route to sell it back to SOL.`,
    };
  }

  const returnedLamports = BigInt(reverseOrder.outAmount || "0");
  if (returnedLamports <= 0n) {
    return {
      status: "EXIT_TRAP",
      testAmountUsd,
      estimatedReturnUsd: 0,
      roundTripRetentionPct: 0,
      roundTripLossPct: 100,
      forwardPriceImpactPct: parseImpact(forwardOrder.priceImpactPct),
      reversePriceImpactPct: parseImpact(reverseOrder.priceImpactPct),
      canSellBack: false,
      summary: `Exit trap warning: selling back immediately returned 0 SOL.`,
    };
  }

  const rawRetentionPct = (Number(returnedLamports) / Number(solAmountLamports)) * 100;
  const retentionPct = Number(Math.max(0, Math.min(100, rawRetentionPct)).toFixed(2));
  const lossPct = Number(Math.max(0, 100 - retentionPct).toFixed(2));
  const estimatedReturnUsd = Number(((testAmountUsd * retentionPct) / 100).toFixed(2));

  const forwardImpact = parseImpact(forwardOrder.priceImpactPct);
  const reverseImpact = parseImpact(reverseOrder.priceImpactPct);

  if (lossPct >= 25) {
    return {
      status: "EXIT_TRAP",
      testAmountUsd,
      estimatedReturnUsd,
      roundTripRetentionPct: retentionPct,
      roundTripLossPct: lossPct,
      forwardPriceImpactPct: forwardImpact,
      reversePriceImpactPct: reverseImpact,
      canSellBack: true,
      summary: `Exit trap warning: putting in $${testAmountUsd} and selling right away would return only ~$${estimatedReturnUsd.toFixed(2)} (${lossPct.toFixed(1)}% lost to slippage or fees).`,
    };
  }

  if (lossPct >= 6) {
    return {
      status: "HIGH_SLIPPAGE",
      testAmountUsd,
      estimatedReturnUsd,
      roundTripRetentionPct: retentionPct,
      roundTripLossPct: lossPct,
      forwardPriceImpactPct: forwardImpact,
      reversePriceImpactPct: reverseImpact,
      canSellBack: true,
      summary: `High round-trip friction: putting in $${testAmountUsd} and selling right away returns ~$${estimatedReturnUsd.toFixed(2)} (${lossPct.toFixed(1)}% round-trip cost).`,
    };
  }

  return {
    status: "PASS",
    testAmountUsd,
    estimatedReturnUsd,
    roundTripRetentionPct: retentionPct,
    roundTripLossPct: lossPct,
    forwardPriceImpactPct: forwardImpact,
    reversePriceImpactPct: reverseImpact,
    canSellBack: true,
    summary: `If you put in $${testAmountUsd} and sold right away, you'd get back ~$${estimatedReturnUsd.toFixed(2)} (${lossPct.toFixed(1)}% round-trip cost).`,
  };
}

/**
 * Compares the largest non-infrastructure wallet's USD holdings against total Solana pool liquidity.
 * Translates abstract concentration numbers into concrete exit shock risk for beginners.
 */
export function computeWhaleShock(
  topHolders: TopHolderSummary[],
  totalLiquidityUsd: number | null,
): WhaleShockResult | null {
  if (!totalLiquidityUsd || totalLiquidityUsd <= 0 || topHolders.length === 0) {
    return null;
  }

  const candidate = topHolders.find(
    (h) =>
      !isLikelyInfraHolder(h.label) &&
      h.valueUsd !== null &&
      Number.isFinite(h.valueUsd) &&
      h.valueUsd > 0,
  );

  if (!candidate || candidate.valueUsd === null) {
    return null;
  }

  const multiple = Number((candidate.valueUsd / totalLiquidityUsd).toFixed(2));
  const whaleUsdStr = formatCompactUsd(candidate.valueUsd);
  const poolUsdStr = formatCompactUsd(totalLiquidityUsd);

  if (multiple >= 2) {
    return {
      topHolderAddress: candidate.address,
      topHolderLabel: candidate.label,
      topHolderValueUsd: candidate.valueUsd,
      topHolderPct: candidate.percentage,
      poolLiquidityUsd: totalLiquidityUsd,
      whaleToLiquidityMultiple: multiple,
      severity: "CRITICAL",
      summary: `The largest non-pool wallet holds ${whaleUsdStr} — ${multiple}× the entire ${poolUsdStr} liquidity pool. One sell could heavily crash the price.`,
    };
  }

  if (multiple >= 0.75) {
    return {
      topHolderAddress: candidate.address,
      topHolderLabel: candidate.label,
      topHolderValueUsd: candidate.valueUsd,
      topHolderPct: candidate.percentage,
      poolLiquidityUsd: totalLiquidityUsd,
      whaleToLiquidityMultiple: multiple,
      severity: "WARNING",
      summary: `The largest non-pool wallet holds ${whaleUsdStr} (${multiple}× total pool liquidity). A large sell could cause sharp slippage.`,
    };
  }

  return {
    topHolderAddress: candidate.address,
    topHolderLabel: candidate.label,
    topHolderValueUsd: candidate.valueUsd,
    topHolderPct: candidate.percentage,
    poolLiquidityUsd: totalLiquidityUsd,
    whaleToLiquidityMultiple: multiple,
    severity: "LOW",
    summary: `Largest non-pool wallet holds ${whaleUsdStr} (${multiple}× pool liquidity) — modest relative to available pool depth.`,
  };
}
