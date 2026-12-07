function normalizeBotApiUrl(raw: string | undefined): string {
  const trimmed = (raw ?? "").trim();
  if (!trimmed) return "http://localhost:3001";
  const withProtocol = /^https?:\/\//i.test(trimmed) ? trimmed : `https://${trimmed}`;
  return withProtocol.replace(/\/+$/, "");
}

export const BOT_API_URL = normalizeBotApiUrl(process.env.NEXT_PUBLIC_BOT_API_URL);

export const FALLBACK_BOT_USERNAME = (
  process.env.NEXT_PUBLIC_TELEGRAM_BOT_USERNAME ?? ""
)
  .replace(/^@/, "")
  .trim();

export interface BotHealthResponse {
  status: string;
  service: string;
  botUsername?: string | null;
  coingeckoTier?: string;
  llmModel?: string;
  jupiterConfigured?: boolean;
}

export function getTelegramDmUrl(username: string | null | undefined): string | null {
  const clean = (username ?? FALLBACK_BOT_USERNAME).replace(/^@/, "").trim();
  return clean ? `https://t.me/${clean}` : null;
}

export function getTelegramGroupUrl(username: string | null | undefined): string | null {
  const clean = (username ?? FALLBACK_BOT_USERNAME).replace(/^@/, "").trim();
  return clean ? `https://t.me/${clean}?startgroup=true` : null;
}

export type RiskLevel = "LOW" | "MODERATE" | "HIGH" | "EXTREME";

export type ExitTestStatus =
  | "PASS"
  | "HIGH_SLIPPAGE"
  | "EXIT_TRAP"
  | "NO_BUY_ROUTE"
  | "NATIVE_SOL"
  | "UNAVAILABLE";

export interface RoundTripExitTestResponse {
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

export interface WhaleShockResponse {
  topHolderAddress: string;
  topHolderLabel: string | null;
  topHolderValueUsd: number;
  topHolderPct: number | null;
  poolLiquidityUsd: number;
  whaleToLiquidityMultiple: number;
  severity: "LOW" | "WARNING" | "CRITICAL";
  summary: string;
}

export interface TokenInvestigationResponse {
  address: string;
  investigatedAt: string;
  market: {
    address: string;
    name: string;
    symbol: string;
    imageUrl: string | null;
    priceUsd: number | null;
    priceChange24hPct: number | null;
    fdvUsd: number | null;
    marketCapUsd: number | null;
    volume24hUsd: number | null;
  };
  liquidity: {
    totalLiquidityUsd: number | null;
    topPoolAddress: string | null;
    topPoolName: string | null;
    topPoolDex: string | null;
    topPoolAgeHours: number | null;
    sellPressurePct: number | null;
    buys24h: number | null;
    sells24h: number | null;
    poolCount: number;
  };
  security: {
    gtScore: number | null;
    mintAuthorityActive: boolean | null;
    freezeAuthorityActive: boolean | null;
    isHoneypot: boolean | null;
    holderCount: number | null;
    top10HolderPct: number | null;
    topHolders: Array<{
      rank: number;
      address: string;
      label: string | null;
      percentage: number | null;
      valueUsd: number | null;
      unrealizedPnlPct: number | null;
    }>;
  };
  exitTest?: RoundTripExitTestResponse | null;
  whaleShock?: WhaleShockResponse | null;
  skeptic: {
    riskLevel: RiskLevel;
    riskScore: number;
    redFlags: Array<{ severity: string; category: string; message: string }>;
    positives: string[];
    dataLimitations: string[];
  };
  plainEnglishSummary: string;
  skepticVerdict: string;
  ohlcv24h?: Array<[number, number, number, number, number, number]>;
}

export interface WalletReportResponse {
  address: string;
  checkedAt: string;
  totalBalanceUsd: number | null;
  realizedPnlUsd: number | null;
  unrealizedPnlUsd: number | null;
  totalPnlUsd: number | null;
  winRatePct: number | null;
  topHoldings: Array<{
    symbol: string;
    name: string | null;
    network: string;
    address: string | null;
    amount: number | null;
    valueUsd: number | null;
  }>;
  dataNotes: string[];
}

export interface SwapIntentPayload {
  intent: {
    id: string;
    chatId: string;
    inputMint: string;
    outputMint: string;
    inputSymbol: string;
    outputSymbol: string;
    amountAtomic: string;
    amountUi: string;
    status: string;
    txSignature: string | null;
    expiresAt: string;
  };
  isExpired: boolean;
  outputDecimals: number;
  safetyReport: TokenInvestigationResponse | null;
}

export interface JupiterOrderPayload {
  order: {
    requestId: string;
    inputMint: string;
    outputMint: string;
    inAmount: string;
    outAmount: string;
    priceImpactPct?: string | number;
    feeBps?: number;
    router?: string;
    transaction?: string | null;
  };
  fetchedAt: string;
  ttlSeconds: number;
}

export interface SimulationResponse {
  mode: string;
  quoteVerified: boolean;
  order: JupiterOrderPayload["order"];
  rpcSimulation: {
    simulated: boolean;
    succeeded: boolean;
    err: unknown;
    unitsConsumed: number | null;
    logs: string[];
  } | null;
  note: string;
}

export function formatUsd(val: number | null | undefined): string {
  if (val === null || val === undefined || !Number.isFinite(val)) return "N/A";
  const abs = Math.abs(val);
  const sign = val < 0 ? "-" : "";
  if (abs >= 1_000_000_000) return `${sign}$${(abs / 1_000_000_000).toFixed(2)}B`;
  if (abs >= 1_000_000) return `${sign}$${(abs / 1_000_000).toFixed(2)}M`;
  if (abs >= 1_000) return `${sign}$${(abs / 1_000).toFixed(1)}K`;
  return `${sign}$${abs.toFixed(2)}`;
}

export function formatPrice(val: number | null | undefined): string {
  if (val === null || val === undefined || !Number.isFinite(val)) return "N/A";
  if (val >= 1) return `$${val.toLocaleString("en-US", { maximumFractionDigits: 4 })}`;
  if (val >= 0.01) return `$${val.toFixed(4)}`;
  if (val >= 0.0001) return `$${val.toFixed(6)}`;
  return `$${val.toExponential(3)}`;
}

export async function apiFetch<T>(path: string, init?: RequestInit): Promise<T> {
  const url = `${BOT_API_URL}${path}`;
  const res = await fetch(url, {
    ...init,
    headers: {
      "Content-Type": "application/json",
      ...(init?.headers ?? {}),
    },
  });
  const body = (await res.json().catch(() => ({}))) as { error?: string; message?: string };
  if (!res.ok) {
    throw new Error(
      body.error ??
      body.message ??
      `Request failed (${res.status}) calling ${BOT_API_URL}${path}`,
    );
  }
  return body as T;
}
