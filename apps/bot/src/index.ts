import { config as loadDotenv } from "dotenv";
import path from "node:path";
import { fileURLToPath } from "node:url";
import Fastify from "fastify";
import cors from "@fastify/cors";
import {
  CoinGeckoClient,
  JupiterSwapClient,
  OpenRouterProvider,
  loadEnv,
} from "@wrapped/core";
import { registerApiRoutes } from "./api/routes.js";
import { registerSolanaActionRoutes } from "./api/actions.js";
import { createWrappedBot } from "./bot/setupBot.js";
import { CoinGeckoWatchlistMonitor } from "./watchers/coingeckoWatcher.js";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
loadDotenv({ path: path.resolve(__dirname, "../../../.env") });

async function main() {
  const env = loadEnv();

  const coingecko = new CoinGeckoClient({
    apiKey: env.COINGECKO_API_KEY,
    tier: env.COINGECKO_API_TIER,
  });

  const fallbackModels = env.OPENROUTER_FALLBACK_MODELS
    ? env.OPENROUTER_FALLBACK_MODELS.split(",")
        .map((m) => m.trim())
        .filter(Boolean)
    : undefined;

  const llm = new OpenRouterProvider({
    apiKey: env.OPENROUTER_API_KEY,
    defaultModel: env.OPENROUTER_MODEL,
    deepModel: env.OPENROUTER_DEEP_MODEL,
    fallbackModels,
    siteUrl: env.OPENROUTER_SITE_URL,
    appName: env.OPENROUTER_APP_NAME,
  });

  const jupiter = new JupiterSwapClient({
    apiKey: env.JUPITER_API_KEY,
  });

  // 1. Companion HTTP & Solana Actions API server (Fastify)
  const server = Fastify({ logger: true });
  await server.register(cors, {
    origin: true,
  });

  let watcher: CoinGeckoWatchlistMonitor | null = null;
  let botInstance: ReturnType<typeof createWrappedBot> | null = null;

  registerApiRoutes(server, {
    env,
    coingecko,
    llm,
    jupiter,
    getBot: () => botInstance,
  });
  registerSolanaActionRoutes(server, { env, coingecko, jupiter });
  const listenPort = Number(process.env.PORT) || env.BOT_API_PORT;
  await server.listen({ port: listenPort, host: "0.0.0.0" });

  // 2. Telegram Bot (grammY) + CoinGecko WebSocket G1 Proactive Monitor
  const bot = createWrappedBot({
    env,
    coingecko,
    llm,
    jupiter,
    onWatchlistChanged: async () => {
      await watcher?.syncSubscriptions();
    },
  });
  botInstance = bot;

  watcher = new CoinGeckoWatchlistMonitor(env, bot, {
    info: (m) => server.log.info(m),
    warn: (m) => server.log.warn(m),
    error: (m) => server.log.error(m),
  });
  watcher.start();

  const shutdown = async () => {
    watcher?.stop();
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
