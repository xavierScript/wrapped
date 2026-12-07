import { z } from "zod";

export const envSchema = z.object({
  // CoinGecko Pro (Analyst plan) or Demo fallback
  COINGECKO_API_KEY: z.string().min(1, "COINGECKO_API_KEY is required"),
  COINGECKO_API_TIER: z.enum(["pro", "demo"]).default("pro"),

  // OpenRouter (model-agnostic)
  OPENROUTER_API_KEY: z.string().min(1, "OPENROUTER_API_KEY is required"),
  OPENROUTER_MODEL: z.string().default("google/gemini-2.5-flash"),
  OPENROUTER_DEEP_MODEL: z.string().default("google/gemini-2.5-flash"),
  OPENROUTER_FALLBACK_MODELS: z.string().optional(),
  OPENROUTER_SITE_URL: z.string().url().default("http://localhost:3000"),
  OPENROUTER_APP_NAME: z.string().default("Wrapped"),

  // Telegram Bot
  TELEGRAM_BOT_TOKEN: z.string().min(1, "TELEGRAM_BOT_TOKEN is required"),
  TELEGRAM_BOT_USERNAME: z.string().optional(),

  // Supabase PostgreSQL
  DATABASE_URL: z.string().min(1, "DATABASE_URL is required"),
  DIRECT_URL: z.string().optional(),

  // Solana & Jupiter Swap API V2
  JUPITER_API_KEY: z.string().optional(),
  SOLANA_RPC_URL: z.string().url().default("https://api.mainnet-beta.solana.com"),

  // App URLs & Ports
  BOT_API_PORT: z.coerce.number().int().positive().default(3001),
  BOT_API_BASE_URL: z.string().url().default("http://localhost:3001"),
  WEB_APP_URL: z.string().url().default("http://localhost:3000"),
});

export type AppEnv = z.infer<typeof envSchema>;

let cachedEnv: AppEnv | null = null;

export function loadEnv(source: Record<string, string | undefined> = process.env): AppEnv {
  if (source === process.env && cachedEnv) {
    return cachedEnv;
  }
  const parsed = envSchema.parse(source);
  if (source === process.env) {
    cachedEnv = parsed;
  }
  return parsed;
}
