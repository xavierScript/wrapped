import { describe, expect, it } from "vitest";
import {
  escapeHtml,
  formatInvestigationCard,
  markdownToTelegramHtml,
} from "../formatters/telegram.js";

describe("Telegram HTML formatter", () => {
  it("escapes unsafe HTML characters in untrusted token metadata", () => {
    expect(escapeHtml('<script>alert("x")</script> & Rug_Coin')).toBe(
      "&lt;script&gt;alert(&quot;x&quot;)&lt;/script&gt; &amp; Rug_Coin",
    );
  });

  it("includes CoinGecko attribution and risk verdict on investigation cards", () => {
    const html = formatInvestigationCard({
      address: "JUPyiwrYJFskUPiHa7hkeR8VUtAeFoSYbKedZNsDvCN",
      investigatedAt: new Date().toISOString(),
      market: {
        address: "JUPyiwrYJFskUPiHa7hkeR8VUtAeFoSYbKedZNsDvCN",
        name: "Jupiter <Test>",
        symbol: "JUP",
        imageUrl: null,
        coingeckoCoinId: "jupiter-exchange-solana",
        priceUsd: 0.95,
        priceChange24hPct: 4.5,
        priceChange1hPct: 0.3,
        fdvUsd: 9_500_000_000,
        marketCapUsd: 1_300_000_000,
        volume24hUsd: 80_000_000,
      },
      liquidity: {
        totalLiquidityUsd: 12_000_000,
        topPoolAddress: "pool1",
        topPoolName: "JUP / USDC",
        topPoolDex: "meteora",
        topPoolLiquidityUsd: 8_000_000,
        topPoolAgeHours: 24 * 100,
        liquidityToFdvRatio: 0.001,
        buys24h: 1000,
        sells24h: 900,
        recentBuyVolumeUsd: 10000,
        recentSellVolumeUsd: 9000,
        sellPressurePct: 47,
        poolCount: 4,
      },
      security: {
        gtScore: 86,
        mintAuthorityActive: false,
        freezeAuthorityActive: false,
        isHoneypot: false,
        holderCount: 300000,
        top10HolderPct: 21.4,
        topHolders: [],
        launchpadGraduated: null,
      },
      skeptic: {
        riskLevel: "LOW",
        riskScore: 15,
        redFlags: [],
        positives: ["Mint authority is revoked."],
        dataLimitations: [],
      },
      plainEnglishSummary: "Healthy liquidity and broad distribution.",
      skepticVerdict: "Watch general market volatility.",
      modelUsed: "google/gemini-2.5-flash",
      deepMode: false,
      attribution: {
        label: "Data by CoinGecko",
        url: "https://www.coingecko.com/en/api",
      },
    });

    expect(html).toContain("Jupiter &lt;Test&gt;");
    expect(html).toContain("🟢 LOW RISK");
    expect(html).toContain("Data by CoinGecko");
  });

  it("converts LLM markdown bold, nested bullets, headings, and inline code into clean Telegram HTML", () => {
    const md = [
      "### Liquidity Comparison",
      "- **Jupiter (JUP)**:",
      "  - Total Liquidity: **$3,073,287**",
      "  - Symbol: `JUP` & <safe>",
      "",
      "**Conclusion**: Jupiter is *more liquid* than Bonk.",
    ].join("\n");

    const html = markdownToTelegramHtml(md);
    expect(html).not.toContain("**");
    expect(html).toContain("<b>Liquidity Comparison</b>");
    expect(html).toContain("• <b>Jupiter (JUP)</b>:");
    expect(html).toContain("  ◦ Total Liquidity: <b>$3,073,287</b>");
    expect(html).toContain("<code>JUP</code> &amp; &lt;safe&gt;");
    expect(html).toContain("<b>Conclusion</b>: Jupiter is <i>more liquid</i> than Bonk.");
  });
});
