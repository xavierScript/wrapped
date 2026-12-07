# Wrapped

**Check before you buy. Swap and pay safely on Solana.**

[![Live Web App](https://img.shields.io/badge/Web_App-usewrapped.vercel.app-0F5C4D?style=flat-square)](https://usewrapped.vercel.app)
[![Telegram Bot](https://img.shields.io/badge/Telegram_Bot-@wrapped__long__tail__bot-229ED9?style=flat-square)](https://t.me/wrapped_long_tail_bot)
[![Network](https://img.shields.io/badge/Solana-Mainnet_Live-141518?style=flat-square)](https://usewrapped.vercel.app)
[![Data](https://img.shields.io/badge/Data-CoinGecko_Pro_API-8DC63F?style=flat-square)](https://www.coingecko.com/en/api)

> **Hackathon Track:** CoinGecko × Superteam — **Long Tail: Consumer Apps**  
> **Originality:** Built from scratch during the CoinGecko × Superteam Long Tail Hackathon (December 2026).  
> **Data Attribution:** All market prices, DEX pools, megafilter discovery, trades, OHLCV candles, security signals, top holders, wallet PnL, and fiat exchange rates are powered by [CoinGecko API](https://www.coingecko.com/en/api).  
> **Demo Video (≤ 3 min):** _[Add YouTube / Loom / X link before submission]_ · Script in [docs/DEMO_SCRIPT.md](docs/DEMO_SCRIPT.md)

---

## The Consumer Problem & Two-Arm Solution

Everyday Solana users don't live inside ten-tab pro trading terminals — they discover tokens, ask friends *"is this legit?"*, and split expenses **inside Telegram chats**. When someone new to crypto sees *"$42K liquidity"* or *"top 10 hold 58%"*, they still don't know if they can actually sell back out, whether a single whale can drain the pool, or how to pay a friend €25 without manually converting tokens.

**Wrapped** solves this as **one unified consumer product across two complementary arms**:

- **Wrapped in Telegram (`@wrapped_long_tail_bot`):** Paste any Solana token address, send a **voice note** asking about a token, or forward a **chart screenshot**. Wrapped replies in plain English using live CoinGecko Pro data, remembers what your group checked before, alerts your chat in real time if pool liquidity drops, checks any wallet's PnL, creates multi-currency `/pay` links, and builds shareable weekly `/wrapped` recap cards.
- **Wrapped on the Web & Telegram Mini App (`usewrapped.vercel.app`):** Explore live Solana pools and interactive price charts, verify real exitability with a live **`$100` buy-then-sell exit test**, inspect wallet PnL, create multi-currency payment links, simulate swaps for **`$0`**, and sign transactions safely with your own Phantom, Solflare, or Backpack wallet.

---

## Judge Fast-Track: Test Everything Live in 60 Seconds (`$0` Required)

Everything below is **live on Solana Mainnet** right now — no local setup or wallet balance required:

| # | Flow to Verify | Live Link / Action | What You'll See |
|---|---|---|---|
| 1 | **Live Solana Radar & Home** | [usewrapped.vercel.app](https://usewrapped.vercel.app) | Live CoinGecko `megafilter` **Active Pools** + **Fresh Launches (`<48h`)**, instant search, interactive 6-feature walkthrough |
| 2 | **Safety Report + `$100` Exit Test** | [Inspect JUP Live](https://usewrapped.vercel.app/token/JUPyiwrYJFskUPiHa7hkeR8VUtAeFoSYbKedZNsDvCN) | Calibrated risk score, live Jupiter V2 `$100` round-trip exit check, Whale vs. Pool depth, 24h OHLCV chart, Skeptic counter-view, **Watch in Telegram** deep link |
| 3 | **Shareable `1200×630` PNG Cards** | [Token PNG](https://usewrapped.vercel.app/api/card/token/JUPyiwrYJFskUPiHa7hkeR8VUtAeFoSYbKedZNsDvCN) · [Wallet PNG](https://usewrapped.vercel.app/api/card/wallet/vines1vzrYbzLMRdu58ou5XTby4qAqVRLmqo36NKPTg) | Server-rendered Warm Paper PNG cards generated live from CoinGecko + Jupiter data |
| 4 | **Multi-Currency Pay Links (`/pay`)** | [Create a Payment Link](https://usewrapped.vercel.app/pay) | Price in `EUR`, `GBP`, `NGN`, `USD`, `CAD`, `AUD`, `MYR`, or `PHP` → quote any Solana token (`SOL`/`USDC`/`JUP`/`BONK`/`WIF`) → live liquidity check → **`$0` Simulation** |
| 5 | **Wallet Holdings & PnL** | [Inspect Wallet PnL](https://usewrapped.vercel.app/wallet) | Click **"Try a Sample Solana Wallet"** (or connect your own) for live CoinGecko balances, realized/unrealized PnL, and clickable holdings |
| 6 | **Live Telegram Bot + Mini App** | [@wrapped_long_tail_bot](https://t.me/wrapped_long_tail_bot) | Try `/check JUP`, `/compare JUP BONK`, `/pay 25 EUR <wallet> Dinner`, `/watch JUP`, `/wrapped`, or send a voice note / chart screenshot |
| 7 | **Solana Action (Blink) + API Health** | [actions.json](https://wrapped-bot-production.up.railway.app/actions.json) · [Health](https://wrapped-bot-production.up.railway.app/health) | Spec-compliant Blink (`https://wrapped-bot-production.up.railway.app/api/actions/swap?outputMint=JUPyiwrYJFskUPiHa7hkeR8VUtAeFoSYbKedZNsDvCN`, testable on [dial.to](https://dial.to)) |

---

## Live Previews

*Generated live on Solana Mainnet by Wrapped's `/api/card` engine (Warm Paper editorial UI with CoinGecko attribution):*

| Token Safety Check PNG Card (`$100` Round-Trip Exit Test + Skeptic View) | Wallet Wrapped PNG Card (Live Balances & PnL) |
|---|---|
| ![Wrapped JUP Safety Check Card](docs/screenshots/token-card-jup.png) | ![Wrapped Solana Wallet Card](docs/screenshots/wallet-card.png) |

> _Tip before final submission: drop 1–2 additional screenshots of the live Web Safety Report and a Telegram group check into `docs/screenshots/` and link them right here._

---

## Why Wrapped Stands Out for Everyday Consumers

1. **Live `$100` Round-Trip Exit Test & Whale-vs-Pool Depth:**  
   CoinGecko's docs note `no_honeypot` is unavailable on Solana, and raw liquidity figures mean little to newcomers. Wrapped runs live forward (`SOL → Token`) and immediate reverse (`Token → SOL`) Jupiter Swap V2 quotes priced via CoinGecko to answer in plain English: *"Buying `$100` and selling right back returns `~$99.92` (`0.08%` cost)"* — automatically flagging unexitable traps and comparing the #1 non-pool holder directly against total pool liquidity.
2. **Multi-Currency "Pay with Any Token" (`/pay` + Solana Pay):**  
   Merchants and friends price requests in local fiat (`EUR`, `GBP`, `NGN`, `USD`, `CAD`, `AUD`, `MYR`, `PHP`) using live CoinGecko exchange rates. Payers settle using `SOL`, `USDC`, `JUP`, `BONK`, or `WIF` after Wrapped checks pool liquidity and quotes the USDC conversion — with a **`$0` Simulation** button and 1-tap **Send in Telegram**.
3. **Backtested `/wrapped` Weekly Group & Wallet Digest:**  
   Every group check is remembered privately per chat (`chat_id` isolated). Running `/wrapped` backtests the past 7 days of group token checks against live CoinGecko prices — quantifying **Rugs Dodged** (high-risk warnings that later dropped `≥30%`) and **Top Group Call** — and posts a shareable `1200×630` PNG card right into chat.
4. **Multimodal Voice Notes & Screenshot Verification:**  
   Forward a chart screenshot or record a 5-second Telegram voice note (*"Compare JUP and BONK liquidity"*). Wrapped transcribes audio or identifies the token via OpenRouter (with automatic model fallback) and **always fetches fresh numbers from CoinGecko Pro** — never trusting unverified figures inside an image.
5. **Bidirectional Telegram ↔ Web + Native Mini App:**  
   Every Telegram reply opens Wrapped's Warm Paper UI natively inside Telegram's Mini App in DMs (or web URL in groups). Every web Safety Report includes a 1-tap **Watch in Telegram** deep link (`?start=watch_<mint>`) that subscribes your chat to real-time WebSocket liquidity alerts.
6. **Proactive CoinGecko WebSocket (`G1`) Alerts:**  
   `/watch <token>` streams real-time Solana price and liquidity reserves over `wss://stream.coingecko.com/v1`, notifying chats automatically on `≥15%` liquidity drops or `±10%` price swings.

---

## How CoinGecko API Is Used

Wrapped uses **CoinGecko Pro (Analyst) API** (`https://pro-api.coingecko.com/api/v3/` with `x-cg-pro-api-key`) and **CoinGecko WebSocket (`wss://stream.coingecko.com/v1`)** as its deterministic source of truth. The AI layer never invents or guesses market numbers.

| CoinGecko Endpoint | What It Powers in Wrapped | Source File |
|---|---|---|
| `GET /onchain/networks/solana/tokens/{address}` | Live price, FDV, market cap, 24h volume, total pool reserves | [client.ts](packages/core/src/coingecko/client.ts), [dataAnalysts.ts](packages/core/src/analysts/dataAnalysts.ts) |
| `GET /onchain/networks/solana/tokens/{address}/info` | GT trust score, mint & freeze authority status, holder count, top-10 concentration, launchpad status | [dataAnalysts.ts](packages/core/src/analysts/dataAnalysts.ts), [skeptic.ts](packages/core/src/analysts/skeptic.ts) |
| `GET /onchain/networks/solana/tokens/{address}/pools` | Top DEX pools, pool age, liquidity-to-FDV depth, 24h buy/sell transaction counts | [dataAnalysts.ts](packages/core/src/analysts/dataAnalysts.ts) |
| `GET /onchain/networks/solana/pools/{pool_address}/trades` | Recent buy vs. sell volume and sell-pressure percentage | [dataAnalysts.ts](packages/core/src/analysts/dataAnalysts.ts) |
| `GET /onchain/networks/solana/tokens/{address}/top_holders?include_pnl_details=true` | Top 10 holder distribution, unrealized PnL table, and Whale-vs-Pool shock calculation | [exitTest.ts](packages/core/src/analysts/exitTest.ts) |
| `GET /onchain/pools/megafilter?networks=solana&checks=on_coingecko,good_gt_score` | Live **Solana Radar** (**Active Pools** + **Fresh Launches `<48h`**) on `/` with spoof filtering | [radar.ts](packages/core/src/analysts/radar.ts) |
| `GET /onchain/networks/solana/tokens/{address}/ohlcv/hour` | Interactive 24h OHLCV price area chart on `/token/[address]` | [routes.ts](apps/bot/src/api/routes.ts) |
| `GET /onchain/wallets/{address}/balances?networks=solana` | Live Solana wallet token holdings & total USD balance (`/wallet`, `/wrapped`) | [walletAnalyzer.ts](packages/core/src/analysts/walletAnalyzer.ts) |
| `GET /onchain/wallets/{address}/pnl?networks=solana` | Realized PnL, unrealized PnL, and derived win rate from `token_stats` | [walletAnalyzer.ts](packages/core/src/analysts/walletAnalyzer.ts) |
| `GET /onchain/networks/solana/wallets/{address}/trades` | Recent wallet trade count & digest summary for `/wrapped <wallet>` | [wrappedDigest.ts](packages/core/src/digest/wrappedDigest.ts) |
| `GET /simple/price` & `GET /onchain/search/pools` | Live `USD/EUR/GBP/NGN/CAD/AUD/MYR/PHP` conversion rates for `/pay`, SOL pricing for the `$100` exit test, and symbol-to-mint resolution | [paymentEngine.ts](packages/core/src/payments/paymentEngine.ts), [exitTest.ts](packages/core/src/analysts/exitTest.ts) |
| `wss://stream.coingecko.com/v1` (`OnchainSimpleTokenPrice` / `G1`) | Real-time proactive liquidity-drop and price-swing alerts for `/watch` | [coingeckoWatcher.ts](apps/bot/src/watchers/coingeckoWatcher.ts) |

Visible **CoinGecko attribution** appears on every Telegram card, `1200×630` PNG card, Solana Action description, and web page following the [CoinGecko Attribution Guide](https://brand.coingecko.com/resources/attribution-guide).

---

## How Solana Is Used

1. **Solana Mainnet Intelligence & Screening:** Resolves Solana base58 mints and analyzes SPL authorities, DEX pools, holder PnL, wallet PnL, and fresh Solana launches live on mainnet.
2. **Jupiter Swap API V2 (`GET /swap/v2/order` + `POST /swap/v2/execute`):**
   - Powers the live **`$100` Round-Trip Exit Test** (`SOL → Token → SOL`) to detect exit traps and hidden slippage before a user commits funds ([exitTest.ts](packages/core/src/analysts/exitTest.ts)).
   - Builds fresh signable mainnet swap transactions for `/swap/[intentId]` and `/pay/[id]` ([jupiter/client.ts](packages/core/src/jupiter/client.ts)).
3. **Zero-Cost Mainnet RPC Simulation (`simulateTransaction`):**  
   Both `/swap/[intentId]` and `/pay/[id]` run live Solana mainnet RPC simulation (`POST /api/swap/simulate`, `POST /api/pay/:id/quote?simulate=true`) so users and judges can verify routes end-to-end with **`$0` SOL**.
4. **Non-Custodial Signing (`@solana/kit` + `@solana/kit-plugin-wallet` + `@solana/react`):**  
   Desktop users connect via Wallet Standard (Phantom, Solflare, Backpack, Jupiter, OKX). Mobile and Telegram WebView users get 1-tap **Open in Phantom** / **Open in Solflare** deep links directly to the active checkout page. Wrapped never touches private keys.
5. **Multi-Currency Solana Pay Checkout (`/pay` & `/pay/[id]`):**  
   Quotes local fiat in USDC, checks paying-token DEX liquidity, and routes via Jupiter V2 or standard Solana Pay USDC URIs (`solana:<recipient>?spl-token=...`).
6. **Solana Actions (Blinks):**  
   Spec-compliant `GET /actions.json` and `GET`/`POST /api/actions/swap` with `X-Action-Version` and `X-Blockchain-Ids` headers returning signable mainnet swap transactions ([actions.ts](apps/bot/src/api/actions.ts)).

---

## Architecture

```mermaid
flowchart LR
    TG["Telegram Groups & DMs\n(Mini App · PNG Cards · Voice · /wrapped · /pay)"] --> Bot["apps/bot\n(grammY + Fastify + CG WS G1)"]
    Web["apps/web\n(Next.js 15 Warm Paper UI + PNG Cards)"] --> Bot
    Blink["Solana Actions / Blinks"] --> Bot
    Bot --> Core["packages/core\n(4-Role Analysts · Exit Test · Backtester · Pay Engine)"]
    Core --> CG["CoinGecko Pro API\n(REST + Megafilter + WebSocket G1)"]
    Core --> OR["OpenRouter LLM\n(Model-Agnostic / Gemini + Auto-Fallback)"]
    Core --> Jup["Jupiter Swap API V2\n(/order + /execute)"]
    Core --> DB["Supabase PostgreSQL\n(Prisma + PgBouncer Safe)"]
```

| Package | Responsibility |
|---|---|
| [`packages/core`](packages/core) | CoinGecko Pro client (REST + Megafilter + Wallet), OpenRouter model-agnostic LLM provider (with automatic fallback), Jupiter Swap V2 client, 4-role Investigation + Skeptic engine, `$100` Round-Trip Exit Test & Whale Shock calculator, Backtested `/wrapped` digest engine, Multi-Currency Payment engine, Community Memory, Alert Evaluator, Multimodal voice/screenshot extractors, Prisma schema + PgBouncer URL normalizer |
| [`apps/bot`](apps/bot) | `grammY` Telegram bot (passive context filter, `/start` deep links, `/check`, `/compare`, `/wallet`, `/wrapped`, `/pay`, `/watch`, `/memory`, `/forget`, voice & photo handlers, Mini App buttons, PNG delivery), Fastify companion & Solana Actions Blink API, live CoinGecko WebSocket `G1` monitor |
| [`apps/web`](apps/web) | Next.js 15 + Tailwind CSS v4 + `@solana/kit` / `@solana/react` Warm Paper UI (`/`, `/token/[address]`, `/swap/[intentId]`, `/pay`, `/pay/[id]`, `/wallet`, `/telegram`, plus `1200×630` `next/og` `ImageResponse` PNG routes) |

---

## Telegram Commands & Natural Gestures

| Command / Gesture | What It Does |
|---|---|
| *Paste any Solana address* | Automatic Safety Check + `$100` Round-Trip Exit Test + Whale Shock + inline buttons |
| *Send Voice Note or Screenshot* | Transcribes audio / identifies token in image and verifies live CoinGecko data |
| `/check <symbol or CA>` | Full safety report with `Deep Dive`, `vs SOL`, `Watch`, `Quote 0.1 SOL`, `Share Card`, and Mini App buttons |
| `/compare <A> <B>` | Side-by-side comparison of two Solana tokens on liquidity, momentum, and risk |
| `/pay <amt> <fiat> <wallet> [memo]` | Local-currency payment link (`EUR`, `GBP`, `NGN`, `USD`, `CAD`, `AUD`, `MYR`, `PHP`) payable in any token |
| `/wallet <solana_address>` | Live Solana token balances, realized PnL, unrealized PnL, and win rate |
| `/wrapped [wallet]` | Shareable `1200×630` PNG card: backtested 7-day Group Digest (rugs dodged + top call) or Wallet Wrapped |
| `/watch <token>` / `/watchlist` / `/unwatch` | Live CoinGecko WebSocket (`G1`) liquidity-drop & price-swing alerts |
| `/memory [on\|off]` / `/forget` | Chat-scoped investigation memory & instant privacy erasure |

---

## Quick Start (Run Locally)

### Prerequisites
- **Node.js `>= 20.18`** (tested on `v24.10.0`) & **pnpm** via Corepack (`corepack enable`)
- **CoinGecko Analyst (Pro) API key** (or Demo key with `COINGECKO_API_TIER=demo`)
- **OpenRouter API key** (defaults to `google/gemini-2.5-flash` with automatic fallback via `.env`)
- **Telegram Bot token** from `@BotFather`
- **Supabase PostgreSQL** connection strings (`DATABASE_URL` pooled `:6543` + `DIRECT_URL` direct `:5432`)
- Optional free **Jupiter API key** from [portal.jup.ag](https://portal.jup.ag)

### 1. Install & Configure Environment
```bash
corepack enable
pnpm install
cp .env.example .env
```
Populate your keys in `.env` (**never commit `.env` or real API keys**).  
*(Note: `apps/web` defaults to `http://localhost:3001` out of the box locally; create `apps/web/.env.local` only if you want to override `NEXT_PUBLIC_BOT_API_URL` or `NEXT_PUBLIC_SOLANA_RPC_URL`.)*

> **Important `@BotFather` step for group chats:**  
> Open `@BotFather` → `/setprivacy` → select your bot → **Disable** so Wrapped can spot pasted Solana addresses in groups without slash commands.

### 2. Generate Prisma Client & Push Schema
```bash
pnpm db:generate
pnpm db:push
```

### 3. Start Bot + API Server and Companion Web App
```bash
# Terminal 1 — Telegram Bot + Fastify API + CoinGecko WebSocket Monitor
pnpm dev:bot

# Terminal 2 — Next.js Companion Web App & PNG Card Renderer
pnpm dev:web
```
- Companion Web App: `http://localhost:3000`
- Bot API & Health Check: `http://localhost:3001/health`
- Solana Action (Blink) Manifest: `http://localhost:3001/actions.json`

### 4. Verify Automated Tests & Production Build
Wrapped includes **36 automated unit tests** (`33` in `@wrapped/core` + `3` in `@wrapped/bot`) covering CoinGecko & Jupiter clients, authority/honeypot parsing, blue-chip risk calibration, `$100` exit tests, whale shock, radar spoof filtering, backtested `/wrapped` digests, multi-currency `/pay`, PgBouncer pooling, and Telegram HTML escaping:

```bash
pnpm test
pnpm build
```

---

## Security & Privacy Guardrails

- **Strictly Non-Custodial:** Wrapped never stores private keys or signs transactions autonomously; users always approve transactions directly in their own wallet.
- **No Fabricated Market Data:** Every price, liquidity reserve, exit-test return, wallet PnL figure, and fiat rate comes deterministically from CoinGecko Pro or Jupiter V2; screenshots and untrusted token metadata are sanitized and never trusted as price sources.
- **Chat-Scoped Memory:** Investigation snapshots are strictly isolated by `chat_id` and can be paused or wiped anytime via `/memory off` or `/forget`.
- **Zero Client Secrets:** All API keys stay strictly server-side in `apps/bot`; `.env.example` contains placeholders only.
