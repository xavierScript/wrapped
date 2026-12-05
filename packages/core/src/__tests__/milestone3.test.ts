import { describe, expect, it, vi } from "vitest";
import { computeSnapshotDiff, formatElapsedTime } from "../memory/communityMemory.js";
import { evaluateWatchAlert } from "../watchers/alertEvaluator.js";
import { extractTokenFromScreenshot, transcribeVoiceNote } from "../multimodal/extractor.js";
import type { LLMProvider } from "../llm/types.js";
import type { TokenInvestigationReport } from "../analysts/types.js";

describe("Community Intelligence Memory diffing", () => {
  it("computes price, liquidity drop, top-10 shift, and risk transition cleanly", () => {
    const now = new Date("2026-12-05T12:00:00Z");
    const prevDate = new Date("2026-12-05T09:00:00Z");

    expect(formatElapsedTime(prevDate, now)).toBe("3h ago");

    const currentReport: TokenInvestigationReport = {
      address: "JUPyiwrYJFskUPiHa7hkeR8VUtAeFoSYbKedZNsDvCN",
      investigatedAt: now.toISOString(),
      market: {
        address: "JUPyiwrYJFskUPiHa7hkeR8VUtAeFoSYbKedZNsDvCN",
        name: "Jupiter",
        symbol: "JUP",
        imageUrl: null,
        coingeckoCoinId: "jupiter-exchange-solana",
        priceUsd: 1.15,
        priceChange24hPct: 15,
        priceChange1hPct: 2,
        fdvUsd: 11_500_000_000,
        marketCapUsd: 1_500_000_000,
        volume24hUsd: 90_000_000,
      },
      liquidity: {
        totalLiquidityUsd: 800_000,
        topPoolAddress: "p1",
        topPoolName: "JUP/USDC",
        topPoolDex: "meteora",
        topPoolLiquidityUsd: 800_000,
        topPoolAgeHours: 1000,
        liquidityToFdvRatio: 0.0001,
        buys24h: 500,
        sells24h: 400,
        recentBuyVolumeUsd: 1000,
        recentSellVolumeUsd: 900,
        sellPressurePct: 47,
        poolCount: 3,
      },
      security: {
        gtScore: 80,
        mintAuthorityActive: false,
        freezeAuthorityActive: false,
        isHoneypot: false,
        holderCount: 300_000,
        top10HolderPct: 35,
        topHolders: [],
        launchpadGraduated: null,
      },
      skeptic: {
        riskLevel: "MODERATE",
        riskScore: 34,
        redFlags: [],
        positives: [],
        dataLimitations: [],
      },
      plainEnglishSummary: "Summary",
      skepticVerdict: "Verdict",
      modelUsed: "google/gemini-2.5-flash",
      deepMode: false,
      attribution: { label: "Data by CoinGecko", url: "https://www.coingecko.com/en/api" },
    };

    const diff = computeSnapshotDiff(
      {
        tokenAddress: currentReport.address,
        symbol: "JUP",
        priceUsd: 1.0,
        liquidityUsd: 1_000_000,
        top10Pct: 30,
        riskLevel: "LOW",
        summary: "Earlier check",
        createdAt: prevDate,
      },
      currentReport,
      now,
    );

    expect(diff.elapsedLabel).toBe("3h ago");
    expect(diff.priceDeltaPct).toBeCloseTo(15, 1);
    expect(diff.liquidityDeltaPct).toBeCloseTo(-20, 1);
    expect(diff.top10DeltaPts).toBeCloseTo(5, 1);
    expect(diff.riskChanged).toEqual({ from: "LOW", to: "MODERATE" });
    expect(diff.bullets.some((b) => b.includes("Liquidity -20.0% ⚠️"))).toBe(true);
    expect(diff.bullets.some((b) => b.includes("Risk LOW → MODERATE"))).toBe(true);
  });
});

describe("Proactive Watchlist Alert Evaluator (CoinGecko G1)", () => {
  const baseItem = {
    id: "w1",
    chatId: "-100123",
    tokenAddress: "DezXAZ8z7PnrnRJjz3wXBoRgixCa6xjnB7YaB1pPB263",
    symbol: "BONK",
    baselinePriceUsd: 0.00002,
    baselineLiquidityUsd: 1_000_000,
    priceAlertPct: 10,
    liquidityDropPct: 15,
    lastAlertAt: null,
  };

  it("prioritizes liquidity drop alert when total reserve drops >= 15%", () => {
    const alert = evaluateWatchAlert(baseItem, {
      c: "G1",
      n: "solana",
      ta: baseItem.tokenAddress,
      p: 0.000017,
      tr: 800_000,
    });
    expect(alert?.kind).toBe("liquidity_drop");
    expect(alert?.liquidityDeltaPct).toBeCloseTo(-20, 1);
  });

  it("fires price surge alert when price rises >= threshold and liquidity is stable", () => {
    const alert = evaluateWatchAlert(baseItem, {
      c: "G1",
      n: "solana",
      ta: baseItem.tokenAddress,
      p: 0.000023,
      tr: 1_020_000,
    });
    expect(alert?.kind).toBe("price_surge");
    expect(alert?.priceDeltaPct).toBeCloseTo(15, 1);
  });

  it("suppresses alerts during cooldown window", () => {
    const now = Date.now();
    const alert = evaluateWatchAlert(
      { ...baseItem, lastAlertAt: new Date(now - 5 * 60_000) },
      {
        c: "G1",
        n: "solana",
        ta: baseItem.tokenAddress,
        p: 0.00003,
        tr: 500_000,
      },
      now,
    );
    expect(alert).toBeNull();
  });
});

describe("Multimodal voice & screenshot extractors", () => {
  it("parses voice note transcription cleanly", async () => {
    const llm: LLMProvider = {
      defaultModel: "google/gemini-2.5-flash",
      deepModel: "google/gemini-2.5-flash",
      complete: vi.fn().mockResolvedValue({
        content: JSON.stringify({
          transcript: "Hey Wrapped, is JUP safe to buy right now?",
          tokenQuery: "JUP",
        }),
        toolCalls: [],
        model: "google/gemini-2.5-flash",
      }),
    };

    const res = await transcribeVoiceNote("ZmFrZWF1ZGlv", "ogg", llm);
    expect(res.transcript).toContain("is JUP safe");
    expect(res.tokenQuery).toBe("JUP");
  });

  it("rejects malformed token addresses from screenshots while preserving valid ticker", async () => {
    const llm: LLMProvider = {
      defaultModel: "google/gemini-2.5-flash",
      deepModel: "google/gemini-2.5-flash",
      complete: vi.fn().mockResolvedValue({
        content: JSON.stringify({
          isCryptoRelated: true,
          tokenAddress: "0xNotASolanaAddress123456789012345678901234",
          tokenSymbol: "$wif",
          tokenName: "dogwifhat",
          userQuestion: "Check this chart",
        }),
        toolCalls: [],
        model: "google/gemini-2.5-flash",
      }),
    };

    const res = await extractTokenFromScreenshot("data:image/jpeg;base64,abc", "check this", llm);
    expect(res.tokenAddress).toBeNull();
    expect(res.tokenSymbol).toBe("WIF");
    expect(res.isCryptoRelated).toBe(true);
  });
});
