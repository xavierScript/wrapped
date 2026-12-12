![Wrapped — Check before you buy. Swap and pay safely on Solana.](docs/brand/wrapped%20header.jpeg)

# Wrapped

**Check before you buy. Swap and pay safely on Solana.**

[![Live Web App](https://img.shields.io/badge/Web_App-usewrapped.vercel.app-0F5C4D?style=flat-square)](https://usewrapped.vercel.app)
[![Telegram Bot](https://img.shields.io/badge/Telegram_Bot-@wrapped__long__tail__bot-229ED9?style=flat-square)](https://t.me/wrapped_long_tail_bot)
[![Demo Video](https://img.shields.io/badge/Demo_Video-Watch_on_YouTube-DC2626?style=flat-square)](https://www.youtube.com/watch?v=1gAMCvTFafo)
[![X / Build in Public](https://img.shields.io/badge/X-@usewrappedapp-141518?style=flat-square)](https://x.com/usewrappedapp)
[![Data](https://img.shields.io/badge/Data-CoinGecko_Pro_API-8DC63F?style=flat-square)](https://www.coingecko.com/en/api)

> **Hackathon Track:** CoinGecko × Superteam — **Long Tail: Consumer Apps**  
> **Originality:** Built from scratch during the CoinGecko × Superteam Long Tail Hackathon (December 2026).  
> **Data Attribution:** All market prices, DEX pools, megafilter discovery, trades, OHLCV candles, security signals, top holders, wallet PnL, and fiat exchange rates are powered by [CoinGecko API](https://www.coingecko.com/en/api).  
> **Demo Video:** [Watch Full Demo on YouTube](https://www.youtube.com/watch?v=1gAMCvTFafo)

---

## The Consumer Problem

Someone drops a Solana token address in your Telegram group. People start sharing charts and talking about the opportunity. You want to check it out, so you open a few dashboards to look at liquidity, holders and recent trades.

You find a pool with $38K in liquidity. Sounds reasonable, right? But that number alone doesn't tell you how much you'd get back if you tried to sell. You might also discover that one wallet holds more tokens than the entire pool can comfortably absorb.

This is the gap Wrapped is built to address.

Instead of making users piece together information from different tools, Wrapped brings token research, community tracking and payments into one experience across Telegram and the web.

**Here's what you can do with it:**

1. **Ask about a token the way you normally would.**

   In Telegram, send `@wrapped_long_tail_bot` a token address, a voice note or a screenshot of a chart. Ask a question in plain English. Wrapped fetches fresh market and onchain data from CoinGecko Pro rather than relying on figures embedded in forwarded images.

   On the web, you can explore live Solana pools, view 24-hour charts and check wallet PnL.

2. **Look beyond the liquidity number.**

   A token might show \$38K in liquidity, but what would happen if you tried to exit a \$100 position?

   Wrapped uses Jupiter V2 to compare a $100 buy quote with the corresponding sell-back quote. It shows the estimated amount you'd receive and highlights potential slippage and exit difficulties. It also compares large holder positions against pool liquidity to help identify concentration risks.

3. **Keep track of what happens after the group call.**

   Token discussions move quickly, and it's easy to forget what the group was looking at a few days later. Wrapped keeps track of tokens your group checks, provides `/watch` alerts using CoinGecko's live WebSocket data, and generates weekly `/wrapped` reports showing how tracked calls performed.

4. **Move from checking to paying.**

   When you're ready to act, you can open the web app or Telegram Mini App, simulate supported swaps before signing, and connect Phantom or Solflare to approve transactions yourself.

   You can also create a payment request, such as `/pay 25000 NGN`. The other person can pay using supported Solana tokens, while you receive USDC in your wallet.

The idea is simple: you shouldn't have to jump between several dashboards just to understand a token, keep track of a group discussion or make a payment.

**Wrapped brings those everyday crypto interactions closer to where they already happen: Telegram and the web.**

---

## Test Everything Live in 60 Seconds (`$0` Required)

Everything below is **live on Solana Mainnet** right now — no local setup or wallet balance required:

| # | Flow to Verify | Live Link / Action | What You'll See |
|---|---|---|---|
| 1 | **Live Solana Radar & Home** | [usewrapped.vercel.app](https://usewrapped.vercel.app) | Live CoinGecko `megafilter` **Active Pools** + **Fresh Launches (`<48h`)**, instant search, interactive 6-feature walkthrough |
| 2 | **Safety Report + `$100` Exit Test** | [Inspect JUP Live](https://usewrapped.vercel.app/token/JUPyiwrYJFskUPiHa7hkeR8VUtAeFoSYbKedZNsDvCN) | Calibrated risk score, live Jupiter V2 `$100` round-trip exit check, Whale vs. Pool depth, 24h OHLCV chart, Skeptic counter-view, **Watch in Telegram** deep link |
| 3 | **Shareable `1200×630` PNG Cards** | [Token PNG](https://usewrapped.vercel.app/api/card/token/JUPyiwrYJFskUPiHa7hkeR8VUtAeFoSYbKedZNsDvCN) · [Wallet PNG](https://usewrapped.vercel.app/api/card/wallet/vines1vzrYbzLMRdu58ou5XTby4qAqVRLmqo36NKPTg) | Server-rendered Warm Paper PNG cards generated live from CoinGecko + Jupiter data |
| 4 | **Multi-Currency Pay Links (`/pay`)** | [Create a Payment Link](https://usewrapped.vercel.app/pay) | Price in `EUR`, `GBP`, `NGN`, `USD`, `CAD`, `AUD`, `MYR`, or `PHP` → quote any Solana token (`SOL`/`USDC`/`JUP`/`BONK`/`WIF`) → live liquidity check → **`$0` Simulation** |
| 5 | **Wallet Holdings & PnL** | [Inspect Wallet PnL](https://usewrapped.vercel.app/wallet) | Click **"Try a Sample Solana Wallet"** (or connect your own) for live CoinGecko balances, realized/unrealized PnL, and clickable holdings |
| 6 | **Live Telegram Bot + Mini App** | [@wrapped_long_tail_bot](https://t.me/wrapped_long_tail_bot) | Try `/check JUP`, `/compare JUP BONK`, `/pay 25000 NGN <wallet> Dinner`, `/watch JUP`, `/wrapped`, or send a voice note / chart screenshot |
| 7 | **Solana Action (Blink) + API Health** | [actions.json](https://wrapped-bot-production.up.railway.app/actions.json) · [Health](https://wrapped-bot-production.up.railway.app/health) | Spec-compliant Blink (`https://wrapped-bot-production.up.railway.app/api/actions/swap?outputMint=JUPyiwrYJFskUPiHa7hkeR8VUtAeFoSYbKedZNsDvCN`, testable on [dial.to](https://dial.to)) |

### Verified Solana Mainnet Transactions

Wrapped is deployed and tested end-to-end on **Solana Mainnet** (including real local-currency `NGN → SOL → USDC` atomic recipient settlements with automatic Telegram Solscan receipts):

- **Mainnet Settlement Tx 1:** [View on Solscan (`3tohoKyc…eWQ44c`)](https://solscan.io/tx/3tohoKyc5uEUcHTxVHPatQqLHnCwkE5dN7FE5uxsat2FVcyvHYF9AP5RAhSPj8zvLPQdCwgkdiLWdjiPXAeWQ44c)
- **Mainnet Settlement Tx 2:** [View on Solscan (`4rMHvwNo…yqgZgX`)](https://solscan.io/tx/4rMHvwNo31UxWyJea1DADv3tC3crbMFiMC1yjETtX15aKZzbgLjt8LwVpkGVPidUnqpwBn227mkxBvdaVfyqgZgX)
- **Build-in-Public Updates:** [@usewrappedapp on X](https://x.com/usewrappedapp)

---

## Live Screenshots & Generated PNG Cards

| Companion Web App (Warm Paper UI + Connected Phantom Wallet) | Telegram Screenshot Check (Ignored `$1.24M` Hype Chart → Caught `EXTREME RISK` Live) |
|---|---|
| ![Wrapped Web App on Solana Mainnet](docs/screenshots/Web-Screenshot.png) | ![Wrapped Telegram Chart Screenshot Verification](docs/screenshots/TG-Screenshot.png) |

| Shareable Token Safety Card (`$100` Round-Trip Exit Test) | Shareable Wallet Wrapped Card (Live Balances & PnL) |
|---|---|
| ![Wrapped JUP Safety Check Card](docs/screenshots/token-card-jup.png) | ![Wrapped Solana Wallet Card](docs/screenshots/wallet-card.png) |

---

## Why Wrapped Stands Out for Everyday Consumers

Most people don't want to study liquidity pools, compare wallet distributions or move between five different dashboards just to make a crypto decision. They want to understand what they're looking at, know what could go wrong and have a straightforward way to act.

That's what we built Wrapped around.

### 1. A $100 Exit Check, Not Just Another Liquidity Number

Seeing `$38K` in liquidity doesn't necessarily tell you whether you can sell your tokens without taking a significant loss. And on Solana, where CoinGecko's `no_honeypot` check isn't available, users need other ways to assess whether a token is practically sellable.

Wrapped uses Jupiter Swap V2 to compare the quote for buying `$100` worth of a token with the quote for selling it back. The result gives users a dollar-denominated estimate of what they might recover, alongside potential slippage and price impact.

We also compare large holder positions against pool liquidity. If a major wallet holds more than the pool can comfortably absorb, users get a warning.

The goal isn't to declare a token safe. It's to help people ask better questions before buying.

### 2. Pay in Your Currency, Settle with Solana

Crypto payments can feel unnecessarily complicated when the price of something is familiar in naira or euros, but the payment itself happens in SOL or USDC.

With `/pay`, users can create payment requests in NGN, EUR, GBP, USD, CAD, AUD, MYR and PHP using live CoinGecko exchange rates.

The person paying can choose from supported Solana assets, including SOL, USDC, JUP, BONK and WIF. For non-USDC payments, Wrapped checks the available liquidity and uses Jupiter to quote and compose the conversion into USDC for the recipient.

Users can simulate supported transactions before signing, and payment requests can be shared directly in Telegram.

### 3. Remember What Your Group Was Talking About

Token calls often disappear into busy Telegram conversations. A week later, it's difficult to remember what people discussed, which tokens were worth watching or how those calls performed.

Wrapped keeps group checks isolated by chat, so one community's activity doesn't get mixed up with another's.

Run `/wrapped` to get a weekly recap based on the group's tracked token checks and subsequent CoinGecko price data. The report highlights calls that performed well and high-risk warnings followed by significant price declines. It also generates a shareable `1200 × 630` image card that can be posted directly in the group.

It's a way to look back at the group's decisions rather than relying on memory or the loudest voice in the conversation.

### 4. Talk to Wrapped or Send It a Chart

Not everyone knows how to interpret a chart or what information to look for in a token report.

You can send Wrapped a token address, forward a chart screenshot or record a short Telegram voice note, such as: *"Compare JUP and BONK liquidity."*

Wrapped uses speech and image interpretation to understand what you're asking, identifies the relevant token and retrieves fresh market and onchain information from CoinGecko Pro.

Importantly, numbers shown inside forwarded screenshots aren't treated as verified market data. Wrapped checks the current data before explaining what it finds.

You can ask a question naturally instead of having to know which metric or dashboard to open.

### 5. Telegram and Web Work Together

Wrapped isn't limited to a Telegram bot or a separate website. Both are connected parts of the same experience.

In Telegram DMs, users can open the native Mini App to access Wrapped's interface. In groups, bot responses can direct users to the web experience.

From the web app, users can also open a token's safety report and follow it in Telegram using a deep link. This connects research on the web with ongoing alerts in the chat.

You can start checking a token in one place and continue following it in another.

### 6. Get Alerts Before You Have to Ask Again

Checking a token once doesn't mean its liquidity or price will remain the same.

With `/watch`, users can subscribe to updates for a token in Telegram. Wrapped uses CoinGecko WebSocket G1 to monitor live Solana token prices and liquidity reserves, sending notifications when configured thresholds are crossed.

Our current alert thresholds include price movements of approximately `±10%` and liquidity drops of `15%` or more.

Instead of repeatedly opening a chart to see whether something has changed, users can have Wrapped keep an eye on it.

---

## How CoinGecko API Is Used

CoinGecko Pro (Analyst) API and CoinGecko WebSocket (`G1`) are the data backbone of Wrapped. Every price, liquidity reserve, security check, wallet PnL figure and fiat exchange rate comes directly from CoinGecko — the AI layer helps interpret voice notes, screenshots and follow-up questions, but it never invents market numbers or trusts figures printed inside forwarded images.

Here's how CoinGecko data drives each part of the product:

- **Token checks, liquidity and holder concentration:** When someone shares a Solana token address, voice note or chart screenshot, Wrapped queries CoinGecko's onchain token, security info, pools, recent trades and top-holder endpoints in parallel to build a plain-English risk assessment and compare large holder positions against pool depth.
- **Live Solana discovery and 24-hour charts:** The web app's Solana Radar uses CoinGecko Analyst's `megafilter` endpoint (`checks=on_coingecko,good_gt_score`) alongside ASCII spoof filtering to surface active liquid pools and fresh launches under 48 hours, while hourly OHLCV candles power interactive price charts on every safety report.
- **Wallet performance and weekly `/wrapped` recaps:** CoinGecko's wallet balances, PnL and trades endpoints power `/wallet` and `/wrapped <wallet>`, and live token prices let `/wrapped` backtest a group's past token checks over 7 days.
- **Local-currency `/pay` pricing and exit checks:** Live CoinGecko fiat rates convert NGN, EUR, GBP, USD, CAD, AUD, MYR and PHP payment requests into USDC, verify paying-token pool liquidity before swaps, and price SOL accurately for the `$100` round-trip exit check.
- **Real-time liquidity and price alerts:** `/watch` subscribes chats to CoinGecko WebSocket `G1` (`OnchainSimpleTokenPrice`) so Wrapped can notify groups automatically when liquidity drops `15%` or more or price swings `±10%`.

### Endpoint Reference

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

Visible **CoinGecko attribution** appears on every Telegram card, `1200 × 630` PNG card, Solana Action description, and web page following the [CoinGecko Attribution Guide](https://brand.coingecko.com/resources/attribution-guide).

---

## How Solana Is Used

Solana is the foundation of Wrapped's token research, swap and payment flows. We use it to retrieve onchain information, prepare transactions, simulate them before signing and settle payments directly between wallets.

Here's how it fits into the application.

### 1. Token and Wallet Intelligence on Solana Mainnet

Wrapped resolves Solana base58 token addresses and uses live mainnet data to analyse SPL token authorities, DEX liquidity pools, holder distribution, holder PnL and wallet PnL.

This information helps users understand more than a token's current price. They can also look at who holds it, how much liquidity is available and what is happening around its trading activity.

We also use live Solana pool discovery to surface recently launched tokens and active markets.

### 2. Jupiter Swap V2: Checking Exits and Preparing Swaps

Jupiter Swap API V2 powers two important parts of Wrapped.

- **The `$100` round-trip exit check:** Wrapped obtains a SOL-to-token quote and then a token-to-SOL quote to estimate how much a user could recover after buying `$100` worth of a token. This helps expose potential exit difficulties, slippage and price impact before the user commits funds.  
  Implementation: [exitTest.ts](packages/core/src/analysts/exitTest.ts)
- **Swap and payment transactions:** When a user wants to proceed, Wrapped requests fresh Jupiter swap transactions for supported swap and payment flows. These transactions are prepared for the user's wallet to review and sign.  
  Implementation: [jupiter/client.ts](packages/core/src/jupiter/client.ts)

### 3. Simulate Transactions Before Signing

Users shouldn't have to submit a transaction just to find out whether the route is likely to work.

Wrapped uses Solana mainnet RPC's `simulateTransaction` method to simulate supported swap and payment transactions before signing.

This is available through:
- `POST /api/swap/simulate`
- `POST /api/pay/:id/quote` (with `simulate: true` in the request body)

The simulation lets users inspect the transaction path without spending SOL on an actual transaction. It is particularly useful when testing the application because judges can explore supported flows without needing to fund a wallet just to run a simulation.

Simulation does not guarantee that a later transaction will succeed, but it provides a useful check before signing.

### 4. Users Keep Control of Their Wallets

Wrapped is non-custodial. We use `@solana/kit`, `@solana/kit-plugin-wallet` and `@solana/react` to support wallet connections and transaction signing.

Desktop users can connect through Wallet Standard-compatible wallets, including Phantom, Solflare, Backpack, Jupiter and OKX.

For mobile users and people accessing Wrapped inside Telegram's WebView, we provide direct hand-offs to Phantom and Solflare through wallet deep links.

In every case, the user approves the transaction through their wallet. Wrapped never handles or stores private keys.

### 5. Multi-Currency Payments with Solana Pay and Jupiter

The `/pay` feature brings local-currency payment requests together with Solana settlement.

A user can create a request in a familiar currency, such as NGN, EUR or USD. Wrapped converts the requested amount into its USDC equivalent using live exchange rates.

The payer can then settle using supported Solana assets.

For non-USDC payments, Wrapped checks available token liquidity and uses Jupiter Swap V2 with the `taker` and `receiver` parameters to compose a transaction that converts the payer's asset into USDC and sends the resulting USDC to the recipient's wallet.

The payer signs the transaction, and the settlement can be inspected on Solscan. Transaction confirmations are also sent back into Telegram.

For direct USDC payments, Wrapped supports standard Solana Pay payment URIs.

### 6. Solana Actions (Blinks)

We also expose swap functionality through Solana Actions, making supported Wrapped swap flows accessible to compatible clients.

Our implementation includes:
- `GET /actions.json` for the Actions manifest.
- `GET /api/actions/swap` for the swap action.
- `POST /api/actions/swap` for transaction preparation.

The endpoints return signable mainnet swap transactions and include the relevant `X-Action-Version` and `X-Blockchain-Ids` headers.  
Implementation: [actions.ts](apps/bot/src/api/actions.ts)

**In short:** Solana powers the actual activity behind Wrapped. It provides the onchain data users research, the swap routes they evaluate, the wallets they sign with and the transactions through which payments settle.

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
Wrapped includes **37 automated unit tests** (`34` in `@wrapped/core` + `3` in `@wrapped/bot`) covering CoinGecko & Jupiter clients, authority/honeypot parsing, blue-chip risk calibration, `$100` exit tests, whale shock, radar spoof filtering, backtested `/wrapped` digests, multi-currency `/pay` with Jupiter `receiver` settlement, PgBouncer pooling, and Telegram HTML escaping:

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

---

## What's Next (Post-Hackathon Roadmap)

Wrapped is built to keep growing beyond the hackathon as an everyday Solana consumer companion:

- **Pay with Any Arbitrary SPL Token & Merchant Receipts:** Extend `/pay` beyond preset tokens to any liquid Solana mint, plus recurring invoice links and downloadable payment receipts.
- **Automated Scheduled `/wrapped` Digests:** Weekly opt-in community recaps delivered automatically to Telegram groups with customizable liquidity and risk alert thresholds.
- **Multi-Chain Portfolio & Tax-Ready Exports:** Leverage CoinGecko's 360+ network coverage for cross-chain wallet history and timestamped cost-basis exports.
- **Native Mobile & Solana Seeker Support:** Direct Mobile Wallet Adapter / Seeker integration for instant one-tap native signing.
