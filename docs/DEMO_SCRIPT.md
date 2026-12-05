# Wrapped — 3-Minute Consumer Track Demo Script

**Goal:** Show judges in under 3 minutes why an everyday crypto user (or a beginner in a Telegram group) would actually use Wrapped next week — starting inside a real group conversation, *not* a blank analytics dashboard.

**Preparation Before Recording:**
1. Have `pnpm dev:bot` and `pnpm dev:web` running (or deployed live URLs).
2. Have a Telegram group chat open with `@your_wrapped_bot` added (Group Privacy Mode disabled via `@BotFather`).
3. Have a Solana wallet (Phantom/Solflare) ready in your browser (with either `0 SOL` for Tier 1 Simulation OR `~0.01 SOL` for a real micro-swap!).
4. Pre-run one check on `JUP` a few minutes earlier so the **Community Memory diff** triggers cleanly during the demo.

---

## Beat-by-Beat Script (2:50 Total)

### 0:00 – 0:25 | The Consumer Problem (In a Real Telegram Group)
- **Screen:** Telegram group chat.
- **Say:** *"Every day, someone drops a Solana token address in a Telegram group and asks: 'Is this safe to buy?' Normally, people leave the chat, open five tabs, and still can't tell if liquidity is thin or top holders can dump on them. Meet **Wrapped** — crypto intelligence right where conversations happen."*
- **Action:** Paste a Solana contract address (e.g., `JUPyiwrYJFskUPiHa7hkeR8VUtAeFoSYbKedZNsDvCN` or a freshly trending Solana token).

### 0:25 – 0:55 | 4-Role Pre-Swap Check + Community Memory
- **Screen:** Wrapped automatically detects the address (zero slash commands!) and replies with the **Pre-Swap Check** card.
- **Point out:**
  - Plain-English **Risk Verdict** (`LOW` / `HIGH`) + **CoinGecko Market, Liquidity, Pool Age, Mint/Freeze Authority, and Top-10 Holder %**.
  - The **Skeptic Check** challenging hype in beginner-friendly language.
  - The **🧠 Since last check** Community Memory diff showing what changed since the group last checked this token (scoped strictly to this chat, with `/forget` privacy).
  - Visible **Data by CoinGecko** attribution at the bottom.

### 0:55 – 1:25 | Multimodal Consumer Magic (Voice Note + Screenshot)
- **Screen:** Telegram chat.
- **Action 1 (Voice Note):** Record a 5-second voice note: *"Hey Wrapped, compare JUP and BONK — which one has deeper liquidity right now?"*
- **Show:** Wrapped transcribes it via OpenRouter (Gemini), runs verified CoinGecko comparison tools, and answers cleanly without inventing a single number.
- **Action 2 (Quick mention or Screenshot):** Show dropping a token screenshot or running `/watch JUP` so Wrapped starts streaming live price & liquidity reserves over **CoinGecko WebSocket (`G1`)**.

### 1:25 – 2:25 | Conversation-to-Action: Non-Custodial Solana Swap
- **Screen:** Tap **💱 Quote 0.1 SOL** (or ask *"Quote 0.01 SOL to USDC"*), then open the generated companion link `/swap/[intentId]` in the browser.
- **Point out:**
  - **Pre-Swap CoinGecko Safety Gate** right above the swap button so beginners never swap blind.
  - **Live Jupiter Swap V2 Quote** with 30-second auto-refresh countdown, price impact, and router details.
  - Click **Simulate Swap (Dry-Run · $0)** → show verified Jupiter V2 route + Solana RPC `simulateTransaction` output (*works even with an empty wallet*).
  - Connect Phantom/Solflare via Wallet Standard (`@solana/kit`) and (if funded with micro-SOL) click **Sign & Execute (Mainnet)** → sign in wallet → show the live **Solscan** link posted right back into Telegram!

### 2:25 – 2:50 | Companion Deep-Dive & Wallet PnL + Closing
- **Screen:** Briefly click through `/token/<address>` (showing the CoinGecko 24h OHLCV sparkline and Top Holders Unrealized PnL table) and `/wallet` (showing connected Solana wallet balances + realized/unrealized PnL from CoinGecko Analyst Wallet endpoints).
- **Say:** *"Wrapped brings CoinGecko's deep Solana onchain data and Jupiter's swap routing directly into everyday Telegram conversations — simple enough for a beginner, verifiable enough for power users. Built for the CoinGecko × Superteam Consumer Track."*
