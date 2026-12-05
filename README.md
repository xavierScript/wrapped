# Wrapped

**Crypto intelligence, right where conversations happen.**

Wrapped is a conversational Solana crypto intelligence companion for Telegram communities and everyday crypto users. Drop a Solana contract address, ask a question, send a voice note, or share a screenshot — Wrapped investigates live market data, liquidity, top holders, and risk flags, remembers what your group checked before, alerts you to live liquidity/price moves, and lets you simulate or execute user-signed Jupiter swaps in a companion web app.

## Architecture

This is a `pnpm` TypeScript monorepo:

- `packages/core` — Shared CoinGecko Pro (Analyst) client, model-agnostic OpenRouter LLM provider (defaulting to Gemini), Jupiter Swap API V2 client, 4-role investigation engine, and Supabase PostgreSQL Prisma client.
- `apps/bot` — `grammY` Telegram bot, Fastify companion & Solana Actions API server, and CoinGecko WebSocket (`G1`) proactive watchlist monitor.
- `apps/web` — Next.js + Tailwind CSS + `@solana/kit` / `@solana/react` companion web app for non-custodial Wallet Standard connection, Tier 1 Swap Simulation (Dry-Run), live Mainnet Jupiter swaps, and Wallet PnL views.

## Quick Start

1. **Install dependencies:**
   ```bash
   corepack enable
   pnpm install
   ```
2. **Configure environment variables:**
   ```bash
   cp .env.example .env
   ```
   Fill in your keys (never commit `.env`).
3. **Important Telegram Bot Setup (`@BotFather`):**
   - Run `/setprivacy` → select your bot → **Disable** so Wrapped can detect Solana token addresses and questions in group chats.
4. **Push Prisma schema to Supabase PostgreSQL:**
   ```bash
   pnpm db:generate
   pnpm db:push
   ```
5. **Run locally:**
   ```bash
   pnpm dev:bot
   pnpm dev:web
   ```

## How CoinGecko API Is Used

Wrapped uses the **CoinGecko Pro (Analyst) API** (`https://pro-api.coingecko.com/api/v3/` via `x-cg-pro-api-key`) and **CoinGecko WebSocket (`wss://stream.coingecko.com/v1`, channel `G1`)**:
- Solana token market data, metadata, GT security indicators, and holder distribution (`/onchain/networks/solana/tokens/{address}`, `/info`).
- Top liquidity pools, pool age, and recent buy/sell trade pressure (`/pools`, `/trades`, `/ohlcv`).
- Top token holders with PnL details (`/top_holders?include_pnl_details=true`).
- Wallet balances, trades, and realized/unrealized PnL (`/onchain/wallets/{address}/balances`, `/pnl`).
- Real-time price & liquidity reserve streaming for proactive group watchlist alerts (`OnchainSimpleTokenPrice`).

Market and onchain data powered by [CoinGecko](https://www.coingecko.com/en/api).

## How Solana Is Used

- **Solana Onchain Intelligence:** Deep Solana token, pool, trade, and holder inspection.
- **Wallet Standard Companion (`@solana/kit` + `@solana/react`):** Non-custodial wallet connection (Phantom, Solflare, Backpack, etc.).
- **Jupiter Swap API V2 (`/swap/v2/order` + `/swap/v2/execute`):** Live Mainnet quotes with built-in RPC `simulateTransaction` dry-run mode and user-signed Mainnet execution.
