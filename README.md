# Wrapped

**Crypto intelligence, right where conversations happen.**

Wrapped is a consumer-first Solana crypto intelligence companion built for Telegram groups, DMs, and everyday users. Instead of leaving a group chat to open five tabs of charts, block explorers, and DEX screens, users simply paste a Solana token address, ask a question, drop a voice note, or share a screenshot. Wrapped investigates live market, liquidity, holder, and security data through **CoinGecko Pro (Analyst) API**, remembers what your community checked before, streams real-time liquidity/price alerts over **CoinGecko WebSocket (`G1`)**, and lets users simulate or execute non-custodial **Solana swaps via Jupiter Swap API V2**.

> **Hackathon Track:** CoinGecko × Superteam — **Consumer Track**  
> **Data Attribution:** All market, onchain pool, trade, top-holder, OHLCV, and wallet PnL data is powered by [CoinGecko API](https://www.coingecko.com/en/api).

---

## Core Capabilities

1. **Context-Aware Group Intelligence:** Zero-cost deterministic pre-filter detects Solana base58 addresses, `$TICKER`s, replies, and mentions in Telegram groups without spamming casual chatter.
2. **4-Role Token Investigation (Market · Liquidity · Security · Skeptic):** Runs parallel CoinGecko Pro analysts + deterministic red-flag risk scoring + plain-English beginner synthesis (with a dedicated Skeptic verdict that challenges hype and discloses missing data).
3. **Community Intelligence Memory:** Stores group-scoped investigation snapshots (`chat_id` isolated) in Supabase PostgreSQL and automatically displays **"Since last check"** diffs (price %, liquidity drops, top-10 concentration shifts, risk changes). Includes `/memory [on|off]` and `/forget`.
4. **Proactive Watchlist Alerts (CoinGecko WebSocket `G1`):** Real-time `OnchainSimpleTokenPrice` stream monitors watched Solana tokens for liquidity reserve drops (≥15%) and sharp price moves (±10%) with cooldown protection.
5. **Multimodal Voice Notes & Screenshots:** Send a Telegram voice note (`.ogg`) or chart/token screenshot — OpenRouter Gemini extracts the intent/token and Wrapped verifies **live** data directly against CoinGecko Pro (never trusting numbers inside an image).
6. **Conversation-to-Action (Solana Swaps & Blinks):** Request a swap in chat → open the non-custodial Companion Web App (`/swap/[intentId]`) with a CoinGecko Pre-Swap Safety Gate, 30s live Jupiter Swap V2 quote, **Tier 1 Dry-Run Simulation (\$0 SOL required)**, and **Tier 3 Live Mainnet Signing** via Wallet Standard (`@solana/kit`). Also exposes standard **Solana Actions (Blinks)** at `/api/actions/swap`.

---

## Architecture

```mermaid
flowchart LR
    TG["Telegram Groups & DMs\n(Text · Voice · Screenshots)"] --> Bot["apps/bot\n(grammY + Fastify + CG WebSocket G1)"]
    Web["apps/web\n(Next.js + @solana/kit + @solana/react)"] --> Bot
    Blink["Solana Blinks / Actions Clients"] --> Bot
    Bot --> Core["packages/core\n(4-Role Analysts · Memory · Tool Orchestrator)"]
    Core --> CG["CoinGecko Pro API\n& WebSocket G1"]
    Core --> OR["OpenRouter LLM\n(Model-Agnostic / Gemini)"]
    Core --> Jup["Jupiter Swap API V2\n(/order + /execute)"]
    Core --> DB["Supabase PostgreSQL\n(Prisma)"]
```

### Monorepo Layout

| Package | Responsibility |
|---|---|
| `packages/core` | CoinGecko Pro client, model-agnostic OpenRouter LLM provider, Jupiter Swap V2 client, 4-role Investigation & Skeptic engine, Token Comparator, Wallet PnL analyzer, Community Memory, Alert Evaluator, Multimodal extractors, Prisma schema |
| `apps/bot` | `grammY` Telegram bot (commands, context filter, inline buttons, voice/photo handlers), Fastify companion & Solana Actions API server, live CoinGecko WebSocket `G1` watcher |
| `apps/web` | Next.js 15 + Tailwind CSS + `@solana/kit` / `@solana/react` companion UI (`/`, `/token/[address]`, `/swap/[intentId]`, `/wallet`) |

---

## How CoinGecko API Is Used

Wrapped relies on the **CoinGecko Pro (Analyst) API** (`https://pro-api.coingecko.com/api/v3/` with `x-cg-pro-api-key`) and **CoinGecko WebSocket** (`wss://stream.coingecko.com/v1`) as the single source of truth for all market and onchain metrics — the AI never invents numbers:

- **Token Market & Metadata:** `GET /onchain/networks/solana/tokens/{address}` & `/onchain/networks/solana/tokens/{address}/info` (price, FDV, 24h volume, GT Score, mint/freeze authorities, launchpad graduation, holder distribution)
- **Liquidity & Trade Flow:** `GET /onchain/networks/solana/tokens/{address}/pools` & `/onchain/networks/solana/pools/{pool_address}/trades` (pool reserves, pool age, 24h buys/sells, recent sell pressure)
- **Top Holders & PnL:** `GET /onchain/networks/solana/tokens/{address}/top_holders?holders=10&include_pnl_details=true`
- **Historical Price Trend:** `GET /onchain/networks/solana/tokens/{address}/ohlcv/hour` (powers the 24h sparkline in `/token/[address]`)
- **Token & Pool Search:** `GET /onchain/search/pools?network=solana` & `GET /search` + `GET /simple/price?vs_currencies=usd,sol`
- **Wallet Holdings & PnL:** `GET /onchain/wallets/{address}/balances` & `GET /onchain/wallets/{address}/pnl`
- **Real-Time Proactive Alerts:** WebSocket `OnchainSimpleTokenPrice` (`G1`) streaming live price (`p`) and liquidity reserves (`r` / `tr`) for `/watch` alerts

Every Telegram card, alert, Solana Action description, and companion web page displays visible CoinGecko attribution following the [CoinGecko Attribution Guide](https://brand.coingecko.com/resources/attribution-guide).

---

## How Solana Is Used

1. **Solana Onchain Intelligence:** Resolves Solana base58 mints and analyzes live Solana DEX pools, trades, mint/freeze authorities, top holders, and wallet PnL.
2. **Modern Non-Custodial Wallet Integration:** `apps/web` uses `@solana/kit`, `@solana/kit-plugin-rpc`, `@solana/kit-plugin-wallet`, and `@solana/react` for Wallet Standard discovery (Phantom, Solflare, Backpack) — Wrapped never touches private keys or signs autonomously.
3. **Jupiter Swap API V2 (`GET /swap/v2/order` + `POST /swap/v2/execute`):**
   - **Tier 1 Dry-Run Simulation (`POST /api/swap/simulate`):** Verifies live Jupiter Mainnet routes and runs Solana RPC `simulateTransaction` so judges can test end-to-end with **\$0 SOL**.
   - **Tier 3 Live Mainnet Execution (`POST /api/swap/execute`):** Users review CoinGecko risk flags + live quote countdown, sign in their wallet, execute on Mainnet, and receive a Solscan transaction link back in Telegram.
4. **Solana Actions (Blinks):** Spec-compliant `GET /actions.json`, `GET /api/actions/swap`, and `POST /api/actions/swap` endpoints returning signable Jupiter V2 transactions.

---

## Quick Start (Run Locally)

### Prerequisites
- Node.js `>= 20.18` (tested on `v24.10.0`)
- `pnpm` via Corepack (`corepack enable`)
- A **CoinGecko Analyst (Pro) API key** (or Demo key with `COINGECKO_API_TIER=demo`)
- An **OpenRouter API key** (defaults to `google/gemini-2.5-flash`; switchable to any model via `.env`)
- A **Telegram Bot token** from `@BotFather`
- A **Supabase PostgreSQL** database (`DATABASE_URL` pooled + `DIRECT_URL` direct)
- Optional free **Jupiter API key** from [portal.jup.ag](https://portal.jup.ag)

### 1. Install Dependencies
```bash
corepack enable
pnpm install
```

### 2. Configure Environment Variables
```bash
cp .env.example .env
```
Fill in your keys in `.env`. **Never commit `.env` or real API keys.**

> **Important `@BotFather` Step for Group Chats:**  
> Open `@BotFather` → `/setprivacy` → select your bot → **Disable**. This allows Wrapped to detect pasted Solana contract addresses in Telegram groups without requiring a slash command.

### 3. Push Prisma Schema to Supabase
```bash
pnpm db:generate
pnpm db:push
```

### 4. Start Bot + API Server and Companion Web App
In terminal 1:
```bash
pnpm dev:bot
```
In terminal 2:
```bash
pnpm dev:web
```
- Companion Web App: `http://localhost:3000`
- Bot API / Health Check: `http://localhost:3001/health`
- Solana Action (Blink) Manifest: `http://localhost:3001/actions.json`

### 5. Run Tests & Production Build
```bash
pnpm test
pnpm build
```

---

## Telegram Commands

| Command | Description |
|---|---|
| *Paste any Solana CA* | Automatic Pre-Swap Risk, Liquidity, Holder & Skeptic Verdict card |
| `/check <symbol or CA>` | Full 4-role investigation with interactive buttons (`Deep Dive`, `vs SOL`, `Watch`, `Quote 0.1 SOL`) |
| `/compare <A> <B>` | Side-by-side comparison of two Solana tokens |
| `/wallet <solana_address>` | Wallet token balances, realized PnL, and unrealized PnL |
| `/watch <symbol or CA>` | Subscribe chat to live CoinGecko WebSocket (`G1`) price & liquidity drop alerts |
| `/watchlist` / `/unwatch <token>` | View or remove active alerts |
| `/memory [on\|off]` / `/forget` | View chat-scoped investigation memory, toggle tracking, or wipe history |
| *Send Voice Note or Screenshot* | Multimodal intent/token extraction verified against live CoinGecko data |

---

## Screenshots & Demo

> **Demo Video (≤ 3 min):** _[Add your YouTube / Loom / X demo link here before submitting]_  
> See [docs/DEMO_SCRIPT.md](./docs/DEMO_SCRIPT.md) for the exact 3-minute Consumer walkthrough script.

| Feature | Preview |
|---|---|
| Telegram Pre-Swap Verdict & Inline Actions | _Add `docs/screenshots/telegram-check.png`_ |
| Voice Note + Community Memory Diff | _Add `docs/screenshots/telegram-voice-memory.png`_ |
| Companion Swap Review & Dry-Run Simulation | _Add `docs/screenshots/web-swap-simulate.png`_ |
| Token Deep-Dive (OHLCV + Top Holders PnL) | _Add `docs/screenshots/web-token-detail.png`_ |

---

## Security & Privacy Guardrails

- **No Custodial Keys:** Wrapped never stores private keys or executes swaps autonomously.
- **No Fabricated Figures:** Every price, liquidity reserve, holder %, and swap quote comes deterministically from CoinGecko Pro or Jupiter V2; onchain text is treated as untrusted input.
- **Scoped Community Memory:** Snapshots are isolated strictly by `chat_id` with explicit `/memory off` and `/forget` controls.
- **Server-Side Secrets Only:** `COINGECKO_API_KEY`, `OPENROUTER_API_KEY`, `TELEGRAM_BOT_TOKEN`, and `JUPITER_API_KEY` are never exposed to `apps/web`.
