import { describe, expect, it, vi } from "vitest";
import { CoinGeckoClient } from "../coingecko/client.js";
import type { LLMProvider } from "../llm/types.js";
import { detectMessageContext, extractSolanaAddresses } from "../utils/context.js";
import { evaluateSkepticRisk } from "../analysts/skeptic.js";
import { investigateSolanaToken } from "../analysts/investigator.js";
import { computeComparisonHighlights } from "../analysts/comparator.js";

describe("detectMessageContext & Solana extraction", () => {
  it("ignores casual group chatter to avoid burning LLM credits", () => {
    const res = detectMessageContext({
      text: "gm everyone, how is your weekend going?",
      isPrivateChat: false,
      botUsername: "wrapped_bot",
    });
    expect(res.shouldRespond).toBe(false);
    expect(res.reason).toBe("ignored");
  });

  it("extracts Solana mint addresses while ignoring URLs", () => {
    const jup = "JUPyiwrYJFskUPiHa7hkeR8VUtAeFoSYbKedZNsDvCN";
    const text = `Check this out https://example.com/So11111111111111111111111111111111111111112 and ${jup}`;
    expect(extractSolanaAddresses(text)).toEqual([jup]);

    const res = detectMessageContext({
      text: `Anyone seen ${jup}`,
      isPrivateChat: false,
      botUsername: "wrapped_bot",
    });
    expect(res.shouldRespond).toBe(true);
    expect(res.reason).toBe("solana_address");
    expect(res.solanaAddresses).toEqual([jup]);
  });

  it("triggers on cashtags when paired with a crypto question", () => {
    const res = detectMessageContext({
      text: "Is $BONK liquidity looking safe today?",
      isPrivateChat: false,
    });
    expect(res.shouldRespond).toBe(true);
    expect(res.reason).toBe("cashtag");
    expect(res.cashtags).toEqual(["BONK"]);
  });
});

describe("evaluateSkepticRisk", () => {
  it("rates a healthy, liquid, revoked-authority token as LOW risk", () => {
    const result = evaluateSkepticRisk({
      market: {
        address: "JUPyiwrYJFskUPiHa7hkeR8VUtAeFoSYbKedZNsDvCN",
        name: "Jupiter",
        symbol: "JUP",
        imageUrl: null,
        coingeckoCoinId: "jupiter-exchange-solana",
        priceUsd: 0.95,
        priceChange24hPct: 4.2,
        priceChange1hPct: 0.5,
        fdvUsd: 9_500_000_000,
        marketCapUsd: 1_300_000_000,
        volume24hUsd: 80_000_000,
      },
      liquidity: {
        totalLiquidityUsd: 15_000_000,
        topPoolAddress: "pool1",
        topPoolName: "JUP / USDC",
        topPoolDex: "meteora",
        topPoolLiquidityUsd: 10_000_000,
        topPoolAgeHours: 24 * 180,
        liquidityToFdvRatio: 0.0016,
        buys24h: 1200,
        sells24h: 1100,
        recentBuyVolumeUsd: 50_000,
        recentSellVolumeUsd: 45_000,
        sellPressurePct: 47,
        poolCount: 5,
      },
      security: {
        gtScore: 88,
        mintAuthorityActive: false,
        freezeAuthorityActive: false,
        isHoneypot: false,
        holderCount: 450_000,
        top10HolderPct: 18,
        topHolders: [],
        launchpadGraduated: null,
      },
      dataLimitations: [],
    });

    expect(result.riskLevel).toBe("LOW");
    expect(result.positives.length).toBeGreaterThanOrEqual(3);
  });

  it("rates a thin-liquidity, concentrated, active-freeze token as EXTREME risk", () => {
    const result = evaluateSkepticRisk({
      market: {
        address: "BadToken11111111111111111111111111111111111",
        name: "RugCoin",
        symbol: "RUG",
        imageUrl: null,
        coingeckoCoinId: null,
        priceUsd: 0.0002,
        priceChange24hPct: -40,
        priceChange1hPct: -15,
        fdvUsd: 2_000_000,
        marketCapUsd: null,
        volume24hUsd: 5000,
      },
      liquidity: {
        totalLiquidityUsd: 3500,
        topPoolAddress: "pool2",
        topPoolName: "RUG / SOL",
        topPoolDex: "raydium",
        topPoolLiquidityUsd: 3500,
        topPoolAgeHours: 2.5,
        liquidityToFdvRatio: 0.00175,
        buys24h: 10,
        sells24h: 45,
        recentBuyVolumeUsd: 400,
        recentSellVolumeUsd: 2600,
        sellPressurePct: 86.7,
        poolCount: 1,
      },
      security: {
        gtScore: 22,
        mintAuthorityActive: true,
        freezeAuthorityActive: true,
        isHoneypot: false,
        holderCount: 80,
        top10HolderPct: 74,
        topHolders: [],
        launchpadGraduated: false,
      },
      dataLimitations: [],
    });

    expect(result.riskLevel).toBe("EXTREME");
    expect(result.riskScore).toBeGreaterThanOrEqual(75);
    expect(result.redFlags.some((f) => f.severity === "critical")).toBe(true);
  });
});

describe("investigateSolanaToken end-to-end", () => {
  it("combines parallel CoinGecko analysts with LLM synthesis and falls back cleanly on LLM error", async () => {
    const mockFetch = vi.fn().mockImplementation(async (url: string) => {
      if (url.includes("/info")) {
        return {
          ok: true,
          json: async () => ({
            data: {
              id: "solana_jup",
              type: "token",
              attributes: {
                address: "JUPyiwrYJFskUPiHa7hkeR8VUtAeFoSYbKedZNsDvCN",
                name: "Jupiter",
                symbol: "JUP",
                gt_score: 85,
                mint_authority: null,
                freeze_authority: null,
                holders: { count: 200000, distribution_percentage: { top_10: "22.5" } },
              },
            },
          }),
        };
      }
      if (url.includes("/top_holders")) {
        return {
          ok: true,
          json: async () => ({
            data: {
              id: "holders",
              type: "top_holders",
              attributes: { last_updated_at: new Date().toISOString(), holders: [] },
            },
          }),
        };
      }
      if (url.includes("/pools/") && url.includes("/trades")) {
        return {
          ok: true,
          json: async () => ({
            data: [
              {
                id: "t1",
                type: "trade",
                attributes: {
                  block_number: 1,
                  tx_hash: "tx1",
                  block_timestamp: new Date().toISOString(),
                  kind: "buy",
                  volume_in_usd: "1000",
                },
              },
            ],
          }),
        };
      }
      if (url.includes("/pools")) {
        return {
          ok: true,
          json: async () => ({
            data: [
              {
                id: "solana_pool1",
                type: "pool",
                attributes: {
                  name: "JUP / USDC",
                  address: "PoolAddress1111111111111111111111111111111",
                  pool_created_at: "2024-02-01T00:00:00Z",
                  base_token_price_usd: "0.95",
                  reserve_in_usd: "5000000",
                  price_change_percentage: { h24: "3.5", h1: "0.4" },
                  transactions: { h24: { buys: 500, sells: 420 } },
                },
              },
            ],
          }),
        };
      }
      return {
        ok: true,
        json: async () => ({
          data: {
            id: "solana_jup",
            type: "token",
            attributes: {
              address: "JUPyiwrYJFskUPiHa7hkeR8VUtAeFoSYbKedZNsDvCN",
              name: "Jupiter",
              symbol: "JUP",
              price_usd: "0.95",
              fdv_usd: "9500000000",
              total_reserve_in_usd: "5000000",
              volume_usd: { h24: "42000000" },
            },
          },
        }),
      };
    });

    const coingecko = new CoinGeckoClient({
      apiKey: "test-key",
      fetchImpl: mockFetch as unknown as typeof fetch,
    });

    const failingLlm: LLMProvider = {
      defaultModel: "google/gemini-2.5-flash",
      deepModel: "google/gemini-2.5-flash",
      complete: vi.fn().mockRejectedValue(new Error("Rate limited")),
    };

    const report = await investigateSolanaToken(
      "JUPyiwrYJFskUPiHa7hkeR8VUtAeFoSYbKedZNsDvCN",
      { coingecko, llm: failingLlm },
    );

    expect(report.market.symbol).toBe("JUP");
    expect(report.liquidity.totalLiquidityUsd).toBe(5_000_000);
    expect(report.security.top10HolderPct).toBe(22.5);
    expect(report.modelUsed).toBeNull();
    expect(report.plainEnglishSummary).toContain("Jupiter (JUP)");
    expect(report.attribution.label).toBe("Data by CoinGecko");
  });
});

describe("computeComparisonHighlights", () => {
  it("computes deterministic liquidity multiple and lower-risk winner", () => {
    const base = {
      address: "A",
      market: {
        address: "A",
        name: "Alpha",
        symbol: "ALP",
        imageUrl: null,
        coingeckoCoinId: null,
        priceUsd: 1,
        priceChange24hPct: 5,
        priceChange1hPct: 1,
        fdvUsd: 1_000_000,
        marketCapUsd: 1_000_000,
        volume24hUsd: 100_000,
      },
      liquidity: {
        totalLiquidityUsd: 400_000,
        topPoolAddress: null,
        topPoolName: null,
        topPoolDex: null,
        topPoolLiquidityUsd: 400_000,
        topPoolAgeHours: 1000,
        liquidityToFdvRatio: 0.4,
        buys24h: 100,
        sells24h: 80,
        recentBuyVolumeUsd: 1000,
        recentSellVolumeUsd: 800,
        sellPressurePct: 44,
        poolCount: 2,
      },
      security: {
        gtScore: 80,
        mintAuthorityActive: false,
        freezeAuthorityActive: false,
        isHoneypot: false,
        holderCount: 1000,
        top10HolderPct: 20,
        topHolders: [],
        launchpadGraduated: null,
      },
      skeptic: {
        riskLevel: "LOW" as const,
        riskScore: 15,
        redFlags: [],
        positives: [],
        dataLimitations: [],
      },
    };

    const other = {
      ...base,
      address: "B",
      market: { ...base.market, address: "B", symbol: "BET", priceChange24hPct: 12 },
      liquidity: { ...base.liquidity, totalLiquidityUsd: 100_000 },
      skeptic: { ...base.skeptic, riskLevel: "HIGH" as const, riskScore: 60 },
    };

    const highlights = computeComparisonHighlights(base, other);
    expect(highlights.higherLiquiditySymbol).toBe("ALP");
    expect(highlights.liquidityMultiple).toBe(4);
    expect(highlights.lowerRiskSymbol).toBe("ALP");
    expect(highlights.better24hPerformanceSymbol).toBe("BET");
  });
});
