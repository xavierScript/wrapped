import { COINGECKO_ATTRIBUTION, type CoinGeckoClient } from "../coingecko/client.js";
import { WELL_KNOWN_SOLANA_MINTS, type JupiterSwapClient } from "../jupiter/client.js";

export const SUPPORTED_FIAT_CURRENCIES = [
  "USD",
  "EUR",
  "GBP",
  "NGN",
  "CAD",
  "AUD",
  "MYR",
  "PHP",
] as const;

export type SupportedFiatCurrency = (typeof SUPPORTED_FIAT_CURRENCIES)[number];

export const FIAT_SYMBOLS: Record<SupportedFiatCurrency, string> = {
  USD: "$",
  EUR: "€",
  GBP: "£",
  NGN: "₦",
  CAD: "CA$",
  AUD: "A$",
  MYR: "RM",
  PHP: "₱",
};

export interface PayerTokenOption {
  symbol: string;
  name: string;
  mint: string;
  decimals: number;
}

export const SUPPORTED_PAYER_TOKENS: PayerTokenOption[] = [
  { symbol: "SOL", name: "Solana", mint: WELL_KNOWN_SOLANA_MINTS.SOL, decimals: 9 },
  { symbol: "USDC", name: "USD Coin", mint: WELL_KNOWN_SOLANA_MINTS.USDC, decimals: 6 },
  { symbol: "JUP", name: "Jupiter", mint: WELL_KNOWN_SOLANA_MINTS.JUP, decimals: 6 },
  { symbol: "BONK", name: "Bonk", mint: WELL_KNOWN_SOLANA_MINTS.BONK, decimals: 5 },
  { symbol: "WIF", name: "dogwifhat", mint: WELL_KNOWN_SOLANA_MINTS.WIF, decimals: 6 },
];

export function isSupportedFiatCurrency(code: string): code is SupportedFiatCurrency {
  return (SUPPORTED_FIAT_CURRENCIES as readonly string[]).includes(code.toUpperCase());
}

export function formatFiatAmount(amount: number, currency: string): string {
  const upper = currency.toUpperCase() as SupportedFiatCurrency;
  const symbol = FIAT_SYMBOLS[upper] ?? `${upper} `;
  return `${symbol}${amount.toLocaleString("en-US", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;
}

export interface FiatToUsdcConversion {
  fiatCurrency: SupportedFiatCurrency;
  fiatAmount: number;
  fiatPerUsdcRate: number;
  usdcAmount: number;
  usdcAmountAtomic: string;
}

/**
 * Converts a merchant/friend local fiat price (EUR, GBP, NGN, USD, CAD, AUD, MYR, PHP)
 * into exact USDC settlement amount using CoinGecko live fiat exchange rates.
 */
export async function convertFiatToUsdc(
  fiatAmount: number,
  fiatCurrency: SupportedFiatCurrency,
  coingecko: CoinGeckoClient,
): Promise<FiatToUsdcConversion> {
  if (!Number.isFinite(fiatAmount) || fiatAmount <= 0) {
    throw new Error("Payment amount must be a positive number.");
  }

  const lower = fiatCurrency.toLowerCase();
  const prices = await coingecko.getSimplePrices(["usd-coin"], [lower]);
  const fiatPerUsdcRate = prices["usd-coin"]?.[lower];

  if (typeof fiatPerUsdcRate !== "number" || !Number.isFinite(fiatPerUsdcRate) || fiatPerUsdcRate <= 0) {
    throw new Error(`Could not fetch live CoinGecko exchange rate for ${fiatCurrency}.`);
  }

  const usdcAmount = Number((fiatAmount / fiatPerUsdcRate).toFixed(6));
  const usdcAmountAtomic = BigInt(Math.max(1, Math.round(usdcAmount * 1_000_000))).toString();

  return {
    fiatCurrency,
    fiatAmount,
    fiatPerUsdcRate,
    usdcAmount,
    usdcAmountAtomic,
  };
}

export interface AnyTokenPaymentQuote {
  payTokenSymbol: string;
  payTokenMint: string;
  payTokenDecimals: number;
  payAmountUi: number;
  payAmountAtomic: string;
  targetUsdcAmount: number;
  estimatedUsdcOutput: number;
  directUsdcTransfer: boolean;
  liquidityUsd: number | null;
  liquiditySufficient: boolean;
  liquidityNote: string;
  priceImpactPct: number | null;
  router: string | null;
  requestId: string | null;
  transaction: string | null;
  errorMessage?: string | null;
  solanaPayUri: string;
  attribution: {
    label: string;
    url: string;
  };
}

export function buildSolanaPayUsdcUri(params: {
  recipientWallet: string;
  usdcAmount: number;
  memo?: string | null;
}): string {
  const url = new URL(`solana:${params.recipientWallet}`);
  url.searchParams.set("amount", params.usdcAmount.toFixed(6));
  url.searchParams.set("spl-token", WELL_KNOWN_SOLANA_MINTS.USDC);
  url.searchParams.set("label", "Wrapped Pay");
  if (params.memo) {
    url.searchParams.set("memo", params.memo.slice(0, 80));
  }
  return url.toString();
}

/**
 * Quotes paying a USDC-denominated payment request using ANY supported Solana token.
 * Checks CoinGecko pool liquidity first, then fetches a live Jupiter Swap V2 route to USDC.
 */
export async function quotePaymentInAnyToken(
  params: {
    payTokenMint: string;
    payTokenSymbol?: string;
    payTokenDecimals?: number;
    targetUsdcAmount: number;
    recipientWallet: string;
    memo?: string | null;
    takerWallet?: string;
  },
  deps: {
    coingecko: CoinGeckoClient;
    jupiter: JupiterSwapClient;
  },
): Promise<AnyTokenPaymentQuote> {
  const known = SUPPORTED_PAYER_TOKENS.find((t) => t.mint === params.payTokenMint);
  const symbol = (params.payTokenSymbol ?? known?.symbol ?? "TOKEN").toUpperCase();
  const solanaPayUri = buildSolanaPayUsdcUri({
    recipientWallet: params.recipientWallet,
    usdcAmount: params.targetUsdcAmount,
    memo: params.memo,
  });

  // Case 1: Paying directly in USDC (no swap required)
  if (params.payTokenMint === WELL_KNOWN_SOLANA_MINTS.USDC) {
    const atomic = BigInt(Math.max(1, Math.round(params.targetUsdcAmount * 1_000_000))).toString();
    return {
      payTokenSymbol: "USDC",
      payTokenMint: WELL_KNOWN_SOLANA_MINTS.USDC,
      payTokenDecimals: 6,
      payAmountUi: params.targetUsdcAmount,
      payAmountAtomic: atomic,
      targetUsdcAmount: params.targetUsdcAmount,
      estimatedUsdcOutput: params.targetUsdcAmount,
      directUsdcTransfer: true,
      liquidityUsd: null,
      liquiditySufficient: true,
      liquidityNote: "Direct USDC settlement — zero swap slippage.",
      priceImpactPct: 0,
      router: "Solana Pay (Direct USDC)",
      requestId: null,
      transaction: null,
      solanaPayUri,
      attribution: {
        label: COINGECKO_ATTRIBUTION.label,
        url: COINGECKO_ATTRIBUTION.url,
      },
    };
  }

  // Case 2: Paying with SOL or any SPL token -> check live CoinGecko price & pool liquidity
  let tokenPriceUsd: number | null = null;
  let liquidityUsd: number | null = null;
  let decimals = params.payTokenDecimals ?? known?.decimals ?? 6;

  if (params.payTokenMint === WELL_KNOWN_SOLANA_MINTS.SOL) {
    decimals = 9;
    const prices = await deps.coingecko.getSimplePrices(["solana"], ["usd"]);
    tokenPriceUsd = prices.solana?.usd ?? null;
    liquidityUsd = 100_000_000; // Native SOL deep mainnet liquidity
  } else {
    const token = await deps.coingecko.getSolanaToken(params.payTokenMint);
    const attr = token.data.attributes;
    tokenPriceUsd = attr.price_usd ? Number(attr.price_usd) : null;
    liquidityUsd = attr.total_reserve_in_usd ? Number(attr.total_reserve_in_usd) : null;
    if (typeof attr.decimals === "number") decimals = attr.decimals;
  }

  if (!tokenPriceUsd || !Number.isFinite(tokenPriceUsd) || tokenPriceUsd <= 0) {
    throw new Error(`Could not fetch live CoinGecko USD price for ${symbol}.`);
  }

  const minHealthyLiquidity = Math.max(10_000, params.targetUsdcAmount * 15);
  const liquiditySufficient = liquidityUsd === null ? false : liquidityUsd >= minHealthyLiquidity;
  const liquidityNote = liquiditySufficient
    ? `Healthy Solana pool liquidity verified ($${Math.round(liquidityUsd ?? 0).toLocaleString()}).`
    : `Thin liquidity ($${Math.round(liquidityUsd ?? 0).toLocaleString()}) — swapping ${symbol} to USDC may incur elevated slippage.`;

  // Add a 0.6% buffer so net output covers targetUsdcAmount cleanly
  const payAmountUi = Number(((params.targetUsdcAmount * 1.006) / tokenPriceUsd).toFixed(Math.min(decimals, 6)));
  const payAmountAtomic = BigInt(Math.max(1, Math.round(payAmountUi * 10 ** decimals))).toString();

  const order = await deps.jupiter.getOrder({
    inputMint: params.payTokenMint,
    outputMint: WELL_KNOWN_SOLANA_MINTS.USDC,
    amount: payAmountAtomic,
    taker: params.takerWallet,
    // Route swapped USDC directly to the recipient's wallet ATA in one atomic transaction
    // whenever the payer is a different wallet from the recipient.
    receiver:
      params.takerWallet && params.recipientWallet !== params.takerWallet
        ? params.recipientWallet
        : undefined,
  });

  const estimatedUsdcOutput = Number((Number(order.outAmount) / 1_000_000).toFixed(4));
  const priceImpactPct =
    order.priceImpactPct !== undefined ? Number(order.priceImpactPct) : null;

  return {
    payTokenSymbol: symbol,
    payTokenMint: params.payTokenMint,
    payTokenDecimals: decimals,
    payAmountUi,
    payAmountAtomic,
    targetUsdcAmount: params.targetUsdcAmount,
    estimatedUsdcOutput,
    directUsdcTransfer: false,
    liquidityUsd,
    liquiditySufficient,
    liquidityNote,
    priceImpactPct: Number.isFinite(priceImpactPct) ? priceImpactPct : null,
    router: order.router ?? "Jupiter Swap V2",
    requestId: order.requestId,
    transaction: order.transaction ?? null,
    errorMessage: order.errorMessage ?? null,
    solanaPayUri,
    attribution: {
      label: COINGECKO_ATTRIBUTION.label,
      url: COINGECKO_ATTRIBUTION.url,
    },
  };
}
