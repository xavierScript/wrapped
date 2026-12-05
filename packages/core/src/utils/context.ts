import { WELL_KNOWN_SOLANA_MINTS } from "../jupiter/client.js";
import type { CoinGeckoClient } from "../coingecko/client.js";

/**
 * Matches base58 strings typical of Solana public keys / mint addresses (32-44 chars).
 * Excludes 0, O, I, l per base58 alphabet.
 */
const SOLANA_ADDRESS_REGEX = /\b[1-9A-HJ-NP-Za-km-z]{32,44}\b/g;

/**
 * Matches cashtags like $SOL, $JUP, $BONK (2-10 alphanumeric chars).
 */
const CASHTAG_REGEX = /\$([A-Za-z][A-Za-z0-9]{1,9})\b/g;

const CRYPTO_INTENT_KEYWORDS = [
  "token",
  "coin",
  "liquidity",
  "rug",
  "honeypot",
  "safe",
  "swap",
  "buy",
  "sell",
  "whale",
  "holders",
  "pool",
  "pnl",
  "wallet",
  "compare",
  "price",
  "market cap",
  "mcap",
  "fdv",
  "solana",
  "jupiter",
  "dex",
  "volume",
];

export interface DetectedContext {
  shouldRespond: boolean;
  reason:
    | "solana_address"
    | "cashtag"
    | "bot_mention"
    | "reply_to_bot"
    | "direct_message"
    | "crypto_question"
    | "ignored";
  solanaAddresses: string[];
  cashtags: string[];
  hasQuestion: boolean;
}

/**
 * Strips URLs before running base58 detection so long URL slugs aren't mistaken for Solana addresses.
 */
function stripUrls(text: string): string {
  return text.replace(/https?:\/\/\S+/gi, " ");
}

/**
 * Heuristic check to avoid mistaking pure-lowercase English words or hex hashes for Solana mints.
 */
export function isLikelySolanaAddress(candidate: string): boolean {
  if (candidate.length < 32 || candidate.length > 44) return false;
  if (/^0x/i.test(candidate)) return false;
  // Real Solana base58 pubkeys almost always contain a mix of digits and upper/lower letters
  const hasDigit = /\d/.test(candidate);
  const hasUpper = /[A-Z]/.test(candidate);
  const hasLower = /[a-z]/.test(candidate);
  return (hasDigit && (hasUpper || hasLower)) || (hasUpper && hasLower);
}

export function extractSolanaAddresses(text: string): string[] {
  const cleaned = stripUrls(text);
  const matches = cleaned.match(SOLANA_ADDRESS_REGEX) ?? [];
  const unique = new Set<string>();
  for (const m of matches) {
    if (isLikelySolanaAddress(m)) {
      unique.add(m);
    }
  }
  return Array.from(unique);
}

export function extractCashtags(text: string): string[] {
  const unique = new Set<string>();
  for (const match of text.matchAll(CASHTAG_REGEX)) {
    const sym = match[1]?.toUpperCase();
    if (sym) unique.add(sym);
  }
  return Array.from(unique);
}

export interface ContextFilterInput {
  text: string;
  isPrivateChat: boolean;
  isReplyToBot?: boolean;
  botUsername?: string;
}

/**
 * Fast, zero-cost deterministic context filter.
 * Prevents burning OpenRouter tokens on casual group chatter ("gm", "lol", etc.).
 */
export function detectMessageContext(input: ContextFilterInput): DetectedContext {
  const text = input.text.trim();
  if (!text) {
    return {
      shouldRespond: false,
      reason: "ignored",
      solanaAddresses: [],
      cashtags: [],
      hasQuestion: false,
    };
  }

  const solanaAddresses = extractSolanaAddresses(text);
  const cashtags = extractCashtags(text);
  const lower = text.toLowerCase();
  const hasQuestion =
    text.includes("?") ||
    /^(what|how|is|should|can|compare|check|tell|explain|show|swap)\b/i.test(text);

  if (input.isPrivateChat) {
    return {
      shouldRespond: true,
      reason: solanaAddresses.length > 0 ? "solana_address" : "direct_message",
      solanaAddresses,
      cashtags,
      hasQuestion,
    };
  }

  if (input.isReplyToBot) {
    return {
      shouldRespond: true,
      reason: "reply_to_bot",
      solanaAddresses,
      cashtags,
      hasQuestion,
    };
  }

  const mentionTag = input.botUsername ? `@${input.botUsername.toLowerCase()}` : null;
  if (
    (mentionTag && lower.includes(mentionTag)) ||
    /\bwrapped\b/i.test(text)
  ) {
    return {
      shouldRespond: true,
      reason: "bot_mention",
      solanaAddresses,
      cashtags,
      hasQuestion,
    };
  }

  if (solanaAddresses.length > 0) {
    return {
      shouldRespond: true,
      reason: "solana_address",
      solanaAddresses,
      cashtags,
      hasQuestion,
    };
  }

  if (cashtags.length > 0 && (hasQuestion || CRYPTO_INTENT_KEYWORDS.some((kw) => lower.includes(kw)))) {
    return {
      shouldRespond: true,
      reason: "cashtag",
      solanaAddresses,
      cashtags,
      hasQuestion,
    };
  }

  return {
    shouldRespond: false,
    reason: "ignored",
    solanaAddresses,
    cashtags,
    hasQuestion,
  };
}

/**
 * Resolves a Solana mint address, well-known ticker ($SOL, JUP, BONK), or token name
 * into a Solana token address using local map first, then CoinGecko onchain pool search.
 */
export async function resolveSolanaTokenAddress(
  query: string,
  coingecko: CoinGeckoClient,
): Promise<{ address: string; symbol?: string; resolvedVia: "direct" | "well_known" | "coingecko_search" } | null> {
  const trimmed = query.trim().replace(/^\$/, "");
  if (!trimmed) return null;

  if (isLikelySolanaAddress(trimmed)) {
    return { address: trimmed, resolvedVia: "direct" };
  }

  const upper = trimmed.toUpperCase() as keyof typeof WELL_KNOWN_SOLANA_MINTS;
  if (upper in WELL_KNOWN_SOLANA_MINTS) {
    return {
      address: WELL_KNOWN_SOLANA_MINTS[upper],
      symbol: upper,
      resolvedVia: "well_known",
    };
  }

  // Fallback: query CoinGecko onchain pool search scoped to Solana
  try {
    const pools = await coingecko.searchSolanaPools(trimmed, 1);
    const topPool = pools.data?.[0];
    // Pool relationships often contain base_token.data.id like "solana_<mintAddress>"
    const relationships = (topPool as unknown as {
      relationships?: { base_token?: { data?: { id?: string } } };
    })?.relationships;
    const baseTokenId = relationships?.base_token?.data?.id;
    if (baseTokenId && baseTokenId.startsWith("solana_")) {
      const address = baseTokenId.slice("solana_".length);
      if (isLikelySolanaAddress(address)) {
        const poolSymbol = topPool?.attributes?.name?.split("/")[0]?.trim();
        return {
          address,
          symbol: poolSymbol,
          resolvedVia: "coingecko_search",
        };
      }
    }
  } catch {
    // Graceful miss
  }

  return null;
}
