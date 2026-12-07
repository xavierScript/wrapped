# Wrapped — 2:50 Consumer Track Winning Demo Script

**Goal:** Show judges in under 3 minutes why Wrapped stands out from 150+ submissions: plain-English clarity any crypto beginner understands immediately, deep CoinGecko Analyst data (`megafilter`, Wallet PnL, Top Holders, WebSocket `G1`, fiat rates), real Solana utility (`$100` Round-Trip Exit Test, Mini App, Jupiter V2 swaps, multi-currency `/pay`), and shareable `/wrapped` PNG cards.

**Prep Before Recording:**
1. Make sure both Railway (`apps/bot`) and Vercel (`apps/web`) are live with the latest `main` push and Supabase `db:push` complete.
2. Have a Telegram group chat open with `@your_wrapped_bot` added (and a couple of prior token checks in history so `/wrapped` shows real backtested stats!).
3. Have your live Vercel URL open in Chrome with Phantom or Solflare ready.

---

## Beat-by-Beat Script (2:50 Total)

### 0:00 – 0:25 | Hook Inside a Real Telegram Group
- **Screen:** Telegram group chat.
- **Say:** *"When a friend drops a Solana token in a group chat, beginners have no idea what '$42k liquidity' even means — or whether they can actually sell if they buy. Meet **Wrapped**: ask, check, and act on Solana without leaving your chat."*
- **Action:** Paste a Solana token address (e.g., `JUPyiwrYJFskUPiHa7hkeR8VUtAeFoSYbKedZNsDvCN`, or a freshly launched token from your homepage Radar!).

### 0:25 – 1:00 | The `$100` Round-Trip Exit Test + Whale Shock + Share Card
- **Screen:** Wrapped replies automatically (zero slash commands!) with the **Pre-Swap Check** card.
- **Highlight:**
  - Plain-English Risk Score (`0–100`), CoinGecko Liquidity, Pool Age, Authorities, and Skeptic Check.
  - **The standout line:** **`🔁 $100 Round-Trip: ~$98.60 back (1.4% cost)`** and **`🐋 Whale vs. Pool: #1 holder = 0.08× pool liquidity`**. Explain: *"CoinGecko doesn't have Solana honeypot scanning, so Wrapped runs a live buy-then-sell Jupiter V2 quote to catch hidden sell taxes and exit traps in real dollars."*
  - Tap **🖼 Share Card** → watch Wrapped drop a crisp Warm Paper `1200×630` PNG Safety Card right into the chat!

### 1:00 – 1:30 | Voice Note + Backtested `/wrapped` Group Digest
- **Screen:** Telegram chat.
- **Action 1 (Voice Note):** Send a 5-second voice note: *"Hey Wrapped, compare JUP and BONK — which one has deeper liquidity?"* → show live verified CoinGecko answer with clean formatting.
- **Action 2 (`/wrapped`):** Type `/wrapped` → Wrapped backtests your group's checks against live CoinGecko prices and posts a visual **"Your Group’s Week — Wrapped"** PNG card showing tokens checked, high-risk flags, rugs dodged, and top group call!

### 1:30 – 2:15 | Native Mini App Swap Checkout + Multi-Currency `/pay`
- **Screen:** Tap **💱 Quote 0.1 SOL** → open the checkout page (`/swap/[intentId]`).
- **Highlight:**
  - Pre-Swap CoinGecko Safety Gate + `$100` Round-Trip card on the left; live 30s Jupiter V2 ticket on the right.
  - Click **Test Swap (No Funds Needed)** → verify live route & dry-run RPC simulation (*$0 spent — judges can test with an empty wallet!*). *(If you have 0.01 SOL funded, click **Sign & Swap with Wallet** and show the live Solscan link posted back into Telegram!)*
- **Quick `/pay` showcase:** Run `/pay 25 EUR <wallet> Dinner split` (or open `/pay` on web) → show live CoinGecko `EUR → USDC` rate, switch payer token to `SOL` or `JUP` with live liquidity verification, and run **Test Payment ($0)**.

### 2:15 – 2:50 | Live CoinGecko Megafilter Radar & Wallet PnL Closing
- **Screen:** Switch to your Vercel Home page (`/`).
- **Show:**
  - The calm Warm Paper UI + live **"Live on Solana right now"** Radar powered by CoinGecko Analyst `megafilter` — flip from **Active Pools** to **Fresh Launches (<48h)** and click a live new launch into `/token/[address]` (interactive 24h OHLCV chart + safety checklist).
  - Briefly flash `/wallet` (**Try a Sample Solana Wallet** + clickable holdings + Wallet Wrapped PNG card).
- **Close:** *"Wrapped turns CoinGecko's deepest Solana data and Jupiter's routing into an everyday companion anyone can understand in five seconds. Live today on Telegram and the web."*
