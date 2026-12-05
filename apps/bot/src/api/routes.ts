import type { FastifyInstance } from "fastify";
import {
  COINGECKO_ATTRIBUTION,
  analyzeSolanaWallet,
  compareSolanaTokens,
  investigateSolanaToken,
  isLikelySolanaAddress,
  type AppEnv,
  type CoinGeckoClient,
  type JupiterSwapClient,
  type LLMProvider,
} from "@wrapped/core";

export interface ApiRouteDeps {
  env: AppEnv;
  coingecko: CoinGeckoClient;
  llm: LLMProvider;
  jupiter: JupiterSwapClient;
}

export function registerApiRoutes(server: FastifyInstance, deps: ApiRouteDeps): void {
  const { env, coingecko, llm } = deps;

  server.get("/health", async () => ({
    status: "ok",
    service: "wrapped-bot",
    coingeckoTier: env.COINGECKO_API_TIER,
    llmModel: llm.defaultModel,
    jupiterConfigured: Boolean(env.JUPITER_API_KEY),
    attribution: COINGECKO_ATTRIBUTION,
  }));

  server.get<{ Params: { address: string }; Querystring: { deep?: string } }>(
    "/api/token/:address",
    async (request, reply) => {
      const { address } = request.params;
      if (!isLikelySolanaAddress(address)) {
        return reply.status(400).send({ error: "Invalid Solana token address" });
      }
      try {
        const report = await investigateSolanaToken(
          address,
          { coingecko, llm },
          { deep: request.query.deep === "true" },
        );
        return report;
      } catch (err) {
        return reply.status(404).send({
          error: err instanceof Error ? err.message : "Token investigation failed",
        });
      }
    },
  );

  server.get<{ Params: { address: string } }>("/api/wallet/:address", async (request, reply) => {
    const { address } = request.params;
    if (!isLikelySolanaAddress(address)) {
      return reply.status(400).send({ error: "Invalid Solana wallet address" });
    }
    try {
      return await analyzeSolanaWallet(address, coingecko);
    } catch (err) {
      return reply.status(502).send({
        error: err instanceof Error ? err.message : "Wallet analysis failed",
      });
    }
  });

  server.post<{ Body: { tokenA?: string; tokenB?: string } }>(
    "/api/compare",
    async (request, reply) => {
      const { tokenA, tokenB } = request.body ?? {};
      if (!tokenA || !tokenB || !isLikelySolanaAddress(tokenA) || !isLikelySolanaAddress(tokenB)) {
        return reply.status(400).send({ error: "Valid tokenA and tokenB Solana addresses required" });
      }
      try {
        return await compareSolanaTokens(tokenA, tokenB, { coingecko, llm });
      } catch (err) {
        return reply.status(502).send({
          error: err instanceof Error ? err.message : "Comparison failed",
        });
      }
    },
  );
}
