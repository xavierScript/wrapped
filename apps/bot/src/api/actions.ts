import type { FastifyInstance, FastifyReply } from "fastify";
import {
  WELL_KNOWN_SOLANA_MINTS,
  isLikelySolanaAddress,
  type AppEnv,
  type CoinGeckoClient,
  type JupiterSwapClient,
} from "@wrapped/core";

const SOLANA_MAINNET_CAIP2 = "solana:5eykt4UsFv8P8NJdTREpY1vzqKqZKvdp";

function setActionHeaders(reply: FastifyReply) {
  reply
    .header("Access-Control-Allow-Origin", "*")
    .header("Access-Control-Allow-Methods", "GET,POST,PUT,OPTIONS")
    .header(
      "Access-Control-Allow-Headers",
      "Content-Type, Authorization, Content-Encoding, Accept-Encoding, X-Accept-Action-Version, X-Accept-Blockchain-Ids",
    )
    .header("X-Action-Version", "2.1.3")
    .header("X-Blockchain-Ids", SOLANA_MAINNET_CAIP2);
}

/**
 * Standard Solana Actions (Blink) endpoints so any Blink-compatible wallet or client
 * can preview CoinGecko-verified swap details and request a signable Jupiter V2 transaction.
 */
export function registerSolanaActionRoutes(
  server: FastifyInstance,
  deps: { env: AppEnv; coingecko: CoinGeckoClient; jupiter: JupiterSwapClient },
): void {
  const { env, coingecko, jupiter } = deps;

  server.get("/actions.json", async (_request, reply) => {
    setActionHeaders(reply);
    return {
      rules: [
        {
          pathPattern: "/api/actions/**",
          apiPath: "/api/actions/**",
        },
      ],
    };
  });

  server.options("/api/actions/swap", async (_request, reply) => {
    setActionHeaders(reply);
    return reply.status(204).send();
  });

  server.get<{ Querystring: { outputMint?: string; amount?: string } }>(
    "/api/actions/swap",
    async (request, reply) => {
      setActionHeaders(reply);
      const outputMint =
        request.query.outputMint && isLikelySolanaAddress(request.query.outputMint)
          ? request.query.outputMint
          : WELL_KNOWN_SOLANA_MINTS.USDC;

      let symbol = outputMint === WELL_KNOWN_SOLANA_MINTS.USDC ? "USDC" : "Token";
      let priceLabel = "";
      let icon = `${env.WEB_APP_URL.replace(/\/$/, "")}/favicon.ico`;

      try {
        const token = await coingecko.getSolanaToken(outputMint);
        symbol = (token.data.attributes.symbol ?? symbol).toUpperCase();
        if (token.data.attributes.price_usd) {
          priceLabel = ` · $${Number(token.data.attributes.price_usd).toFixed(4)}`;
        }
        if (token.data.attributes.image_url) {
          icon = token.data.attributes.image_url;
        }
      } catch {
        // Fallback metadata
      }

      const baseHref = `/api/actions/swap?outputMint=${encodeURIComponent(outputMint)}`;
      return {
        type: "action",
        icon,
        title: `Wrapped: Swap SOL → ${symbol}${priceLabel}`,
        description:
          "CoinGecko-verified Solana swap routed through Jupiter Swap API V2. Non-custodial — you review and sign in your wallet. Data by CoinGecko.",
        label: `Swap for ${symbol}`,
        links: {
          actions: [
            { label: "0.01 SOL", href: `${baseHref}&amount=0.01` },
            { label: "0.05 SOL", href: `${baseHref}&amount=0.05` },
            { label: "0.1 SOL", href: `${baseHref}&amount=0.1` },
            {
              label: `Swap SOL → ${symbol}`,
              href: `${baseHref}&amount={amount}`,
              parameters: [
                {
                  name: "amount",
                  label: "SOL amount (e.g. 0.05)",
                  required: true,
                },
              ],
            },
          ],
        },
      };
    },
  );

  server.post<{
    Querystring: { outputMint?: string; amount?: string };
    Body: { account?: string };
  }>("/api/actions/swap", async (request, reply) => {
    setActionHeaders(reply);
    const account = request.body?.account?.trim();
    if (!account || !isLikelySolanaAddress(account)) {
      return reply.status(400).send({ message: "Valid Solana wallet `account` is required." });
    }

    const outputMint =
      request.query.outputMint && isLikelySolanaAddress(request.query.outputMint)
        ? request.query.outputMint
        : WELL_KNOWN_SOLANA_MINTS.USDC;
    const amountSol = Number(request.query.amount ?? "0.01");
    if (!Number.isFinite(amountSol) || amountSol <= 0 || amountSol > 100) {
      return reply.status(400).send({ message: "Amount must be a positive SOL amount." });
    }

    try {
      const amountLamports = BigInt(Math.round(amountSol * 1e9)).toString();
      const order = await jupiter.getOrder({
        inputMint: WELL_KNOWN_SOLANA_MINTS.SOL,
        outputMint,
        amount: amountLamports,
        taker: account,
      });

      if (!order.transaction) {
        return reply
          .status(422)
          .send({ message: order.errorMessage ?? "Jupiter did not return a signable transaction." });
      }

      return {
        type: "transaction",
        transaction: order.transaction,
        message: `Prepared ${amountSol} SOL swap via Jupiter Swap V2 (Data by CoinGecko).`,
      };
    } catch (err) {
      return reply.status(502).send({
        message: err instanceof Error ? err.message : "Failed to prepare Solana Action swap.",
      });
    }
  });
}
