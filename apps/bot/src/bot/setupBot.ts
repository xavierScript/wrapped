import { Bot, InlineKeyboard, InputFile } from "grammy";
import {
  COINGECKO_ATTRIBUTION,
  SUPPORTED_FIAT_CURRENCIES,
  WELL_KNOWN_SOLANA_MINTS,
  analyzeSolanaWallet,
  answerCryptoQuestion,
  buildGroupWrappedDigest,
  buildWalletWrappedDigest,
  compareSolanaTokens,
  convertFiatToUsdc,
  detectMessageContext,
  extractTokenFromScreenshot,
  forgetChatMemory,
  formatElapsedTime,
  formatFiatAmount,
  getRecentChatSnapshots,
  investigateSolanaToken,
  isLikelySolanaAddress,
  isMemoryEnabled,
  isSupportedFiatCurrency,
  prisma,
  recordAndDiffTokenInvestigation,
  resolveSolanaTokenAddress,
  setMemoryEnabled,
  transcribeVoiceNote,
  type AppEnv,
  type CoinGeckoClient,
  type JupiterSwapClient,
  type LLMProvider,
} from "@wrapped/core";
import {
  attributionFooter,
  buildTokenKeyboard,
  escapeHtml,
  formatComparisonCard,
  formatGroupWrappedCard,
  formatInvestigationCard,
  formatWalletCard,
  formatWalletWrappedCard,
  markdownToTelegramHtml,
} from "../formatters/telegram.js";

export interface BotDeps {
  env: AppEnv;
  coingecko: CoinGeckoClient;
  llm: LLMProvider;
  jupiter: JupiterSwapClient;
  onWatchlistChanged?: () => Promise<void>;
}

const MAX_MEDIA_BYTES = 5 * 1024 * 1024; // 5 MB safety cap
const passiveCooldownMap = new Map<string, number>();
const PASSIVE_COOLDOWN_MS = 20_000;

function checkAndSetCooldown(key: string): boolean {
  const now = Date.now();
  const prev = passiveCooldownMap.get(key);
  if (prev && now - prev < PASSIVE_COOLDOWN_MS) {
    return false;
  }
  passiveCooldownMap.set(key, now);
  return true;
}

async function downloadTelegramFileBuffer(
  bot: Bot,
  botToken: string,
  fileId: string,
): Promise<{ buffer: Buffer; filePath: string }> {
  const file = await bot.api.getFile(fileId);
  if (!file.file_path) {
    throw new Error("Telegram did not return a downloadable file path.");
  }
  if (file.file_size && file.file_size > MAX_MEDIA_BYTES) {
    throw new Error("File is too large (max 5 MB).");
  }
  const url = `https://api.telegram.org/file/bot${botToken}/${file.file_path}`;
  const res = await fetch(url);
  if (!res.ok) {
    throw new Error(`Failed to download Telegram media (${res.status}).`);
  }
  const arrayBuf = await res.arrayBuffer();
  if (arrayBuf.byteLength > MAX_MEDIA_BYTES) {
    throw new Error("Downloaded media exceeds 5 MB limit.");
  }
  return { buffer: Buffer.from(arrayBuf), filePath: file.file_path };
}

async function fetchCardPng(url: string): Promise<Buffer | null> {
  try {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 12_000);
    const res = await fetch(url, { signal: controller.signal });
    clearTimeout(timer);
    if (!res.ok) return null;
    const contentType = res.headers.get("content-type") ?? "";
    if (!contentType.includes("image/")) return null;
    return Buffer.from(await res.arrayBuffer());
  } catch {
    return null;
  }
}

export function createWrappedBot(deps: BotDeps): Bot {
  const { env, coingecko, llm, jupiter, onWatchlistChanged } = deps;
  const bot = new Bot(env.TELEGRAM_BOT_TOKEN);

  async function notifyWatchlistChange() {
    if (onWatchlistChanged) {
      await onWatchlistChanged().catch(() => undefined);
    }
  }

  async function addWatchItem(chatId: string, query: string) {
    const resolved = await resolveSolanaTokenAddress(query, coingecko);
    if (!resolved) {
      throw new Error(`Could not resolve Solana token "${query}".`);
    }
    const token = await coingecko.getSolanaToken(resolved.address);
    const attr = token.data.attributes;
    const symbol = (attr.symbol ?? resolved.symbol ?? "TOKEN").toUpperCase();
    const priceUsd = attr.price_usd ? Number(attr.price_usd) : null;
    const liqUsd = attr.total_reserve_in_usd ? Number(attr.total_reserve_in_usd) : null;

    await prisma.watchlistItem.upsert({
      where: { chatId_tokenAddress: { chatId, tokenAddress: resolved.address } },
      update: {
        active: true,
        symbol,
        baselinePriceUsd: priceUsd,
        baselineLiquidityUsd: liqUsd,
      },
      create: {
        chatId,
        tokenAddress: resolved.address,
        symbol,
        baselinePriceUsd: priceUsd,
        baselineLiquidityUsd: liqUsd,
      },
    });

    await notifyWatchlistChange();
    return { address: resolved.address, symbol };
  }

  bot.command("start", async (ctx) => {
    const payload = ctx.match?.trim();

    // Web-to-Telegram deep-link: https://t.me/<bot>?start=watch_<mint>
    if (payload?.startsWith("watch_")) {
      const mint = payload.slice("watch_".length).trim();
      if (isLikelySolanaAddress(mint)) {
        try {
          const item = await addWatchItem(String(ctx.chat.id), mint);
          const reportUrl = `${env.WEB_APP_URL.replace(/\/$/, "")}/token/${encodeURIComponent(item.address)}`;
          const kb = new InlineKeyboard();
          if (ctx.chat.type === "private" && reportUrl.startsWith("https://")) {
            kb.webApp("📱 Open Safety Report", reportUrl);
          } else {
            kb.url("🔎 Open Safety Report", reportUrl);
          }
          await ctx.reply(
            [
              `🔔 <b>Now watching $${escapeHtml(item.symbol)} live!</b>`,
              "",
              "Wrapped is streaming this token via CoinGecko WebSocket and will alert you right here if pool liquidity drops ≥15% or price swings ±10%.",
              "",
              `Manage anytime with <code>/watchlist</code> or <code>/unwatch ${escapeHtml(item.symbol)}</code>.`,
              "",
              attributionFooter(),
            ].join("\n"),
            {
              parse_mode: "HTML",
              reply_markup: kb,
              link_preview_options: { is_disabled: true },
            },
          );
          return;
        } catch (err) {
          const msg = err instanceof Error ? err.message : "Could not start live watch";
          await ctx.reply(`⚠️ Couldn't watch that token: ${escapeHtml(msg)}`, {
            parse_mode: "HTML",
          });
          return;
        }
      }
    }

    const webUrl = env.WEB_APP_URL.replace(/\/$/, "");
    const startKb = new InlineKeyboard();
    if (ctx.chat.type === "private" && webUrl.startsWith("https://")) {
      startKb.webApp("📱 Open Wrapped Web App", webUrl);
    } else if (webUrl.startsWith("https://") || webUrl.startsWith("http://")) {
      startKb.url("🌐 Open Wrapped Web App", webUrl);
    }

    await ctx.reply(
      [
        "👋 <b>Welcome to Wrapped</b>",
        "",
        "Check before you buy. Swap and pay safely on Solana — inside Telegram and on the web.",
        "",
        "<b>1. Check before you buy</b>",
        "• Paste any <b>Solana address</b>, send a <b>voice note</b>, or forward a <b>chart screenshot</b>",
        "• Get live CoinGecko risk checks, a live <b>$100 exit test</b>, and live liquidity alerts (<code>/check</code>, <code>/compare</code>, <code>/watch</code>)",
        "",
        "<b>2. Pay &amp; swap safely</b>",
        "• <code>/pay 25 EUR &lt;wallet&gt; Dinner</code> — Price in local currency, settle in USDC from any token",
        "• Open any token's web report to simulate a swap for $0 or sign directly in Phantom/Solflare",
        "",
        "<b>3. Track &amp; wrap your history</b>",
        "• <code>/wallet &lt;addr&gt;</code> — Live balances &amp; realized/unrealized PnL",
        "• <code>/wrapped</code> — Backtested weekly PNG card for your group or wallet (<code>/memory</code>, <code>/forget</code>)",
        "",
        attributionFooter(),
      ].join("\n"),
      {
        parse_mode: "HTML",
        reply_markup: startKb,
        link_preview_options: { is_disabled: true },
      },
    );
  });

  bot.command("help", async (ctx) => {
    await ctx.reply(
      [
        "📖 <b>Wrapped Commands</b>",
        "",
        "<code>/check &lt;symbol or CA&gt;</code> — Pre-swap safety, liquidity &amp; holder check",
        "<code>/compare &lt;A&gt; &lt;B&gt;</code> — Compare two Solana tokens",
        "<code>/wallet &lt;address&gt;</code> — Check Solana wallet holdings &amp; PnL",
        "<code>/wrapped [wallet]</code> — Visual weekly Group or Wallet Wrapped card",
        "<code>/pay &lt;amt&gt; &lt;EUR|GBP|NGN|USD&gt; &lt;wallet&gt; [memo]</code> — Request payment payable in any Solana token",
        "<code>/watch &lt;symbol or CA&gt;</code> — Monitor live liquidity drops &amp; price swings",
        "<code>/watchlist</code> — View active watched tokens in this chat",
        "<code>/unwatch &lt;symbol or CA&gt;</code> — Stop alerts for a token",
        "<code>/memory [on|off]</code> — View recent chat checks or toggle memory",
        "<code>/forget [symbol or CA]</code> — Erase chat memory (all or one token)",
        "<code>/ping</code> — Check CoinGecko Pro API &amp; active AI model",
        "",
        "🎙 <b>Voice &amp; Screenshots:</b> Send a voice note or chart screenshot in DM or reply to Wrapped in a group.",
        "",
        attributionFooter(),
      ].join("\n"),
      { parse_mode: "HTML", link_preview_options: { is_disabled: true } },
    );
  });

  bot.command("ping", async (ctx) => {
    try {
      const status = await coingecko.ping();
      await ctx.reply(
        [
          "✅ <b>Wrapped is online</b>",
          `• CoinGecko (${env.COINGECKO_API_TIER}): ${escapeHtml(status.gecko_says)}`,
          `• Active Model: <code>${escapeHtml(llm.defaultModel)}</code>`,
          "",
          attributionFooter(),
        ].join("\n"),
        { parse_mode: "HTML", link_preview_options: { is_disabled: true } },
      );
    } catch (err) {
      const msg = err instanceof Error ? err.message : "Unknown error";
      await ctx.reply(`⚠️ Wrapped is online, but CoinGecko check failed: ${msg}`);
    }
  });

  bot.command("check", async (ctx) => {
    const query = ctx.match?.trim();
    if (!query) {
      await ctx.reply(
        "Usage: <code>/check &lt;Solana address or symbol&gt;</code> (e.g. <code>/check JUP</code>)",
        { parse_mode: "HTML" },
      );
      return;
    }

    const waitMsg = await ctx.reply("🔎 Investigating token via CoinGecko onchain data…");
    try {
      const resolved = await resolveSolanaTokenAddress(query, coingecko);
      if (!resolved) {
        await ctx.api.editMessageText(
          ctx.chat.id,
          waitMsg.message_id,
          `❌ Could not find a Solana token matching <b>${escapeHtml(query)}</b>. Try pasting the exact Solana mint address.`,
          { parse_mode: "HTML" },
        );
        return;
      }

      const report = await investigateSolanaToken(resolved.address, { coingecko, llm, jupiter });
      const memoryDiff = await recordAndDiffTokenInvestigation(String(ctx.chat.id), report).catch(
        () => null,
      );

      await ctx.api.editMessageText(
        ctx.chat.id,
        waitMsg.message_id,
        formatInvestigationCard(report, memoryDiff),
        {
          parse_mode: "HTML",
          reply_markup: buildTokenKeyboard(
            resolved.address,
            env.WEB_APP_URL,
            ctx.chat.type === "private",
          ),
          link_preview_options: { is_disabled: true },
        },
      );
    } catch (err) {
      const msg = err instanceof Error ? err.message : "Investigation failed";
      await ctx.api.editMessageText(
        ctx.chat.id,
        waitMsg.message_id,
        `⚠️ Couldn't investigate that token right now: ${escapeHtml(msg)}`,
        { parse_mode: "HTML" },
      );
    }
  });

  bot.command("compare", async (ctx) => {
    const parts = ctx.match?.trim().split(/\s+/).filter(Boolean) ?? [];
    if (parts.length < 2) {
      await ctx.reply("Usage: <code>/compare JUP BONK</code> (or paste two Solana addresses)", {
        parse_mode: "HTML",
      });
      return;
    }

    const waitMsg = await ctx.reply("⚖️ Comparing both Solana tokens via CoinGecko…");
    try {
      const [resA, resB] = await Promise.all([
        resolveSolanaTokenAddress(parts[0]!, coingecko),
        resolveSolanaTokenAddress(parts[1]!, coingecko),
      ]);

      if (!resA || !resB) {
        await ctx.api.editMessageText(
          ctx.chat.id,
          waitMsg.message_id,
          "❌ Could not resolve one or both tokens on Solana. Try using their exact mint addresses.",
        );
        return;
      }

      const comparison = await compareSolanaTokens(resA.address, resB.address, { coingecko, llm });
      await ctx.api.editMessageText(
        ctx.chat.id,
        waitMsg.message_id,
        formatComparisonCard(comparison),
        { parse_mode: "HTML", link_preview_options: { is_disabled: true } },
      );
    } catch (err) {
      const msg = err instanceof Error ? err.message : "Comparison failed";
      await ctx.api.editMessageText(
        ctx.chat.id,
        waitMsg.message_id,
        `⚠️ Comparison failed: ${escapeHtml(msg)}`,
        { parse_mode: "HTML" },
      );
    }
  });

  bot.command("wallet", async (ctx) => {
    const address = ctx.match?.trim();
    if (!address || !isLikelySolanaAddress(address)) {
      await ctx.reply("Usage: <code>/wallet &lt;Solana wallet address&gt;</code>", {
        parse_mode: "HTML",
      });
      return;
    }

    const waitMsg = await ctx.reply("👛 Fetching wallet holdings & PnL from CoinGecko…");
    try {
      const report = await analyzeSolanaWallet(address, coingecko);
      await ctx.api.editMessageText(
        ctx.chat.id,
        waitMsg.message_id,
        formatWalletCard(report),
        { parse_mode: "HTML", link_preview_options: { is_disabled: true } },
      );
    } catch (err) {
      const msg = err instanceof Error ? err.message : "Wallet lookup failed";
      await ctx.api.editMessageText(
        ctx.chat.id,
        waitMsg.message_id,
        `⚠️ Wallet lookup failed: ${escapeHtml(msg)}`,
        { parse_mode: "HTML" },
      );
    }
  });

  // --- /wrapped Command (Backtested Group Digest or Wallet Wrapped PNG Card) ---
  bot.command("wrapped", async (ctx) => {
    const arg = ctx.match?.trim();
    const baseUrl = env.WEB_APP_URL.replace(/\/$/, "");

    if (arg && isLikelySolanaAddress(arg)) {
      const waitMsg = await ctx.reply("🎁 Generating your Solana Wallet Wrapped card…");
      try {
        const [digest, png] = await Promise.all([
          buildWalletWrappedDigest(arg, coingecko),
          fetchCardPng(`${baseUrl}/api/card/wallet/${encodeURIComponent(arg)}`),
        ]);
        const caption = formatWalletWrappedCard(digest);

        if (png) {
          await ctx.api.deleteMessage(ctx.chat.id, waitMsg.message_id).catch(() => undefined);
          await ctx.replyWithPhoto(new InputFile(png, `wrapped-wallet-${arg.slice(0, 6)}.png`), {
            caption,
            parse_mode: "HTML",
          });
        } else {
          await ctx.api.editMessageText(ctx.chat.id, waitMsg.message_id, caption, {
            parse_mode: "HTML",
            link_preview_options: { is_disabled: true },
          });
        }
      } catch (err) {
        await ctx.api.editMessageText(
          ctx.chat.id,
          waitMsg.message_id,
          `⚠️ Could not generate Wallet Wrapped: ${escapeHtml(err instanceof Error ? err.message : "Unknown error")}`,
          { parse_mode: "HTML" },
        );
      }
      return;
    }

    const chatId = String(ctx.chat.id);
    const waitMsg = await ctx.reply("🎁 Backtesting your chat’s weekly Solana checks…");
    try {
      const [digest, png] = await Promise.all([
        buildGroupWrappedDigest(chatId, coingecko, 7),
        fetchCardPng(`${baseUrl}/api/card/group/${encodeURIComponent(chatId)}`),
      ]);
      const caption = formatGroupWrappedCard(digest);

      if (png) {
        await ctx.api.deleteMessage(ctx.chat.id, waitMsg.message_id).catch(() => undefined);
        await ctx.replyWithPhoto(new InputFile(png, "wrapped-group-week.png"), {
          caption,
          parse_mode: "HTML",
        });
      } else {
        await ctx.api.editMessageText(ctx.chat.id, waitMsg.message_id, caption, {
          parse_mode: "HTML",
          link_preview_options: { is_disabled: true },
        });
      }
    } catch (err) {
      await ctx.api.editMessageText(
        ctx.chat.id,
        waitMsg.message_id,
        `⚠️ Could not generate Group Wrapped: ${escapeHtml(err instanceof Error ? err.message : "Unknown error")}`,
        { parse_mode: "HTML" },
      );
    }
  });

  // --- /pay Command (Multi-Currency Payment Request Payable in Any Token) ---
  bot.command("pay", async (ctx) => {
    const raw = ctx.match?.trim() ?? "";
    const parts = raw.split(/\s+/).filter(Boolean);
    if (parts.length < 3) {
      await ctx.reply(
        [
          "💳 <b>Create a Multi-Currency Payment Request</b>",
          "",
          "Usage: <code>/pay &lt;amount&gt; &lt;currency&gt; &lt;recipient_solana_wallet&gt; [memo]</code>",
          "Example: <code>/pay 25 EUR vines1vzrYbzLMRdu58ou5XTby4qAqVRLmqo36NKPTg Dinner split</code>",
          "",
          `Supported currencies: ${SUPPORTED_FIAT_CURRENCIES.join(", ")}`,
        ].join("\n"),
        { parse_mode: "HTML" },
      );
      return;
    }

    const amountNum = Number(parts[0]);
    const currency = parts[1]!.toUpperCase();
    const recipient = parts[2]!;
    const memo = parts.slice(3).join(" ").trim() || null;

    if (!Number.isFinite(amountNum) || amountNum <= 0) {
      await ctx.reply("⚠️ Please enter a valid positive payment amount.");
      return;
    }
    if (!isSupportedFiatCurrency(currency)) {
      await ctx.reply(
        `⚠️ Unsupported currency <b>${escapeHtml(currency)}</b>. Supported: ${SUPPORTED_FIAT_CURRENCIES.join(", ")}`,
        { parse_mode: "HTML" },
      );
      return;
    }
    if (!isLikelySolanaAddress(recipient)) {
      await ctx.reply("⚠️ Please provide a valid Solana recipient wallet address.");
      return;
    }

    const waitMsg = await ctx.reply("💳 Converting live fiat rate via CoinGecko…");
    try {
      const conv = await convertFiatToUsdc(amountNum, currency, coingecko);
      const payment = await prisma.paymentRequest.create({
        data: {
          chatId: String(ctx.chat.id),
          creatorUserId: String(ctx.from?.id ?? ""),
          recipientWallet: recipient,
          fiatCurrency: conv.fiatCurrency,
          fiatAmount: conv.fiatAmount,
          usdcAmount: conv.usdcAmount,
          usdcAmountAtomic: conv.usdcAmountAtomic,
          fiatPerUsdcRate: conv.fiatPerUsdcRate,
          memo,
          expiresAt: new Date(Date.now() + 24 * 60 * 60 * 1000),
        },
      });

      const payUrl = `${env.WEB_APP_URL.replace(/\/$/, "")}/pay/${payment.id}`;
      const kb = new InlineKeyboard();
      if (payUrl.startsWith("https://")) {
        if (ctx.chat.type === "private") {
          kb.webApp("💳 Pay with Any Token", payUrl);
        } else {
          kb.url("💳 Pay with Any Token", payUrl);
        }
      }

      const shortRecipient = `${recipient.slice(0, 6)}…${recipient.slice(-4)}`;
      await ctx.api.editMessageText(
        ctx.chat.id,
        waitMsg.message_id,
        [
          `💳 <b>Wrapped Payment Request</b>`,
          "",
          `• Amount: <b>${escapeHtml(formatFiatAmount(conv.fiatAmount, conv.fiatCurrency))}</b> (≈ <b>${conv.usdcAmount.toFixed(2)} USDC</b>)`,
          `• Rate: 1 USDC = ${conv.fiatPerUsdcRate.toLocaleString("en-US", { maximumFractionDigits: 4 })} ${conv.fiatCurrency}`,
          `• Recipient: <code>${escapeHtml(shortRecipient)}</code>`,
          memo ? `• Memo: ${escapeHtml(memo)}` : "",
          "",
          `Pay with <b>SOL, USDC, JUP, BONK, or WIF</b> — Wrapped verifies live liquidity and converts via Jupiter V2.`,
          `🔗 <code>${escapeHtml(payUrl)}</code>`,
          "",
          attributionFooter(),
        ]
          .filter(Boolean)
          .join("\n"),
        {
          parse_mode: "HTML",
          reply_markup: payUrl.startsWith("https://") ? kb : undefined,
          link_preview_options: { is_disabled: true },
        },
      );
    } catch (err) {
      await ctx.api.editMessageText(
        ctx.chat.id,
        waitMsg.message_id,
        `⚠️ Could not create payment request: ${escapeHtml(err instanceof Error ? err.message : "Unknown error")}`,
        { parse_mode: "HTML" },
      );
    }
  });

  // --- Watchlist Commands (CoinGecko WebSocket G1) ---
  bot.command("watch", async (ctx) => {
    const query = ctx.match?.trim();
    if (!query) {
      await ctx.reply("Usage: <code>/watch &lt;Solana symbol or address&gt;</code>", {
        parse_mode: "HTML",
      });
      return;
    }
    try {
      const { address, symbol } = await addWatchItem(String(ctx.chat.id), query);
      await ctx.reply(
        `👁 Now watching <b>${escapeHtml(symbol)}</b> (<code>${escapeHtml(address)}</code>) via live CoinGecko WebSocket stream.\n<i>Alerts trigger on ±10% price moves or ≥15% liquidity drops.</i>`,
        { parse_mode: "HTML" },
      );
    } catch (err) {
      await ctx.reply(
        `⚠️ Could not watch token: ${escapeHtml(err instanceof Error ? err.message : "Unknown error")}`,
        { parse_mode: "HTML" },
      );
    }
  });

  bot.command("watchlist", async (ctx) => {
    const items = await prisma.watchlistItem.findMany({
      where: { chatId: String(ctx.chat.id), active: true },
      orderBy: { createdAt: "desc" },
    });

    if (items.length === 0) {
      await ctx.reply(
        "👁 This chat isn't watching any tokens yet. Use <code>/watch JUP</code> or tap <b>Watch</b> on any token card.",
        { parse_mode: "HTML" },
      );
      return;
    }

    const lines = [
      `👁 <b>Active Watchlist (${items.length})</b>`,
      "",
      ...items.map(
        (item) =>
          `• <b>${escapeHtml(item.symbol)}</b> (<code>${escapeHtml(item.tokenAddress.slice(0, 6))}…${escapeHtml(item.tokenAddress.slice(-4))}</code>) — price ±${item.priceAlertPct}%, liq -${item.liquidityDropPct}%`,
      ),
      "",
      "<i>Use /unwatch &lt;symbol or address&gt; to stop alerts.</i>",
    ];
    await ctx.reply(lines.join("\n"), { parse_mode: "HTML" });
  });

  bot.command("unwatch", async (ctx) => {
    const query = ctx.match?.trim();
    if (!query) {
      await ctx.reply("Usage: <code>/unwatch &lt;symbol or address&gt;</code>", {
        parse_mode: "HTML",
      });
      return;
    }

    const chatId = String(ctx.chat.id);
    const resolved = await resolveSolanaTokenAddress(query, coingecko);
    const updated = await prisma.watchlistItem.updateMany({
      where: resolved
        ? { chatId, tokenAddress: resolved.address, active: true }
        : { chatId, symbol: query.replace(/^\$/, "").toUpperCase(), active: true },
      data: { active: false },
    });

    if (updated.count === 0) {
      await ctx.reply(`No active watch entry found for <b>${escapeHtml(query)}</b>.`, {
        parse_mode: "HTML",
      });
      return;
    }

    await notifyWatchlistChange();
    await ctx.reply(`🔕 Stopped watching <b>${escapeHtml(query.toUpperCase())}</b>.`, {
      parse_mode: "HTML",
    });
  });

  // --- Community Memory & Privacy Commands ---
  bot.command("memory", async (ctx) => {
    const arg = ctx.match?.trim().toLowerCase();
    const chatId = String(ctx.chat.id);

    if (arg === "on" || arg === "off") {
      const enabled = arg === "on";
      await setMemoryEnabled(chatId, enabled);
      await ctx.reply(
        enabled
          ? "🧠 Community memory is now <b>ON</b> for this chat. Wrapped will remember investigations scoped strictly to this chat."
          : "🔒 Community memory is now <b>OFF</b> for this chat. Future investigations will not be saved.",
        { parse_mode: "HTML" },
      );
      return;
    }

    const [enabled, snapshots] = await Promise.all([
      isMemoryEnabled(chatId),
      getRecentChatSnapshots(chatId, 6),
    ]);

    if (snapshots.length === 0) {
      await ctx.reply(
        `🧠 <b>Chat Memory</b> (${enabled ? "ON" : "OFF"})\n\nNo saved token investigations yet. Paste a Solana CA or run <code>/check</code> to start building group context.\n<i>Controls: /memory off · /forget</i>`,
        { parse_mode: "HTML" },
      );
      return;
    }

    const lines = [
      `🧠 <b>Recent Chat Memory</b> (${enabled ? "ON" : "OFF"})`,
      "",
      ...snapshots.map(
        (s) =>
          `• <b>${escapeHtml(s.symbol)}</b> — ${escapeHtml(s.riskLevel)} (${formatElapsedTime(s.createdAt)})`,
      ),
      "",
      "<i>Ask \"what changed since we checked JUP?\" or use /forget to clear history.</i>",
    ];
    await ctx.reply(lines.join("\n"), { parse_mode: "HTML" });
  });

  bot.command("forget", async (ctx) => {
    const query = ctx.match?.trim();
    const chatId = String(ctx.chat.id);

    let tokenAddress: string | undefined;
    if (query) {
      const resolved = await resolveSolanaTokenAddress(query, coingecko);
      tokenAddress = resolved?.address ?? query;
    }

    const deleted = await forgetChatMemory(chatId, tokenAddress);
    await ctx.reply(
      tokenAddress
        ? `🧹 Erased ${deleted} stored snapshot(s) for <code>${escapeHtml(tokenAddress)}</code> in this chat.`
        : `🧹 Erased all ${deleted} stored memory snapshot(s) for this chat.`,
      { parse_mode: "HTML" },
    );
  });

  // --- Inline Keyboard Callbacks ---
  bot.callbackQuery(/^card:([1-9A-HJ-NP-Za-km-z]{32,44})$/, async (ctx) => {
    const address = ctx.match[1]!;
    await ctx.answerCallbackQuery({ text: "Rendering shareable PNG card…" });
    const cardUrl = `${env.WEB_APP_URL.replace(/\/$/, "")}/api/card/token/${encodeURIComponent(address)}`;
    const png = await fetchCardPng(cardUrl);
    if (png) {
      await ctx.replyWithPhoto(new InputFile(png, `wrapped-${address.slice(0, 6)}.png`), {
        caption: `🖼 <b>Shareable Wrapped Safety Card</b>\n<code>${escapeHtml(address)}</code>\n\n${attributionFooter()}`,
        parse_mode: "HTML",
      });
    } else {
      await ctx.reply(
        `🖼 Open your shareable card in browser: <code>${escapeHtml(cardUrl)}</code>`,
        { parse_mode: "HTML" },
      );
    }
  });

  bot.callbackQuery(/^deep:([1-9A-HJ-NP-Za-km-z]{32,44})$/, async (ctx) => {
    const address = ctx.match[1]!;
    await ctx.answerCallbackQuery({ text: "Running Deep Dive investigation…" });
    const waitMsg = await ctx.reply("🔍 Running Deep Dive (full holders, pools & skeptic pass)…");
    try {
      const report = await investigateSolanaToken(address, { coingecko, llm, jupiter }, { deep: true });
      const memoryDiff = await recordAndDiffTokenInvestigation(
        String(ctx.chat!.id),
        report,
      ).catch(() => null);

      await ctx.api.editMessageText(
        ctx.chat!.id,
        waitMsg.message_id,
        formatInvestigationCard(report, memoryDiff),
        {
          parse_mode: "HTML",
          reply_markup: buildTokenKeyboard(
            address,
            env.WEB_APP_URL,
            ctx.chat?.type === "private",
          ),
          link_preview_options: { is_disabled: true },
        },
      );
    } catch (err) {
      await ctx.api.editMessageText(
        ctx.chat!.id,
        waitMsg.message_id,
        `⚠️ Deep Dive failed: ${escapeHtml(err instanceof Error ? err.message : "Unknown error")}`,
        { parse_mode: "HTML" },
      );
    }
  });

  bot.callbackQuery(/^cmp:([1-9A-HJ-NP-Za-km-z]{32,44})$/, async (ctx) => {
    const address = ctx.match[1]!;
    await ctx.answerCallbackQuery({ text: "Comparing vs SOL…" });
    const waitMsg = await ctx.reply("⚖️ Comparing against SOL…");
    try {
      const comparison = await compareSolanaTokens(address, WELL_KNOWN_SOLANA_MINTS.SOL, {
        coingecko,
        llm,
      });
      await ctx.api.editMessageText(
        ctx.chat!.id,
        waitMsg.message_id,
        formatComparisonCard(comparison),
        { parse_mode: "HTML", link_preview_options: { is_disabled: true } },
      );
    } catch (err) {
      await ctx.api.editMessageText(
        ctx.chat!.id,
        waitMsg.message_id,
        `⚠️ Comparison failed: ${escapeHtml(err instanceof Error ? err.message : "Unknown error")}`,
        { parse_mode: "HTML" },
      );
    }
  });

  bot.callbackQuery(/^watch:([1-9A-HJ-NP-Za-km-z]{32,44})$/, async (ctx) => {
    const address = ctx.match[1]!;
    const chatId = String(ctx.chat?.id ?? "");
    if (!chatId) {
      await ctx.answerCallbackQuery({ text: "Could not identify chat." });
      return;
    }

    try {
      const { symbol } = await addWatchItem(chatId, address);
      await ctx.answerCallbackQuery({ text: `Watching ${symbol}!` });
      await ctx.reply(
        `👁 Added <b>${escapeHtml(symbol)}</b> (<code>${escapeHtml(address)}</code>) to this chat's live CoinGecko WebSocket watchlist.\n<i>Alert triggers: ±10% price move or ≥15% liquidity drop.</i>`,
        { parse_mode: "HTML" },
      );
    } catch (err) {
      await ctx.answerCallbackQuery({ text: "Failed to add watchlist item." });
      await ctx.reply(
        `⚠️ Couldn't save watchlist entry: ${escapeHtml(err instanceof Error ? err.message : "Unknown error")}`,
        { parse_mode: "HTML" },
      );
    }
  });

  bot.callbackQuery(/^unwatch:([1-9A-HJ-NP-Za-km-z]{32,44})$/, async (ctx) => {
    const address = ctx.match[1]!;
    const chatId = String(ctx.chat?.id ?? "");
    if (!chatId) {
      await ctx.answerCallbackQuery({ text: "Could not identify chat." });
      return;
    }

    await prisma.watchlistItem.updateMany({
      where: { chatId, tokenAddress: address, active: true },
      data: { active: false },
    });
    await notifyWatchlistChange();
    await ctx.answerCallbackQuery({ text: "Removed from watchlist." });
    await ctx.reply(`🔕 Stopped watching <code>${escapeHtml(address)}</code>.`, {
      parse_mode: "HTML",
    });
  });

  bot.callbackQuery(/^quote:([1-9A-HJ-NP-Za-km-z]{32,44})$/, async (ctx) => {
    const outputMint = ctx.match[1]!;
    const chatId = String(ctx.chat?.id ?? "");
    const userId = String(ctx.from?.id ?? "");

    if (outputMint === WELL_KNOWN_SOLANA_MINTS.SOL) {
      await ctx.answerCallbackQuery({
        text: "Token is already SOL — try /compare or ask to swap to USDC!",
      });
      return;
    }

    await ctx.answerCallbackQuery({ text: "Fetching live Jupiter Swap V2 quote…" });
    try {
      const amountAtomic = "100000000"; // 0.1 SOL
      const [order, tokenMeta] = await Promise.all([
        jupiter.getOrder({
          inputMint: WELL_KNOWN_SOLANA_MINTS.SOL,
          outputMint,
          amount: amountAtomic,
        }),
        coingecko.getSolanaToken(outputMint).catch(() => null),
      ]);

      const outSymbol = (tokenMeta?.data?.attributes?.symbol ?? "TOKEN").toUpperCase();
      const outDecimals = tokenMeta?.data?.attributes?.decimals ?? 6;
      const outUi = Number(order.outAmount) / 10 ** outDecimals;
      const impact =
        order.priceImpactPct !== undefined
          ? `${Number(order.priceImpactPct).toFixed(2)}%`
          : "N/A";

      const intent = await prisma.swapIntent.create({
        data: {
          chatId,
          userId,
          inputMint: WELL_KNOWN_SOLANA_MINTS.SOL,
          outputMint,
          inputSymbol: "SOL",
          outputSymbol: outSymbol,
          amountAtomic,
          amountUi: "0.1",
          expiresAt: new Date(Date.now() + 15 * 60 * 1000),
        },
      });

      const swapUrl = `${env.WEB_APP_URL.replace(/\/$/, "")}/swap/${intent.id}`;
      const kb = new InlineKeyboard();
      if (swapUrl.startsWith("https://")) {
        if (ctx.chat?.type === "private") {
          kb.webApp("🔐 Review, Simulate & Sign", swapUrl);
        } else {
          kb.url("🔐 Review, Simulate & Sign", swapUrl);
        }
      }

      await ctx.reply(
        [
          `💱 <b>Live Jupiter Swap Quote (Mainnet)</b>`,
          `• Input: <b>0.1 SOL</b>`,
          `• Est. Output: <b>~${outUi.toLocaleString("en-US", { maximumFractionDigits: 4 })} ${escapeHtml(outSymbol)}</b>`,
          `• Price Impact: ${escapeHtml(impact)}${order.router ? ` · Router: ${escapeHtml(order.router)}` : ""}`,
          "",
          `🔗 Review &amp; Simulate (non-custodial): <code>${escapeHtml(swapUrl)}</code>`,
          `<i>Wrapped never signs transactions on your behalf.</i>`,
          "",
          attributionFooter(),
        ].join("\n"),
        {
          parse_mode: "HTML",
          reply_markup: swapUrl.startsWith("https://") ? kb : undefined,
          link_preview_options: { is_disabled: true },
        },
      );
    } catch (err) {
      await ctx.reply(
        `⚠️ No live Jupiter swap route available for this token right now: ${escapeHtml(err instanceof Error ? err.message : "Unknown error")}`,
        { parse_mode: "HTML" },
      );
    }
  });

  // --- Multimodal Handler 1: Telegram Voice Notes (.ogg) ---
  bot.on("message:voice", async (ctx) => {
    const isPrivateChat = ctx.chat.type === "private";
    const isReplyToBot = Boolean(
      ctx.message.reply_to_message?.from?.id &&
        ctx.me?.id &&
        ctx.message.reply_to_message.from.id === ctx.me.id,
    );

    const voice = ctx.message.voice;
    // In groups, only listen to voice notes that reply to Wrapped or are short (<= 45s)
    if (!isPrivateChat && !isReplyToBot && voice.duration > 45) {
      return;
    }

    const waitMsg = isPrivateChat || isReplyToBot
      ? await ctx.reply("🎙 Listening to your voice note…", {
          reply_parameters: { message_id: ctx.message.message_id },
        })
      : null;

    try {
      const { buffer } = await downloadTelegramFileBuffer(
        bot,
        env.TELEGRAM_BOT_TOKEN,
        voice.file_id,
      );
      const extracted = await transcribeVoiceNote(buffer.toString("base64"), "ogg", llm);

      // In groups where the user didn't directly reply to Wrapped, only respond if they addressed Wrapped or asked about a token
      if (
        !isPrivateChat &&
        !isReplyToBot &&
        !/\bwrapped\b/i.test(extracted.transcript) &&
        !extracted.tokenQuery
      ) {
        return;
      }

      const statusMsg =
        waitMsg ??
        (await ctx.reply(`🎙 <i>"${escapeHtml(extracted.transcript)}"</i>\n\n🔎 Checking verified CoinGecko data…`, {
          parse_mode: "HTML",
          reply_parameters: { message_id: ctx.message.message_id },
        }));

      if (waitMsg) {
        await ctx.api.editMessageText(
          ctx.chat.id,
          waitMsg.message_id,
          `🎙 <i>"${escapeHtml(extracted.transcript)}"</i>\n\n🔎 Checking verified CoinGecko data…`,
          { parse_mode: "HTML" },
        );
      }

      const qa = await answerCryptoQuestion(
        extracted.transcript,
        { coingecko, llm, jupiter },
        extracted.tokenQuery ? `Token mentioned in voice note: ${extracted.tokenQuery}` : undefined,
        String(ctx.chat.id),
      );

      let extraSwapLine = "";
      if (qa.swapProposal) {
        const intent = await prisma.swapIntent.create({
          data: {
            chatId: String(ctx.chat.id),
            userId: String(ctx.from?.id ?? ""),
            inputMint: qa.swapProposal.inputMint,
            outputMint: qa.swapProposal.outputMint,
            inputSymbol: qa.swapProposal.inputSymbol,
            outputSymbol: qa.swapProposal.outputSymbol,
            amountAtomic: qa.swapProposal.amountAtomic,
            amountUi: qa.swapProposal.amountUi,
            expiresAt: new Date(Date.now() + 15 * 60 * 1000),
          },
        });
        const swapUrl = `${env.WEB_APP_URL.replace(/\/$/, "")}/swap/${intent.id}`;
        extraSwapLine = `\n\n🔗 <b>Review &amp; Simulate Swap:</b> <code>${escapeHtml(swapUrl)}</code>`;
      }

      await ctx.api.editMessageText(
        ctx.chat.id,
        statusMsg.message_id,
        `🎙 <i>"${escapeHtml(extracted.transcript)}"</i>\n\n${markdownToTelegramHtml(qa.answer)}${extraSwapLine}\n\n${attributionFooter()}`,
        { parse_mode: "HTML", link_preview_options: { is_disabled: true } },
      );
    } catch (err) {
      const msg = `⚠️ Couldn't process voice note: ${escapeHtml(err instanceof Error ? err.message : "Unknown error")}`;
      if (waitMsg) {
        await ctx.api.editMessageText(ctx.chat.id, waitMsg.message_id, msg, { parse_mode: "HTML" });
      } else if (isPrivateChat) {
        await ctx.reply(msg, { parse_mode: "HTML" });
      }
    }
  });

  // --- Multimodal Handler 2: Token & Chart Screenshots ---
  bot.on("message:photo", async (ctx) => {
    const isPrivateChat = ctx.chat.type === "private";
    const isReplyToBot = Boolean(
      ctx.message.reply_to_message?.from?.id &&
        ctx.me?.id &&
        ctx.message.reply_to_message.from.id === ctx.me.id,
    );
    const caption = ctx.message.caption?.trim();

    if (!isPrivateChat && !isReplyToBot) {
      if (!caption) return;
      const detected = detectMessageContext({
        text: caption,
        isPrivateChat: false,
        botUsername: ctx.me?.username ?? env.TELEGRAM_BOT_USERNAME,
      });
      if (!detected.shouldRespond) return;
    }

    const photos = ctx.message.photo;
    const largest = photos[photos.length - 1];
    if (!largest) return;

    const waitMsg = await ctx.reply("🖼 Inspecting screenshot & verifying live CoinGecko data…", {
      reply_parameters: { message_id: ctx.message.message_id },
    });

    try {
      const { buffer } = await downloadTelegramFileBuffer(
        bot,
        env.TELEGRAM_BOT_TOKEN,
        largest.file_id,
      );
      const dataUrl = `data:image/jpeg;base64,${buffer.toString("base64")}`;
      const extracted = await extractTokenFromScreenshot(dataUrl, caption, llm);

      const candidateQuery =
        extracted.tokenAddress ?? extracted.tokenSymbol ?? extracted.tokenName;

      if (!extracted.isCryptoRelated || !candidateQuery) {
        await ctx.api.editMessageText(
          ctx.chat.id,
          waitMsg.message_id,
          "🖼 I couldn't spot a Solana token symbol or contract address in that screenshot. Try adding the mint address in the caption!",
        );
        return;
      }

      const resolved = await resolveSolanaTokenAddress(candidateQuery, coingecko);
      if (!resolved) {
        await ctx.api.editMessageText(
          ctx.chat.id,
          waitMsg.message_id,
          `🖼 Spotted <b>${escapeHtml(candidateQuery)}</b> in your screenshot, but couldn't resolve a Solana mint address. Paste the contract address and I'll verify it!`,
          { parse_mode: "HTML" },
        );
        return;
      }

      const report = await investigateSolanaToken(
        resolved.address,
        { coingecko, llm, jupiter },
        { userQuestion: extracted.userQuestion ?? undefined },
      );
      const memoryDiff = await recordAndDiffTokenInvestigation(
        String(ctx.chat.id),
        report,
      ).catch(() => null);

      await ctx.api.editMessageText(
        ctx.chat.id,
        waitMsg.message_id,
        formatInvestigationCard(report, memoryDiff),
        {
          parse_mode: "HTML",
          reply_markup: buildTokenKeyboard(
            resolved.address,
            env.WEB_APP_URL,
            ctx.chat.type === "private",
          ),
          link_preview_options: { is_disabled: true },
        },
      );
    } catch (err) {
      await ctx.api.editMessageText(
        ctx.chat.id,
        waitMsg.message_id,
        `⚠️ Couldn't analyze screenshot: ${escapeHtml(err instanceof Error ? err.message : "Unknown error")}`,
        { parse_mode: "HTML" },
      );
    }
  });

  // --- Context-Aware Group & DM Text Handler ---
  bot.on("message:text", async (ctx) => {
    const text = ctx.message.text;
    if (text.startsWith("/")) return;

    const isPrivateChat = ctx.chat.type === "private";
    const isReplyToBot = Boolean(
      ctx.message.reply_to_message?.from?.id &&
        ctx.me?.id &&
        ctx.message.reply_to_message.from.id === ctx.me.id,
    );

    const detected = detectMessageContext({
      text,
      isPrivateChat,
      isReplyToBot,
      botUsername: ctx.me?.username ?? env.TELEGRAM_BOT_USERNAME,
    });

    if (!detected.shouldRespond) {
      return;
    }

    if (
      detected.solanaAddresses.length === 1 &&
      !detected.hasQuestion &&
      detected.reason === "solana_address"
    ) {
      const address = detected.solanaAddresses[0]!;
      if (!isPrivateChat && !checkAndSetCooldown(`${ctx.chat.id}:${address}`)) {
        return;
      }

      const waitMsg = await ctx.reply("🔎 Spotted a Solana token — running Pre-Swap Check…", {
        reply_parameters: { message_id: ctx.message.message_id },
      });

      try {
        const report = await investigateSolanaToken(address, { coingecko, llm, jupiter });
        const memoryDiff = await recordAndDiffTokenInvestigation(
          String(ctx.chat.id),
          report,
        ).catch(() => null);

        await ctx.api.editMessageText(
          ctx.chat.id,
          waitMsg.message_id,
          formatInvestigationCard(report, memoryDiff),
          {
            parse_mode: "HTML",
            reply_markup: buildTokenKeyboard(
            address,
            env.WEB_APP_URL,
            ctx.chat?.type === "private",
          ),
            link_preview_options: { is_disabled: true },
          },
        );
      } catch (err) {
        await ctx.api.editMessageText(
          ctx.chat.id,
          waitMsg.message_id,
          `⚠️ Couldn't find CoinGecko onchain data for <code>${escapeHtml(address)}</code>. (${escapeHtml(err instanceof Error ? err.message : "Not found")})`,
          { parse_mode: "HTML" },
        );
      }
      return;
    }

    await ctx.api.sendChatAction(ctx.chat.id, "typing").catch(() => undefined);
    try {
      const contextHint =
        detected.solanaAddresses.length > 0
          ? `Detected Solana addresses in message: ${detected.solanaAddresses.join(", ")}`
          : detected.cashtags.length > 0
            ? `Detected cashtags in message: ${detected.cashtags.join(", ")}`
            : undefined;

      const qa = await answerCryptoQuestion(
        text,
        { coingecko, llm, jupiter },
        contextHint,
        String(ctx.chat.id),
      );

      let extraSwapLine = "";
      if (qa.swapProposal) {
        const intent = await prisma.swapIntent.create({
          data: {
            chatId: String(ctx.chat.id),
            userId: String(ctx.from?.id ?? ""),
            inputMint: qa.swapProposal.inputMint,
            outputMint: qa.swapProposal.outputMint,
            inputSymbol: qa.swapProposal.inputSymbol,
            outputSymbol: qa.swapProposal.outputSymbol,
            amountAtomic: qa.swapProposal.amountAtomic,
            amountUi: qa.swapProposal.amountUi,
            expiresAt: new Date(Date.now() + 15 * 60 * 1000),
          },
        });
        const swapUrl = `${env.WEB_APP_URL.replace(/\/$/, "")}/swap/${intent.id}`;
        extraSwapLine = `\n\n🔗 <b>Review &amp; Simulate Swap:</b> <code>${escapeHtml(swapUrl)}</code>`;
      }

      const footer =
        qa.toolsUsed.length > 0
          ? `\n\n<i><a href="${COINGECKO_ATTRIBUTION.url}">${COINGECKO_ATTRIBUTION.label}</a></i>`
          : "";

      await ctx.reply(`${markdownToTelegramHtml(qa.answer)}${extraSwapLine}${footer}`, {
        parse_mode: "HTML",
        reply_parameters: isPrivateChat ? undefined : { message_id: ctx.message.message_id },
        link_preview_options: { is_disabled: true },
      });
    } catch (err) {
      await ctx.reply(
        `⚠️ I hit a snag answering that: ${escapeHtml(err instanceof Error ? err.message : "Unknown error")}`,
        { parse_mode: "HTML" },
      );
    }
  });

  bot.catch((err) => {
    console.error("Telegram bot handler error:", err.error);
  });

  return bot;
}
