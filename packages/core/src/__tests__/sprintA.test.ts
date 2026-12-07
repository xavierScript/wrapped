import { describe, expect, it, vi } from "vitest";
import type { CoinGeckoClient } from "../coingecko/client.js";
import type { JupiterSwapClient } from "../jupiter/client.js";
import { computeWhaleShock, runRoundTripExitTest } from "../analysts/exitTest.js";
import { evaluateSkepticRisk } from "../analysts/skeptic.js";

describe("runRoundTripExitTest", () => {
  const mockCoingecko = {
    getSimplePrices: vi.fn().mockResolvedValue({ solana: { usd: 200 } }),
  } as unknown as CoinGeckoClient;

  it("returns PASS with plain-English $100 -> ~$98.60 summary for liquid tokens", async () => {
    // $100 at $200/SOL = 0.5 SOL = 500_000_000 lamports
    const mockJupiter = {
      getOrder: vi
        .fn()
        .mockResolvedValueOnce({
          requestId: "fwd",
          inputMint: "So11111111111111111111111111111111111111112",
          outputMint: "JUPyiwrYJFskUPiHa7hkeR8VUtAeFoSYbKedZNsDvCN",
          inAmount: "500000000",
          outAmount: "100000000",
          priceImpactPct: "0.2",
        })
        .mockResolvedValueOnce({
          requestId: "rev",
          inputMint: "JUPyiwrYJFskUPiHa7hkeR8VUtAeFoSYbKedZNsDvCN",
          outputMint: "So11111111111111111111111111111111111111112",
          inAmount: "100000000",
          outAmount: "493000000", // 98.6% returned
          priceImpactPct: "0.3",
        }),
    } as unknown as JupiterSwapClient;

    const res = await runRoundTripExitTest(
      "JUPyiwrYJFskUPiHa7hkeR8VUtAeFoSYbKedZNsDvCN",
      { coingecko: mockCoingecko, jupiter: mockJupiter },
      100,
    );

    expect(res.status).toBe("PASS");
    expect(res.canSellBack).toBe(true);
    expect(res.estimatedReturnUsd).toBeCloseTo(98.6, 1);
    expect(res.roundTripLossPct).toBeCloseTo(1.4, 1);
    expect(res.summary).toContain("$98.60");
  });

  it("flags EXIT_TRAP when reverse sell route fails (honeypot/unexitable token)", async () => {
    const mockJupiter = {
      getOrder: vi
        .fn()
        .mockResolvedValueOnce({
          requestId: "fwd",
          inputMint: "So11111111111111111111111111111111111111112",
          outputMint: "TrapMint11111111111111111111111111111111111",
          inAmount: "500000000",
          outAmount: "999999999",
        })
        .mockRejectedValueOnce(new Error("No route found")),
    } as unknown as JupiterSwapClient;

    const res = await runRoundTripExitTest(
      "TrapMint11111111111111111111111111111111111",
      { coingecko: mockCoingecko, jupiter: mockJupiter },
      100,
    );

    expect(res.status).toBe("EXIT_TRAP");
    expect(res.canSellBack).toBe(false);
    expect(res.roundTripLossPct).toBe(100);

    // Ensure Skeptic automatically escalates unexitable tokens to EXTREME risk
    const skeptic = evaluateSkepticRisk({
      market: {
        address: "TrapMint11111111111111111111111111111111111",
        name: "Trap",
        symbol: "TRAP",
        imageUrl: null,
        coingeckoCoinId: null,
        priceUsd: 0.01,
        priceChange24hPct: 5,
        priceChange1hPct: 1,
        fdvUsd: 500_000,
        marketCapUsd: null,
        volume24hUsd: 20_000,
      },
      liquidity: {
        totalLiquidityUsd: 100_000,
        topPoolAddress: "p1",
        topPoolName: "TRAP/SOL",
        topPoolDex: "raydium",
        topPoolLiquidityUsd: 100_000,
        topPoolAgeHours: 200,
        liquidityToFdvRatio: 0.2,
        buys24h: 100,
        sells24h: 10,
        recentBuyVolumeUsd: 5000,
        recentSellVolumeUsd: 0,
        sellPressurePct: 0,
        poolCount: 1,
      },
      security: {
        gtScore: 70,
        mintAuthorityActive: false,
        freezeAuthorityActive: false,
        isHoneypot: null,
        holderCount: 500,
        top10HolderPct: 20,
        topHolders: [],
        launchpadGraduated: null,
      },
      dataLimitations: [],
      exitTest: res,
    });

    expect(skeptic.riskLevel).toBe("EXTREME");
  });

  it("flags EXIT_TRAP when round-trip loses >= 25%", async () => {
    const mockJupiter = {
      getOrder: vi
        .fn()
        .mockResolvedValueOnce({
          requestId: "fwd",
          inputMint: "So11111111111111111111111111111111111111112",
          outputMint: "TaxMint111111111111111111111111111111111111",
          inAmount: "500000000",
          outAmount: "5000000",
        })
        .mockResolvedValueOnce({
          requestId: "rev",
          inputMint: "TaxMint111111111111111111111111111111111111",
          outputMint: "So11111111111111111111111111111111111111112",
          inAmount: "5000000",
          outAmount: "275000000", // 55% returned -> 45% lost
        }),
    } as unknown as JupiterSwapClient;

    const res = await runRoundTripExitTest(
      "TaxMint111111111111111111111111111111111111",
      { coingecko: mockCoingecko, jupiter: mockJupiter },
      100,
    );

    expect(res.status).toBe("EXIT_TRAP");
    expect(res.roundTripLossPct).toBeCloseTo(45, 1);
  });
});

describe("computeWhaleShock", () => {
  it("skips labeled LP/exchange vaults and flags a 3.2x non-pool whale as CRITICAL", () => {
    const shock = computeWhaleShock(
      [
        {
          rank: 1,
          address: "RaydiumVault1111111111111111111111111111111",
          label: "Raydium Authority Pool",
          percentage: 25,
          valueUsd: 500_000,
          unrealizedPnlPct: null,
        },
        {
          rank: 2,
          address: "WhaleWallet22222222222222222222222222222222",
          label: null,
          percentage: 16,
          valueUsd: 320_000,
          unrealizedPnlPct: 120,
        },
      ],
      100_000,
    );

    expect(shock).not.toBeNull();
    expect(shock?.topHolderAddress).toBe("WhaleWallet22222222222222222222222222222222");
    expect(shock?.whaleToLiquidityMultiple).toBe(3.2);
    expect(shock?.severity).toBe("CRITICAL");
    expect(shock?.summary).toContain("3.2×");
  });
});
