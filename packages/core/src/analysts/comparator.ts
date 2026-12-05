import { COINGECKO_ATTRIBUTION, type CoinGeckoClient } from "../coingecko/client.js";
import type { LLMProvider } from "../llm/types.js";
import { runParallelDataAnalysts } from "./dataAnalysts.js";
import { evaluateSkepticRisk } from "./skeptic.js";
import type { LiquidityAnalysis, MarketAnalysis, SecurityAnalysis, SkepticAssessment } from "./types.js";

export interface TokenSideSummary {
  address: string;
  market: MarketAnalysis;
  liquidity: LiquidityAnalysis;
  security: SecurityAnalysis;
  skeptic: SkepticAssessment;
}

export interface TokenComparisonReport {
  comparedAt: string;
  tokenA: TokenSideSummary;
  tokenB: TokenSideSummary;
  highlights: {
    higherLiquiditySymbol: string | null;
    liquidityMultiple: number | null;
    lowerRiskSymbol: string | null;
    better24hPerformanceSymbol: string | null;
  };
  plainEnglishComparison: string;
  modelUsed: string | null;
  attribution: {
    label: string;
    url: string;
  };
}

export function computeComparisonHighlights(a: TokenSideSummary, b: TokenSideSummary) {
  let higherLiquiditySymbol: string | null = null;
  let liquidityMultiple: number | null = null;
  const liqA = a.liquidity.totalLiquidityUsd;
  const liqB = b.liquidity.totalLiquidityUsd;
  if (liqA !== null && liqB !== null && liqA > 0 && liqB > 0) {
    if (liqA >= liqB) {
      higherLiquiditySymbol = a.market.symbol;
      liquidityMultiple = Number((liqA / liqB).toFixed(2));
    } else {
      higherLiquiditySymbol = b.market.symbol;
      liquidityMultiple = Number((liqB / liqA).toFixed(2));
    }
  }

  let lowerRiskSymbol: string | null = null;
  if (a.skeptic.riskScore < b.skeptic.riskScore) {
    lowerRiskSymbol = a.market.symbol;
  } else if (b.skeptic.riskScore < a.skeptic.riskScore) {
    lowerRiskSymbol = b.market.symbol;
  }

  let better24hPerformanceSymbol: string | null = null;
  const chgA = a.market.priceChange24hPct;
  const chgB = b.market.priceChange24hPct;
  if (chgA !== null && chgB !== null) {
    better24hPerformanceSymbol = chgA >= chgB ? a.market.symbol : b.market.symbol;
  }

  return {
    higherLiquiditySymbol,
    liquidityMultiple,
    lowerRiskSymbol,
    better24hPerformanceSymbol,
  };
}

export async function compareSolanaTokens(
  addressA: string,
  addressB: string,
  deps: { coingecko: CoinGeckoClient; llm: LLMProvider },
): Promise<TokenComparisonReport> {
  const [bundleA, bundleB] = await Promise.all([
    runParallelDataAnalysts(addressA, deps.coingecko),
    runParallelDataAnalysts(addressB, deps.coingecko),
  ]);

  const tokenA: TokenSideSummary = {
    address: addressA,
    market: bundleA.market,
    liquidity: bundleA.liquidity,
    security: bundleA.security,
    skeptic: evaluateSkepticRisk(bundleA),
  };

  const tokenB: TokenSideSummary = {
    address: addressB,
    market: bundleB.market,
    liquidity: bundleB.liquidity,
    security: bundleB.security,
    skeptic: evaluateSkepticRisk(bundleB),
  };

  const highlights = computeComparisonHighlights(tokenA, tokenB);

  let plainEnglishComparison = `${tokenA.market.symbol} (Risk: ${tokenA.skeptic.riskLevel}) vs ${tokenB.market.symbol} (Risk: ${tokenB.skeptic.riskLevel}).`;
  if (highlights.higherLiquiditySymbol && highlights.liquidityMultiple) {
    plainEnglishComparison += ` ${highlights.higherLiquiditySymbol} has ${highlights.liquidityMultiple}x deeper Solana pool liquidity.`;
  }
  if (highlights.lowerRiskSymbol) {
    plainEnglishComparison += ` ${highlights.lowerRiskSymbol} currently scores lower on automated risk flags.`;
  }

  let modelUsed: string | null = null;
  try {
    const res = await deps.llm.complete({
      temperature: 0.15,
      maxTokens: 260,
      messages: [
        {
          role: "system",
          content:
            "You are Wrapped, a plain-English Solana companion. Compare the two tokens strictly using the verified CoinGecko JSON provided. Never invent numbers. Give a crisp 3-sentence beginner-friendly comparison covering liquidity, risk flags, and 24h momentum.",
        },
        {
          role: "user",
          content: JSON.stringify({
            tokenA: {
              symbol: tokenA.market.symbol,
              priceUsd: tokenA.market.priceUsd,
              change24h: tokenA.market.priceChange24hPct,
              liquidityUsd: tokenA.liquidity.totalLiquidityUsd,
              volume24hUsd: tokenA.market.volume24hUsd,
              top10Pct: tokenA.security.top10HolderPct,
              riskLevel: tokenA.skeptic.riskLevel,
              riskScore: tokenA.skeptic.riskScore,
              redFlags: tokenA.skeptic.redFlags.map((f) => f.message),
            },
            tokenB: {
              symbol: tokenB.market.symbol,
              priceUsd: tokenB.market.priceUsd,
              change24h: tokenB.market.priceChange24hPct,
              liquidityUsd: tokenB.liquidity.totalLiquidityUsd,
              volume24hUsd: tokenB.market.volume24hUsd,
              top10Pct: tokenB.security.top10HolderPct,
              riskLevel: tokenB.skeptic.riskLevel,
              riskScore: tokenB.skeptic.riskScore,
              redFlags: tokenB.skeptic.redFlags.map((f) => f.message),
            },
            highlights,
          }),
        },
      ],
    });
    if (res.content) {
      plainEnglishComparison = res.content.trim();
      modelUsed = res.model;
    }
  } catch {
    // Keep deterministic comparison fallback
  }

  return {
    comparedAt: new Date().toISOString(),
    tokenA,
    tokenB,
    highlights,
    plainEnglishComparison,
    modelUsed,
    attribution: {
      label: COINGECKO_ATTRIBUTION.label,
      url: COINGECKO_ATTRIBUTION.url,
    },
  };
}
