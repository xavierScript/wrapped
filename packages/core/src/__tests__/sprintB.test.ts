import { describe, expect, it } from "vitest";
import { computeGroupBacktest } from "../digest/wrappedDigest.js";

describe("computeGroupBacktest (Weekly Group Wrapped)", () => {
  it("correctly identifies rugs dodged and top group call against live CoinGecko prices", () => {
    const t1 = new Date("2026-12-01T10:00:00Z");
    const t2 = new Date("2026-12-03T10:00:00Z");

    const digest = computeGroupBacktest(
      "-100999",
      [
        {
          tokenAddress: "JUP_MINT",
          symbol: "JUP",
          priceUsd: 0.8,
          liquidityUsd: 5_000_000,
          riskLevel: "LOW",
          createdAt: t1,
        },
        {
          tokenAddress: "JUP_MINT",
          symbol: "JUP",
          priceUsd: 0.9,
          liquidityUsd: 5_200_000,
          riskLevel: "LOW",
          createdAt: t2,
        },
        {
          tokenAddress: "RUG_MINT",
          symbol: "RUGX",
          priceUsd: 0.01,
          liquidityUsd: 40_000,
          riskLevel: "HIGH",
          createdAt: t1,
        },
      ],
      {
        JUP_MINT: { priceUsd: 1.0, liquidityUsd: 5_500_000 }, // +25% from earliest check
        RUG_MINT: { priceUsd: 0.002, liquidityUsd: 4_000 }, // -80% price & -90% liquidity -> rug dodged!
      },
      7,
    );

    expect(digest.totalChecks).toBe(3);
    expect(digest.uniqueTokens).toBe(2);
    expect(digest.highRiskFlaggedCount).toBe(1);
    expect(digest.rugsDodgedCount).toBe(1);
    expect(digest.rugsDodged[0]?.symbol).toBe("RUGX");
    expect(digest.bestCall?.symbol).toBe("JUP");
    expect(digest.bestCall?.priceChangePct).toBeCloseTo(25, 1);
    expect(digest.headline).toContain("Dodged 1 high-risk drop");
    expect(digest.headline).toContain("JUP");
  });

  it("handles chats with zero history gracefully", () => {
    const digest = computeGroupBacktest("-100111", [], {}, 7);
    expect(digest.uniqueTokens).toBe(0);
    expect(digest.rugsDodgedCount).toBe(0);
    expect(digest.bestCall).toBeNull();
    expect(digest.headline).toContain("No token checks recorded");
  });
});
