import { config as loadDotenv } from "dotenv";
import path from "node:path";
import { fileURLToPath } from "node:url";
import Fastify from "fastify";
import cors from "@fastify/cors";
import { Bot } from "grammy";
import {
  COINGECKO_ATTRIBUTION,
  CoinGeckoClient,
  JupiterSwapClient,
  OpenRouterProvider,
  loadEnv,
} from "@wrapped/core";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
// Load root .env when running inside monorepo
loadDotenv({ path: path.resolve(__dirname, "../../../.env") });

async function main() {
  const env = loadEnv();

  const coingecko = new CoinGeckoClient({
    apiKey: env.COINGECKO_API_KEY,
    tier: env.COINGECKO_API_TIER,
  });

  const llm = new OpenRouterProvider({
    apiKey: env.OPENROUTER_API_KEY,
    defaultModel: env.OPENROUTER_MODEL,
    deepModel: env.OPENROUTER_DEEP_MODEL,
    siteUrl: env.OPENROUTER_SITE_URL,
    appName: env.OPENROUTER_APP_NAME,
  });

  const jupiter = new JupiterSwapClient({
    apiKey: env.JUPITER_API_KEY,
  });

  // 1. Companion HTTP & Solana Actions API server (Fastify)
  const server = Fastify({ logger: true });
  await server.register(cors, {
    origin: [env.WEB_APP_URL, "http://localhost:3000"],
  });

  server.get("/health", async () => ({
    status: "ok",
    service: "wrapped-bot",
    coingeckoTier: env.COINGECKO_API_TIER,
    llmModel: llm.defaultModel,
    jupiterConfigured: Boolean(env.JUPITER_API_KEY),
    attribution: COINGECKO_ATTRIBUTION,
  }));

  await server.listen({ port: env.BOT_API_PORT, host: "0.0.0.0" });

  // 2. Telegram Bot (grammY)
  const bot = new Bot(env.TELEGRAM_BOT_TOKEN);

  bot.command("start", async (ctx) => {
    await ctx.reply(
      [
        "👋 *Welcome to Wrapped*",
        "",
        "Your conversational crypto intelligence companion for Solana communities.",
        "Paste any Solana token address, ask a question, or send a voice note / screenshot.",
        "",
        `_${COINGECKO_ATTRIBUTION.label}_`,
      ].join("\n"),
      { parse_mode: "Markdown" },
    );
  });

  bot.command("ping", async (ctx) => {
    try {
      const status = await coingecko.ping();
      await ctx.reply(
        `✅ Wrapped is online.\nCoinGecko API: ${status.gecko_says}\nModel: \`${llm.defaultModel}\`\n\n_${COINGECKO_ATTRIBUTION.label}_`,
        { parse_mode: "Markdown" },
      );
    } catch (err) {
      const msg = err instanceof Error ? err.message : "Unknown error";
      await ctx.reply(`⚠️ Wrapped is online, but CoinGecko check failed: ${msg}`);
    }
  });

  // Reference jupiter so unused-local strict checks pass during Milestone 1 foundation
  void jupiter;

  const shutdown = async () => {
    bot.stop();
    await server.close();
    process.exit(0);
  };

  process.once("SIGINT", () => void shutdown());
  process.once("SIGTERM", () => void shutdown());

  await bot.start({
    onStart: (botInfo) => {
      server.log.info(
        `Wrapped Telegram bot @${botInfo.username} started (model=${llm.defaultModel})`,
      );
    },
  });
}

main().catch((err) => {
  console.error("Fatal error starting Wrapped bot:", err);
  process.exit(1);
});
