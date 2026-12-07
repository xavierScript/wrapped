export type RiskLevel = "LOW" | "MODERATE" | "HIGH" | "EXTREME";

export interface MarketAnalysis {
  address: string;
  name: string;
  symbol: string;
  imageUrl: string | null;
  coingeckoCoinId: string | null;
  priceUsd: number | null;
  priceChange24hPct: number | null;
  priceChange1hPct: number | null;
  fdvUsd: number | null;
  marketCapUsd: number | null;
  volume24hUsd: number | null;
}

export interface LiquidityAnalysis {
  totalLiquidityUsd: number | null;
  topPoolAddress: string | null;
  topPoolName: string | null;
  topPoolDex: string | null;
  topPoolLiquidityUsd: number | null;
  topPoolAgeHours: number | null;
  liquidityToFdvRatio: number | null;
  buys24h: number | null;
  sells24h: number | null;
  recentBuyVolumeUsd: number | null;
  recentSellVolumeUsd: number | null;
  sellPressurePct: number | null; // % of recent trade volume that is sells
  poolCount: number;
}

export interface TopHolderSummary {
  rank: number;
  address: string;
  label: string | null;
  percentage: number | null;
  valueUsd: number | null;
  unrealizedPnlPct: number | null;
}

export interface SecurityAnalysis {
  gtScore: number | null;
  mintAuthorityActive: boolean | null;
  freezeAuthorityActive: boolean | null;
  isHoneypot: boolean | null;
  holderCount: number | null;
  top10HolderPct: number | null;
  topHolders: TopHolderSummary[];
  launchpadGraduated: boolean | null;
}

export interface SkepticFlag {
  severity: "info" | "warning" | "critical";
  category: "liquidity" | "holders" | "security" | "flow" | "data_gap";
  message: string;
}

export interface SkepticAssessment {
  riskLevel: RiskLevel;
  riskScore: number; // 0 (lowest risk) to 100 (highest risk)
  redFlags: SkepticFlag[];
  positives: string[];
  dataLimitations: string[];
}

export type ExitTestStatus =
  | "PASS"
  | "HIGH_SLIPPAGE"
  | "EXIT_TRAP"
  | "NO_BUY_ROUTE"
  | "NATIVE_SOL"
  | "UNAVAILABLE";

export interface RoundTripExitTestResult {
  status: ExitTestStatus;
  testAmountUsd: number;
  estimatedReturnUsd: number | null;
  roundTripRetentionPct: number | null;
  roundTripLossPct: number | null;
  forwardPriceImpactPct: number | null;
  reversePriceImpactPct: number | null;
  canSellBack: boolean;
  summary: string;
}

export interface WhaleShockResult {
  topHolderAddress: string;
  topHolderLabel: string | null;
  topHolderValueUsd: number;
  topHolderPct: number | null;
  poolLiquidityUsd: number;
  whaleToLiquidityMultiple: number;
  severity: "LOW" | "WARNING" | "CRITICAL";
  summary: string;
}

export interface TokenInvestigationReport {
  address: string;
  investigatedAt: string;
  market: MarketAnalysis;
  liquidity: LiquidityAnalysis;
  security: SecurityAnalysis;
  exitTest?: RoundTripExitTestResult | null;
  whaleShock?: WhaleShockResult | null;
  skeptic: SkepticAssessment;
  plainEnglishSummary: string;
  skepticVerdict: string;
  modelUsed: string | null;
  deepMode: boolean;
  attribution: {
    label: string;
    url: string;
  };
}
