# Wrapped — 2:50 Consumer Track Demo Script

**Goal:** Tell one continuous, plain-English story in under 3 minutes: **A friend drops a token in Telegram → Check & understand exitability → Remember & watch → Act safely (swap or `/pay`) on the web.** Every screen is live on **Solana Mainnet**.

**Prep Before Recording:**
1. Confirm both Railway (`@wrapped_long_tail_bot`) and Vercel (`https://usewrapped.vercel.app`) are live on the latest `main` commit.
2. Have a Telegram group chat open with `@wrapped_long_tail_bot` added (with 2–3 prior checks in chat history so `/wrapped` shows real backtested stats!).
3. Have `https://usewrapped.vercel.app` open in Chrome with Phantom or Solflare connected.

---

## Beat-by-Beat Script (2:50 Total)

### 0:00 – 0:25 | Hook: The Group-Chat Problem
- **Screen:** Telegram group chat.
- **Say:** *"A friend drops a Solana token address in your Telegram group. You open four tabs to check liquidity and holders, and seeing '$38K liquidity' still doesn't tell you if you can actually sell. We built **Wrapped** — one companion across Telegram and the web so you can check, swap, and pay safely on Solana Mainnet."*
- **Action:** Paste `JUPyiwrYJFskUPiHa7hkeR8VUtAeFoSYbKedZNsDvCN` (zero slash commands!) right in the group.

### 0:25 – 1:00 | Live `$100` Exit Test + Whale Check + Share Card
- **Screen:** Wrapped replies automatically with the **Safety Check** card.
- **Highlight:**
  - Plain-English risk score (`LOW · 15/100`), CoinGecko liquidity, pool age, revoked authorities, and Skeptic Check.
  - **The standout line:** **`🔁 $100 Round-Trip: ~$99.92 back (0.08% cost)`**. Explain: *"Because CoinGecko doesn't support Solana honeypot flags, Wrapped tests buying $100 and selling it right back on Jupiter V2 so any beginner immediately sees if they can exit."*
  - Tap **🖼 Share Card** → Wrapped drops a crisp Warm Paper `1200×630` PNG card right into the chat.

### 1:00 – 1:30 | Voice Notes, Group Memory & Backtested `/wrapped`
- **Screen:** Telegram chat.
- **Action 1 (Voice Note):** Send a 5-second voice note: *"Hey Wrapped, compare JUP and BONK — which one has deeper liquidity?"* → show live verified CoinGecko answer (zero raw markdown asterisks).
- **Action 2 (`/wrapped` + `/watch`):** Run `/wrapped` → show the backtested weekly PNG card (tokens checked, rugs dodged, top call) and mention `/watch` streams live CoinGecko WebSocket liquidity-drop alerts.

### 1:30 – 2:15 | Act Safely on the Web: `$0` Swap Simulation & Multi-Currency `/pay`
- **Screen:** Tap **💱 Quote 0.1 SOL** (opens `/swap/[intentId]`, or Mini App in DM).
- **Highlight:**
  - Safety Report + `$100` Exit Test on the left; live 30s Jupiter V2 quote on the right.
  - Click **Simulate Swap ($0 Needed)** → verify live route & Solana RPC simulation (*$0 spent, strictly non-custodial*).
- **Smooth bridge to `/pay`:** *"Once you've checked a token, you can also split expenses from the same chat."* Run `/pay 25000 NGN <wallet> Dinner split` (or open `/pay` on web) → open the link, show live CoinGecko `NGN → USDC` rate, pick `SOL` or `JUP` with live pool liquidity verification, and click **Simulate Payment ($0 Needed)**.

### 2:15 – 2:50 | Live CoinGecko Megafilter Radar, Wallet PnL & Close
- **Screen:** Switch to `https://usewrapped.vercel.app`.
- **Show:**
  - The Warm Paper homepage + **Live on Solana right now** Radar powered by CoinGecko Analyst `megafilter` — flip from **Active Pools** to **Fresh Launches (<48h)** and click a token into `/token/[address]` (24h OHLCV chart + **Watch in Telegram** deep link).
  - Briefly flash `/wallet` (**Try a Sample Solana Wallet** + clickable holdings + Wallet Wrapped PNG card).
- **Close:** *"Wrapped connects CoinGecko's deepest Solana data and Jupiter V2 routing into one everyday companion across Telegram and the web. Live today on Solana Mainnet."*
