import { Bot, InlineKeyboard } from "grammy";
import {
  COINGECKO_ATTRIBUTION,
  WELL_KNOWN_SOLANA_MINTS,
  analyzeSolanaWallet,
  answerCryptoQuestion,
  compareSolanaTokens,
  detectMessageContext,
  investigateSolanaToken,
  isLikelySolanaAddress,
  prisma,
  resolveSolanaTokenAddress,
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
  formatInvestigationCard,
  formatWalletCard,
} from "../formatters/telegram.js";

export interface BotDeps {
  env: AppEnv;
  coingecko: CoinGeckoClient;
  llm: LLMProvider;
  jupiter: JupiterSwapClient;
}

// Lightweight in-memory passive cooldown per (chatId:tokenAddress) to avoid group spam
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

export function createWrappedBot(deps: BotDeps): Bot {
  const { env, coingecko, llm, jupiter } = deps;
  const bot = new Bot(env.TELEGRAM_BOT_TOKEN);

  bot.command("start", async (ctx) => {
    await ctx.reply(
      [
        "👋 <b>Welcome to Wrapped</b>",
        "",
        "Your conversational crypto intelligence companion for Solana communities.",
        "",
        "<b>What you can do right here:</b>",
        "• Paste any <b>Solana token address</b> for an instant Pre-Swap Risk &amp; Liquidity Check",
        "• <code>/check &lt;token_or_CA&gt;</code> — Full 4-role Market, Liquidity, Security &amp; Skeptic report",
        "• <code>/compare &lt;tokenA&gt; &lt;tokenB&gt;</code> — Side-by-side comparison",
        "• <code>/wallet &lt;solana_address&gt;</code> — Holdings &amp; realized/unrealized PnL",
        "• Ask natural questions (e.g. <i>\"Is JUP safer than WIF?\"</i> or <i>\"Quote 0.1 SOL to USDC\"</i>)",
        "",
        attributionFooter(),
      ].join("\n"),
      { parse_mode: "HTML", link_preview_options: { is_disabled: true } },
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
        "<code>/ping</code> — Check CoinGecko Pro API &amp; active AI model",
        "",
        "💡 <b>Group Tip:</b> Paste any Solana contract address or tag me in a group chat for instant context-aware checks.",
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
      await ctx.reply("Usage: <code>/check &lt;Solana address or symbol&gt;</code> (e.g. <code>/check JUP</code>)", {
        parse_mode: "HTML",
      });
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

      const report = await investigateSolanaToken(resolved.address, { coingecko, llm });
      await ctx.api.editMessageText(
        ctx.chat.id,
        waitMsg.message_id,
        formatInvestigationCard(report),
        {
          parse_mode: "HTML",
          reply_markup: buildTokenKeyboard(resolved.address, env.WEB_APP_URL),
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

  // --- Inline Keyboard Callbacks ---
  bot.callbackQuery(/^deep:([1-9A-HJ-NP-Za-km-z]{32,44})$/, async (ctx) => {
    const address = ctx.match[1]!;
    await ctx.answerCallbackQuery({ text: "Running Deep Dive investigation…" });
    const waitMsg = await ctx.reply("🔍 Running Deep Dive (full holders, pools & skeptic pass)…");
    try {
      const report = await investigateSolanaToken(
        address,
        { coingecko, llm },
        { deep: true },
      );
      await ctx.api.editMessageText(
        ctx.chat!.id,
        waitMsg.message_id,
        formatInvestigationCard(report),
        {
          parse_mode: "HTML",
          reply_markup: buildTokenKeyboard(address, env.WEB_APP_URL),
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
      const token = await coingecko.getSolanaToken(address);
      const attr = token.data.attributes;
      const symbol = (attr.symbol ?? "TOKEN").toUpperCase();
      const priceUsd = attr.price_usd ? Number(attr.price_usd) : null;
      const liqUsd = attr.total_reserve_in_usd ? Number(attr.total_reserve_in_usd) : null;

      await prisma.watchlistItem.upsert({
        where: { chatId_tokenAddress: { chatId, tokenAddress: address } },
        update: {
          active: true,
          symbol,
          baselinePriceUsd: priceUsd,
          baselineLiquidityUsd: liqUsd,
        },
        create: {
          chatId,
          tokenAddress: address,
          symbol,
          baselinePriceUsd: priceUsd,
          baselineLiquidityUsd: liqUsd,
        },
      });

      await ctx.answerCallbackQuery({ text: `Watching ${symbol}!` });
      await ctx.reply(
        `👁 Added <b>${escapeHtml(symbol)}</b> (<code>${escapeHtml(address)}</code>) to this chat's watchlist.\n<i>Alert triggers: ±10% price move or ≥15% liquidity drop.</i>`,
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

  bot.callbackQuery(/^quote:([1-9A-HJ-NP-Za-km-z]{32,44})$/, async (ctx) => {
    const outputMint = ctx.match[1]!;
    const chatId = String(ctx.chat?.id ?? "");
    const userId = String(ctx.from?.id ?? "");

    if (outputMint === WELL_KNOWN_SOLANA_MINTS.SOL) {
      await ctx.answerCallbackQuery({ text: "Token is already SOL — try /compare or ask to swap to USDC!" });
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
      const impact = order.priceImpactPct !== undefined ? `${Number(order.priceImpactPct).toFixed(2)}%` : "N/A";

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
        kb.url("🔐 Review, Simulate & Sign", swapUrl);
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

  // --- Context-Aware Group & DM Message Handler ---
  bot.on("message:text", async (ctx) => {
    const text = ctx.message.text;
    // Commands are already handled above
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

    // Fast path: user pasted a Solana contract address directly (without a complex multi-part question)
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
        const report = await investigateSolanaToken(address, { coingecko, llm });
        await ctx.api.editMessageText(
          ctx.chat.id,
          waitMsg.message_id,
          formatInvestigationCard(report),
          {
            parse_mode: "HTML",
            reply_markup: buildTokenKeyboard(address, env.WEB_APP_URL),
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

    // Conversational path: run OpenRouter tool-calling Q&A orchestrator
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

      await ctx.reply(`${escapeHtml(qa.answer)}${extraSwapLine}${footer}`, {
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
