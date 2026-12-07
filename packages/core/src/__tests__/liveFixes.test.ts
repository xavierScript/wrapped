import { describe, expect, it, vi } from "vitest";
import { parseAuthorityFlag, parseHoneypotFlag } from "../analysts/dataAnalysts.js";
import { getSolanaRadarFeed } from "../analysts/radar.js";
import { evaluateSkepticRisk } from "../analysts/skeptic.js";
import { analyzeSolanaWallet } from "../analysts/walletAnalyzer.js";
import { CoinGeckoClient } from "../coingecko/client.js";
import { normalizeDatabaseUrl } from "../db/client.js";

describe("normalizeDatabaseUrl (PgBouncer 42P05 prevention)", () => {
  it("adds pgbouncer=true and connection_limit=5 for Supabase pooler URLs", () => {
    const url = normalizeDatabaseUrl(
      "postgresql://postgres.ref:pass@aws-1-eu-west-1.pooler.supabase.com:6543/postgres",
    );
    expect(url).toContain("pgbouncer=true");
    expect(url).toContain("connection_limit=5");
  });

  it("leaves direct port 5432 URLs unchanged", () => {
    const raw = "postgresql://postgres:pass@db.ref.supabase.co:5432/postgres";
    expect(normalizeDatabaseUrl(raw)).toBe(raw);
  });
});

describe("authority & honeypot flag parsing + blue-chip risk calibration", () => {
  it("parses CoinGecko string statuses without false positives", () => {
    expect(parseAuthorityFlag("no")).toBe(false);
    expect(parseAuthorityFlag("false")).toBe(false);
    expect(parseAuthorityFlag("disabled")).toBe(false);
    expect(parseAuthorityFlag("revoked")).toBe(false);
    expect(parseAuthorityFlag(null)).toBe(false);
    expect(parseAuthorityFlag("unknown")).toBeNull();
    expect(parseAuthorityFlag("yes")).toBe(true);
    expect(parseAuthorityFlag("JUPyiwrYJFskUPiHa7hkeR8VUtAeFoSYbKedZNsDvCN")).toBe(true);

    expect(parseHoneypotFlag("unknown")).toBeNull();
    expect(parseHoneypotFlag("no")).toBe(false);
    expect(parseHoneypotFlag(false)).toBe(false);
    expect(parseHoneypotFlag("yes")).toBe(true);
    expect(parseHoneypotFlag(true)).toBe(true);
  });

  it("scores an established blue-chip token (like JUP) as LOW risk instead of EXTREME", () => {
    const result = evaluateSkepticRisk({
      market: {
        address: "JUPyiwrYJFskUPiHa7hkeR8VUtAeFoSYbKedZNsDvCN",
        name: "Jupiter",
        symbol: "JUP",
        imageUrl: null,
        coingeckoCoinId: "jupiter-exchange-solana",
        priceUsd: 0.21,
        priceChange24hPct: 2.1,
        priceChange1hPct: 0.4,
        fdvUsd: 1_470_000_000,
        marketCapUsd: 710_000_000,
        volume24hUsd: 42_000_000,
      },
      liquidity: {
        totalLiquidityUsd: 3_170_000,
        topPoolAddress: "pool1",
        topPoolName: "JUP / SOL",
        topPoolDex: "meteora",
        topPoolLiquidityUsd: 1_800_000,
        topPoolAgeHours: 23_837,
        liquidityToFdvRatio: 0.0021,
        buys24h: 3200,
        sells24h: 3100,
        recentBuyVolumeUsd: 120_000,
        recentSellVolumeUsd: 110_000,
        sellPressurePct: 48,
        poolCount: 20,
      },
      security: {
        gtScore: 89.6,
        mintAuthorityActive: false,
        freezeAuthorityActive: false,
        isHoneypot: null,
        holderCount: 825_008,
        top10HolderPct: 79.1,
        topHolders: [],
        launchpadGraduated: null,
      },
      dataLimitations: [],
      exitTest: {
        status: "PASS",
        testAmountUsd: 100,
        estimatedReturnUsd: 99.84,
        roundTripRetentionPct: 99.84,
        roundTripLossPct: 0.16,
        forwardPriceImpactPct: 0.08,
        reversePriceImpactPct: 0.08,
        canSellBack: true,
        summary: "Buying $100 and selling right back returns ~$99.84 (0.16% round-trip cost).",
      },
      whaleShock: {
        topHolderAddress: "EXJHiM...",
        topHolderLabel: null,
        topHolderValueUsd: 363_000_000,
        topHolderPct: 24.7,
        poolLiquidityUsd: 3_170_000,
        whaleToLiquidityMultiple: 114.58,
        severity: "CRITICAL",
        summary: "Largest non-pool wallet holds ~114.6× the token's DEX liquidity.",
      },
    });

    expect(result.riskLevel).toBe("LOW");
    expect(result.riskScore).toBeLessThan(28);
  });
});

describe("Solana Radar spoof filtering & Wallet networks=solana", () => {
  it("passes checks=on_coingecko,good_gt_score and skips non-ASCII homoglyph tickers", async () => {
    const capturedUrls: string[] = [];
    const mockFetch = vi.fn().mockImplementation(async (url: string) => {
      capturedUrls.push(url);
      return new Response(
        JSON.stringify({
          data: [
            {
              id: "solana_spoof",
              type: "pool",
              attributes: {
                name: "ՍЅᎠТ / SOL",
                address: "PoolSpoof111111111111111111111111111111111",
                reserve_in_usd: "500000",
                volume_usd: { h24: "1200000" },
                base_token_price_usd: "1.0",
              },
              relationships: {
                base_token: {
                  data: { id: "solana_SpoofMint1111111111111111111111111111111", type: "token" },
                },
                dex: { data: { id: "raydium", type: "dex" } },
              },
            },
            {
              id: "solana_jup",
              type: "pool",
              attributes: {
                name: "JUP / SOL",
                address: "PoolJup111111111111111111111111111111111111",
                reserve_in_usd: "3000000",
                volume_usd: { h24: "8000000" },
                base_token_price_usd: "0.21",
              },
              relationships: {
                base_token: {
                  data: { id: "solana_JUPyiwrYJFskUPiHa7hkeR8VUtAeFoSYbKedZNsDvCN", type: "token" },
                },
                dex: { data: { id: "meteora", type: "dex" } },
              },
            },
          ],
          included: [
            {
              id: "solana_SpoofMint1111111111111111111111111111111",
              type: "token",
              attributes: { symbol: "ՍЅᎠТ", name: "Fake USDT" },
            },
            {
              id: "solana_JUPyiwrYJFskUPiHa7hkeR8VUtAeFoSYbKedZNsDvCN",
              type: "token",
              attributes: { symbol: "JUP", name: "Jupiter" },
            },
          ],
        }),
        { status: 200 },
      );
    });

    const cg = new CoinGeckoClient({ apiKey: "test", tier: "pro", fetchImpl: mockFetch });
    const feed = await getSolanaRadarFeed(cg, true);

    expect(capturedUrls[0]).toContain("checks=on_coingecko%2Cgood_gt_score");
    expect(feed.activePools.map((p) => p.symbol)).toEqual(["JUP"]);
  });

  it("queries wallet balances & pnl with networks=solana and computes winRatePct from token_stats", async () => {
    const calledUrls: string[] = [];
    const mockFetch = vi.fn().mockImplementation(async (url: string) => {
      calledUrls.push(url);
      if (url.includes("/balances")) {
        return new Response(
          JSON.stringify({
            data: {
              attributes: {
                total_value_usd: "1250.5",
                balances: [
                  {
                    network: "solana",
                    address: "JUPyiwrYJFskUPiHa7hkeR8VUtAeFoSYbKedZNsDvCN",
                    name: "Jupiter",
                    symbol: "JUP",
                    balance: "1000",
                    value_usd: "210",
                  },
                ],
              },
            },
          }),
          { status: 200 },
        );
      }
      return new Response(
        JSON.stringify({
          data: {
            attributes: {
              total_realized_pnl_usd: "400",
              total_unrealized_pnl_usd: "-50",
              token_stats: [
                { realized_pnl_usd: "300", unrealized_pnl_usd: "0" },
                { realized_pnl_usd: "100", unrealized_pnl_usd: "20" },
                { realized_pnl_usd: "0", unrealized_pnl_usd: "-70" },
              ],
            },
          },
        }),
        { status: 200 },
      );
    });

    const cg = new CoinGeckoClient({ apiKey: "test", tier: "pro", fetchImpl: mockFetch });
    const report = await analyzeSolanaWallet(
      "JUPyiwrYJFskUPiHa7hkeR8VUtAeFoSYbKedZNsDvCN",
      cg,
    );

    expect(calledUrls.every((u) => u.includes("networks=solana"))).toBe(true);
    expect(report.totalBalanceUsd).toBeCloseTo(1250.5, 1);
    expect(report.topHoldings).toHaveLength(1);
    expect(report.topHoldings[0]?.symbol).toBe("JUP");
    expect(report.realizedPnlUsd).toBe(400);
    expect(report.unrealizedPnlUsd).toBe(-50);
    expect(report.totalPnlUsd).toBe(350);
    expect(report.winRatePct).toBeCloseTo(66.7, 1);
  });
});
