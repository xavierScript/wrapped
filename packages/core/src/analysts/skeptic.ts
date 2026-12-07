import type {
  LiquidityAnalysis,
  MarketAnalysis,
  RiskLevel,
  RoundTripExitTestResult,
  SecurityAnalysis,
  SkepticAssessment,
  SkepticFlag,
  WhaleShockResult,
} from "./types.js";

/**
 * Deterministic Skeptic Risk Engine.
 * Evaluates verified CoinGecko metrics + live Jupiter Round-Trip Exit Test + Whale Shock
 * into explicit red flags, positives, and a 0-100 risk score.
 */
export function evaluateSkepticRisk(input: {
  market: MarketAnalysis;
  liquidity: LiquidityAnalysis;
  security: SecurityAnalysis;
  dataLimitations: string[];
  exitTest?: RoundTripExitTestResult | null;
  whaleShock?: WhaleShockResult | null;
}): SkepticAssessment {
  const { market, liquidity, security, dataLimitations, exitTest, whaleShock } = input;
  const redFlags: SkepticFlag[] = [];
  const positives: string[] = [];
  let riskScore = 15; // Baseline crypto volatility risk

  // Established CoinGecko-listed CEX+DEX blue chips (e.g. JUP, BONK, RAY)
  // commonly hold large unlabeled DAO/vesting/CEX cold vaults and trade mostly
  // on centralized venues, so raw micro-cap meme-coin penalties should be calibrated.
  const isEstablishedBlueChip = Boolean(
    market.coingeckoCoinId &&
      (market.marketCapUsd ?? 0) >= 50_000_000 &&
      (liquidity.totalLiquidityUsd ?? 0) >= 500_000 &&
      (liquidity.topPoolAgeHours ?? 0) >= 24 * 30 &&
      (security.holderCount === null || security.holderCount >= 25_000) &&
      exitTest?.status !== "EXIT_TRAP" &&
      security.isHoneypot !== true,
  );

  // --- Security / Authority Checks ---
  if (security.isHoneypot === true) {
    riskScore += 60;
    redFlags.push({
      severity: "critical",
      category: "security",
      message: "Token is flagged as a potential honeypot (selling may be blocked).",
    });
  }

  if (security.mintAuthorityActive === true) {
    riskScore += 20;
    redFlags.push({
      severity: "warning",
      category: "security",
      message: "Mint authority is still active — new tokens could be minted and dilute holders.",
    });
  } else if (security.mintAuthorityActive === false) {
    positives.push("Mint authority is revoked.");
  }

  if (security.freezeAuthorityActive === true) {
    riskScore += 25;
    redFlags.push({
      severity: "critical",
      category: "security",
      message: "Freeze authority is active — wallets holding this token could be frozen.",
    });
  } else if (security.freezeAuthorityActive === false) {
    positives.push("Freeze authority is revoked.");
  }

  if (security.gtScore !== null) {
    if (security.gtScore < 40) {
      riskScore += 20;
      redFlags.push({
        severity: "warning",
        category: "security",
        message: `Low CoinGecko GT trust score (${security.gtScore.toFixed(0)}/100).`,
      });
    } else if (security.gtScore >= 75) {
      riskScore -= 5;
      positives.push(`Strong CoinGecko GT score (${security.gtScore.toFixed(0)}/100).`);
    }
  }

  if (security.launchpadGraduated === false) {
    riskScore += 15;
    redFlags.push({
      severity: "warning",
      category: "liquidity",
      message: "Still on a launchpad bonding curve (not yet graduated to main DEX pools).",
    });
  }

  // --- Liquidity Checks ---
  if (liquidity.totalLiquidityUsd === null) {
    riskScore += 20;
    redFlags.push({
      severity: "warning",
      category: "data_gap",
      message: "Liquidity data is missing — impossible to verify exit depth.",
    });
  } else if (liquidity.totalLiquidityUsd < 10_000) {
    riskScore += 35;
    redFlags.push({
      severity: "critical",
      category: "liquidity",
      message: `Very thin liquidity ($${Math.round(liquidity.totalLiquidityUsd).toLocaleString()}) — high slippage and hard to exit.`,
    });
  } else if (liquidity.totalLiquidityUsd < 50_000) {
    riskScore += 20;
    redFlags.push({
      severity: "warning",
      category: "liquidity",
      message: `Modest liquidity ($${Math.round(liquidity.totalLiquidityUsd).toLocaleString()}) — medium/large trades may move the price sharply.`,
    });
  } else if (liquidity.totalLiquidityUsd >= 250_000) {
    riskScore -= 5;
    positives.push(
      `Healthy pool liquidity ($${Math.round(liquidity.totalLiquidityUsd).toLocaleString()}).`,
    );
  }

  if (liquidity.topPoolAgeHours !== null) {
    if (liquidity.topPoolAgeHours < 24) {
      riskScore += 20;
      redFlags.push({
        severity: "warning",
        category: "liquidity",
        message: `Top liquidity pool is very new (${liquidity.topPoolAgeHours.toFixed(1)} hours old).`,
      });
    } else if (liquidity.topPoolAgeHours >= 24 * 30) {
      positives.push(
        `Established pool (${Math.floor(liquidity.topPoolAgeHours / 24)} days old).`,
      );
    }
  }

  if (
    liquidity.liquidityToFdvRatio !== null &&
    market.fdvUsd !== null &&
    market.fdvUsd > 1_000_000 &&
    liquidity.liquidityToFdvRatio < 0.01 &&
    (liquidity.totalLiquidityUsd ?? 0) < 1_000_000
  ) {
    riskScore += 15;
    redFlags.push({
      severity: "warning",
      category: "liquidity",
      message: `Liquidity is only ${(liquidity.liquidityToFdvRatio * 100).toFixed(2)}% of FDV — valuation is thin relative to exit depth.`,
    });
  }

  // --- Holder Concentration Checks ---
  if (security.top10HolderPct !== null) {
    if (security.top10HolderPct >= 60) {
      if (isEstablishedBlueChip) {
        riskScore += 10;
        redFlags.push({
          severity: "info",
          category: "holders",
          message: `Top 10 addresses hold ${security.top10HolderPct.toFixed(1)}% of supply (for major tokens this often includes DAO treasuries, vesting vaults, or unlabeled exchange cold wallets).`,
        });
      } else {
        riskScore += 30;
        redFlags.push({
          severity: "critical",
          category: "holders",
          message: `Top 10 holders control ${security.top10HolderPct.toFixed(1)}% of supply — high dump concentration risk.`,
        });
      }
    } else if (security.top10HolderPct >= 35) {
      if (isEstablishedBlueChip) {
        riskScore += 5;
        redFlags.push({
          severity: "info",
          category: "holders",
          message: `Top 10 addresses own ${security.top10HolderPct.toFixed(1)}% of supply.`,
        });
      } else {
        riskScore += 15;
        redFlags.push({
          severity: "warning",
          category: "holders",
          message: `Top 10 holders own ${security.top10HolderPct.toFixed(1)}% of supply.`,
        });
      }
    } else {
      positives.push(
        `Broadly distributed supply (top 10 hold ${security.top10HolderPct.toFixed(1)}%).`,
      );
    }
  }

  // --- Recent Sell Pressure Checks ---
  if (liquidity.sellPressurePct !== null && liquidity.sellPressurePct >= 65) {
    riskScore += 15;
    redFlags.push({
      severity: "warning",
      category: "flow",
      message: `Heavy recent sell pressure (${liquidity.sellPressurePct.toFixed(0)}% of recent pool volume is sells).`,
    });
  } else if (
    liquidity.buys24h !== null &&
    liquidity.sells24h !== null &&
    liquidity.sells24h > 20 &&
    liquidity.sells24h > liquidity.buys24h * 1.6
  ) {
    riskScore += 10;
    redFlags.push({
      severity: "warning",
      category: "flow",
      message: `24h sellers outnumber buyers (${liquidity.sells24h} sells vs ${liquidity.buys24h} buys).`,
    });
  }

  if (market.coingeckoCoinId) {
    positives.push("Listed and tracked on CoinGecko.");
  }

  if (isEstablishedBlueChip) {
    riskScore -= 5;
    positives.push("Established CoinGecko-listed token with deep liquidity and wide holder base.");
  }

  // --- Live Jupiter Round-Trip Exit Test ---
  if (exitTest) {
    if (exitTest.status === "EXIT_TRAP") {
      riskScore += exitTest.canSellBack ? 40 : 60;
      redFlags.push({
        severity: "critical",
        category: "liquidity",
        message: exitTest.summary,
      });
    } else if (exitTest.status === "HIGH_SLIPPAGE") {
      riskScore += 15;
      redFlags.push({
        severity: "warning",
        category: "liquidity",
        message: exitTest.summary,
      });
    } else if (exitTest.status === "NO_BUY_ROUTE") {
      riskScore += 15;
      redFlags.push({
        severity: "warning",
        category: "liquidity",
        message: exitTest.summary,
      });
    } else if (
      exitTest.status === "PASS" &&
      exitTest.roundTripLossPct !== null &&
      exitTest.roundTripLossPct <= 2.5 &&
      exitTest.estimatedReturnUsd !== null
    ) {
      positives.push(
        `$${exitTest.testAmountUsd} round-trip exit test passed (~$${exitTest.estimatedReturnUsd.toFixed(2)} back).`,
      );
    }
  }

  // --- Whale-vs-Pool Shock Check ---
  if (whaleShock) {
    if (whaleShock.severity === "CRITICAL") {
      if (isEstablishedBlueChip) {
        riskScore += 5;
        redFlags.push({
          severity: "info",
          category: "holders",
          message: `${whaleShock.summary} On major CEX-traded tokens, large unlabeled wallets may be exchange cold storage or protocol treasuries.`,
        });
      } else {
        riskScore += 20;
        redFlags.push({
          severity: "critical",
          category: "holders",
          message: whaleShock.summary,
        });
      }
    } else if (whaleShock.severity === "WARNING") {
      if (isEstablishedBlueChip) {
        riskScore += 3;
        redFlags.push({
          severity: "info",
          category: "holders",
          message: whaleShock.summary,
        });
      } else {
        riskScore += 10;
        redFlags.push({
          severity: "warning",
          category: "holders",
          message: whaleShock.summary,
        });
      }
    }
  }

  // Clamp 0..100
  riskScore = Math.max(0, Math.min(100, Math.round(riskScore)));

  let riskLevel: RiskLevel;
  if (
    riskScore >= 75 ||
    security.isHoneypot === true ||
    (exitTest?.status === "EXIT_TRAP" && !exitTest.canSellBack)
  ) {
    riskLevel = "EXTREME";
  } else if (riskScore >= 50) {
    riskLevel = "HIGH";
  } else if (riskScore >= 28) {
    riskLevel = "MODERATE";
  } else {
    riskLevel = "LOW";
  }

  return {
    riskLevel,
    riskScore,
    redFlags,
    positives,
    dataLimitations,
  };
}
