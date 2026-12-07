# Wrapped

**Ask, check, and act on Solana — without leaving your chat.**

Wrapped is a consumer-first Solana crypto intelligence & payment companion built for Telegram groups, DMs, and the web. Drop a Solana token address, send a voice note, or share a chart screenshot — Wrapped runs a plain-English safety & liquidity check powered by **CoinGecko Pro (Analyst) API**, executes a live **\$100 Round-Trip Exit Test** via **Jupiter Swap API V2** to catch hidden sell taxes and exit traps, remembers what your group checked before, generates shareable **Backtested `/wrapped` PNG Cards**, streams real-time liquidity alerts over **CoinGecko WebSocket (`G1`)**, and lets anyone **swap or pay in local currencies (`EUR`, `GBP`, `NGN`, `USD`, `CAD`, `AUD`, `MYR`, `PHP`) using any Solana token**.

> **Hackathon Track:** CoinGecko × Superteam — **Long Tail: Consumer Apps**  
> **Data Attribution:** All market, pool, megafilter, trade, top-holder, OHLCV, fiat rate, and wallet PnL data is powered by [CoinGecko API](https://www.coingecko.com/en/api).

---

## Why Wrapped Stands Out

1. **Live `$100` Round-Trip Exit Test & Whale-vs-Pool Shock Check:**  
   CoinGecko's own docs note `no_honeypot` isn't supported on Solana — and beginners don't know what *"\$42k liquidity"* means. Wrapped runs live forward (`SOL → Token`) + immediate reverse (`Token → SOL`) Jupiter Swap V2 quotes priced via CoinGecko to tell users plainly: *"If you put in \$100 and sold right away, you'd get back ~\$98.60 (1.4% cost)"* — automatically flagging unexitable traps and comparing the #1 non-pool whale directly against total pool depth (`3.2× pool`).
2. **Backtested `/wrapped` Weekly Digest & Shareable PNG Cards:**  
   Every token check is remembered per chat (`chat_id` isolated). Running `/wrapped` backtests every token your group checked over the past 7 days against **live CoinGecko data** — quantifying **Rugs Dodged** (high-risk warnings that later dropped ≥30%) and **Top Group Call** — and delivers a crisp `1200×630` Warm Paper PNG card right in Telegram (plus `/wrapped <wallet>` and one-tap **🖼 Share Card** PNGs on any token).
3. **Native Telegram Mini App + Live CoinGecko `megafilter` Radar:**  
   Inline buttons open Wrapped's Warm Paper UI natively inside Telegram's Mini App sheet in private chats (with HTTPS URL links in groups). On the web home page (`/`), a live **Solana Radar** powered by CoinGecko Analyst's exclusive `/onchain/pools/megafilter` surfaces both active liquid pools and brand-new launches (`<48h`) for instant 1-click inspection.
4. **Multi-Currency "Pay Anyone with Any Token" (`/pay` + Solana Pay):**  
   Price requests in `EUR`, `GBP`, `NGN`, `USD`, `CAD`, `AUD`, `MYR`, or `PHP` via live CoinGecko fiat exchange rates. Recipients settle in exact USDC while payers use `SOL`, `USDC`, `JUP`, `BONK`, or `WIF` — with live CoinGecko liquidity verification, `$0` dry-run simulation, and non-custodial Wallet Standard signing.
5. **Multimodal Voice Notes & Screenshot Verification:**  
   Send a Telegram voice note (`.ogg`) or chart screenshot — OpenRouter (Gemini with automatic 404 fallback) extracts intent/token identifiers while Wrapped **always verifies live numbers directly from CoinGecko Pro** (never trusting unverified figures inside a screenshot).
6. **Proactive CoinGecko WebSocket (`G1`) Liquidity & Price Alerts:**  
   `/watch <token>` streams real-time Solana price (`p`) and total liquidity reserves (`r` / `tr`) over `wss://stream.coingecko.com/v1`, posting plain-English group alerts on ≥15% liquidity drops or ±10% price swings.

---

## Architecture

```mermaid
flowchart LR
    TG["Telegram Groups & DMs\n(Mini App · PNG Cards · Voice · /wrapped · /pay)"] --> Bot["apps/bot\n(grammY + Fastify + CG WS G1)"]
    Web["apps/web\n(Next.js Warm Paper UI + Satori PNG Cards)"] --> Bot
    Blink["Solana Actions / Blinks"] --> Bot
    Bot --> Core["packages/core\n(4-Role Analysts · Exit Test · Backtester · Pay Engine)"]
    Core --> CG["CoinGecko Pro API\n(REST + Megafilter + WebSocket G1)"]
    Core --> OR["OpenRouter LLM\n(Model-Agnostic / Gemini + Auto-Fallback)"]
    Core --> Jup["Jupiter Swap API V2\n(/order + /execute)"]
    Core --> DB["Supabase PostgreSQL\n(Prisma)"]
```

### Monorepo Layout

| Package | Responsibility |
|---|---|
| `packages/core` | CoinGecko Pro client (REST + Megafilter), model-agnostic OpenRouter provider (with 404 fallback), Jupiter Swap V2 client, 4-role Investigation + Skeptic engine, `$100` Round-Trip Exit Test & Whale Shock calculator, Backtested Group & Wallet Wrapped engine, Multi-Currency Payment engine, Community Memory, Alert Evaluator, Multimodal extractors, Prisma schema |
| `apps/bot` | `grammY` Telegram bot (passive context filter, `/check`, `/compare`, `/wallet`, `/wrapped`, `/pay`, `/watch`, `/memory`, `/forget`, voice & photo handlers, Mini App buttons, PNG photo delivery), Fastify companion & Solana Actions Blink API, live CoinGecko WebSocket `G1` monitor |
| `apps/web` | Next.js 15 + Tailwind CSS v4 + `@solana/kit` / `@solana/react` Warm Paper companion UI (`/`, `/token/[address]`, `/swap/[intentId]`, `/pay`, `/pay/[id]`, `/wallet`, `/telegram`, plus `1200×630` `next/og` `ImageResponse` PNG card routes) |

---

## How CoinGecko API Is Used

Wrapped uses **CoinGecko Pro (Analyst) API** (`https://pro-api.coingecko.com/api/v3/` with `x-cg-pro-api-key`) and **CoinGecko WebSocket** (`wss://stream.coingecko.com/v1`) as its deterministic source of truth — the AI never invents market numbers:

- **Token Market, Security & Holders:** `GET /onchain/networks/solana/tokens/{address}`, `/info` (GT Score, mint/freeze authorities, launchpad status, holder distribution), and `/top_holders?holders=10&include_pnl_details=true` (feeds Whale-vs-Pool shock math & Top Holders PnL table)
- **Liquidity, Pool Age & Trade Flow:** `GET /onchain/networks/solana/tokens/{address}/pools` and `/onchain/networks/solana/pools/{pool_address}/trades`
- **Exclusive Analyst Pool Screening:** `GET /onchain/pools/megafilter?networks=solana` (powers the live **Active Pools** & **Fresh Launches `<48h`** Solana Radar on `/`)
- **Historical Charting:** `GET /onchain/networks/solana/tokens/{address}/ohlcv/hour` (powers the interactive hover-crosshair 24h chart on `/token/[address]`)
- **Wallet Holdings, Trades & PnL:** `GET /onchain/wallets/{address}/balances`, `/pnl`, and `/onchain/networks/solana/wallets/{address}/trades` (powers `/wallet` and `/wrapped <wallet>`)
- **Multi-Currency Fiat Rates & Coin Search:** `GET /simple/price?ids=usd-coin&vs_currencies=eur,gbp,ngn,cad,aud,myr,php,usd` (powers `/pay` local-currency checkout) + `/simple/price?ids=solana&vs_currencies=usd` + `/onchain/search/pools`
- **Real-Time Proactive Alerts:** WebSocket `OnchainSimpleTokenPrice` (`G1`) streaming live price (`p`) and liquidity reserves (`r` / `tr`)

Visible **CoinGecko attribution** appears on every Telegram card, PNG share card, Solana Action description, and companion web page following the [CoinGecko Attribution Guide](https://brand.coingecko.com/resources/attribution-guide).

---

## How Solana Is Used

1. **Solana Onchain Intelligence & Live Pool Screening:** Resolves Solana base58 mints and analyzes DEX pools, trade flow, authorities, top-holder PnL, and wallet PnL.
2. **Jupiter Swap API V2 (`GET /swap/v2/order` + `POST /swap/v2/execute`):**
   - **Live `$100` Round-Trip Exit Test:** Forward (`SOL → Token`) + reverse (`Token → SOL`) quoting to verify real exitability & slippage before anyone buys.
   - **Zero-Cost Dry-Run Simulation (`POST /api/swap/simulate` & `POST /api/pay/:id/quote`):** Runs Solana RPC `simulateTransaction` so judges can test swaps and multi-currency payments end-to-end with **\$0 SOL**.
   - **Live Non-Custodial Mainnet Execution:** Users review the safety gate, sign directly in Phantom/Solflare via `@solana/kit` + `@solana/kit-plugin-wallet` + `@solana/react`, and receive a Solscan link back in Telegram.
3. **Multi-Currency Solana Pay Checkout (`/pay` & `/pay/[id]`):** Local fiat pricing → live CoinGecko liquidity check → Jupiter conversion or Solana Pay USDC URI (`solana:<recipient>?spl-token=...`).
4. **Solana Actions (Blinks):** Spec-compliant `GET /actions.json` and `GET`/`POST /api/actions/swap` returning signable Jupiter V2 transactions with `X-Action-Version` and `X-Blockchain-Ids` headers.

---

## Quick Start (Run Locally)

### Prerequisites
- Node.js `>= 20.18` (tested on `v24.10.0`)
- `pnpm` via Corepack (`corepack enable`)
- **CoinGecko Analyst (Pro) API key** (or Demo key with `COINGECKO_API_TIER=demo`)
- **OpenRouter API key** (defaults to `google/gemini-2.5-flash` with automatic fallback; switchable via `.env`)
- **Telegram Bot token** from `@BotFather`
- **Supabase PostgreSQL** connection strings (`DATABASE_URL` pooled + `DIRECT_URL` direct)
- Optional free **Jupiter API key** from [portal.jup.ag](https://portal.jup.ag)

### 1. Install & Configure
```bash
corepack enable
pnpm install
cp .env.example .env
```
Fill in your keys in `.env` (**never commit `.env` or real API keys**).

> **Important `@BotFather` Step for Group Chats:**  
> Open `@BotFather` → `/setprivacy` → select your bot → **Disable** so Wrapped can spot pasted Solana addresses in groups without slash commands.

### 2. Push Prisma Schema to Supabase
```bash
pnpm db:generate
pnpm db:push
```

### 3. Run Bot + API Server and Companion Web App
Terminal 1:
```bash
pnpm dev:bot
```
Terminal 2:
```bash
pnpm dev:web
```
- Companion Web App: `http://localhost:3000`
- Bot API / Health Check: `http://localhost:3001/health`
- Solana Action (Blink) Manifest: `http://localhost:3001/actions.json`

### 4. Run Tests & Production Build
```bash
pnpm test
pnpm build
```

---

## Telegram Commands

| Command / Gesture | What It Does |
|---|---|
| *Paste any Solana CA* | Automatic Pre-Swap Safety Check + `$100` Round-Trip Exit Test + Whale Shock + inline buttons |
| *Send Voice Note or Screenshot* | Transcribes audio / extracts token from image and verifies live CoinGecko data |
| `/check <symbol or CA>` | Full 4-role investigation (`Deep Dive`, `vs SOL`, `Watch`, `Quote 0.1 SOL`, `🖼 Share Card`, Mini App) |
| `/compare <A> <B>` | Side-by-side comparison of two Solana tokens |
| `/wrapped [wallet]` | Shareable `1200×630` PNG card: backtested 7-day Group Digest (rugs dodged + top call) or Wallet Wrapped |
| `/pay <amt> <fiat> <wallet> [memo]` | Multi-currency payment link (`EUR`, `GBP`, `NGN`, `USD`, `CAD`, `AUD`, `MYR`, `PHP`) payable in any token |
| `/wallet <solana_address>` | Wallet token balances, realized PnL, and unrealized PnL |
| `/watch <token>` / `/watchlist` / `/unwatch` | Live CoinGecko WebSocket (`G1`) liquidity-drop & price-move alerts |
| `/memory [on\|off]` / `/forget` | Chat-scoped investigation memory & instant privacy erasure |

---

## Screenshots & Demo

> **Demo Video (≤ 3 min):** _[Add your YouTube / Loom / X link here before submitting]_  
> See [docs/DEMO_SCRIPT.md](./docs/DEMO_SCRIPT.md) for the exact 2:50 walkthrough script.

| Feature | Preview |
|---|---|
| Telegram Pre-Swap Check + `$100` Round-Trip Exit Test | _Add `docs/screenshots/telegram-check.png`_ |
| Backtested `/wrapped` Weekly Group PNG Card | _Add `docs/screenshots/wrapped-card.png`_ |
| Companion Token Dossier + Live CoinGecko Megafilter Radar | _Add `docs/screenshots/web-radar-dossier.png`_ |
| Non-Custodial Swap & Multi-Currency `/pay` Checkout | _Add `docs/screenshots/web-swap-pay.png`_ |

---

## Security & Privacy Guardrails

- **Strictly Non-Custodial:** Wrapped never stores private keys or signs transactions autonomously.
- **No Fabricated Numbers:** Every price, liquidity reserve, exit test quote, and fiat conversion comes deterministically from CoinGecko Pro or Jupiter V2; onchain text & screenshots are treated as untrusted input.
- **Chat-Scoped Memory:** Snapshots are isolated strictly by `chat_id` with `/memory off` and `/forget`.
- **Zero Client Secrets:** All API keys remain strictly server-side in `apps/bot`.
