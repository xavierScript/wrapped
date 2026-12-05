import WebSocket from "ws";
import { InlineKeyboard, type Bot } from "grammy";
import {
  COINGECKO_WS_URL,
  evaluateWatchAlert,
  formatCompactPrice,
  prisma,
  type AppEnv,
  type G1StreamTick,
  type WatchAlertTrigger,
} from "@wrapped/core";
import { attributionFooter, escapeHtml } from "../formatters/telegram.js";

const CHANNEL_IDENTIFIER = JSON.stringify({ channel: "OnchainSimpleTokenPrice" });

export interface WatcherLogger {
  info: (msg: string) => void;
  warn: (msg: string) => void;
  error: (msg: string) => void;
}

/**
 * Proactive CoinGecko WebSocket (G1 - OnchainSimpleTokenPrice) watcher.
 * Streams real-time Solana price + liquidity reserves (r / tr) for all active WatchlistItems
 * and delivers plain-English contextual alerts to subscribed Telegram chats.
 */
export class CoinGeckoWatchlistMonitor {
  private ws: WebSocket | null = null;
  private isSubscribed = false;
  private stopped = false;
  private reconnectDelayMs = 3_000;
  private reconnectTimer: ReturnType<typeof setTimeout> | null = null;
  private subscribedAddresses = new Set<string>();

  constructor(
    private readonly env: AppEnv,
    private readonly bot: Bot,
    private readonly logger: WatcherLogger = console,
  ) {}

  start(): void {
    if (this.env.COINGECKO_API_TIER !== "pro") {
      this.logger.warn(
        "CoinGecko WebSocket G1 watcher skipped: requires COINGECKO_API_TIER=pro (Analyst+).",
      );
      return;
    }
    this.stopped = false;
    this.connect();
  }

  stop(): void {
    this.stopped = true;
    if (this.reconnectTimer) {
      clearTimeout(this.reconnectTimer);
      this.reconnectTimer = null;
    }
    if (this.ws) {
      this.ws.removeAllListeners();
      this.ws.close();
      this.ws = null;
    }
    this.isSubscribed = false;
  }

  private connect(): void {
    if (this.stopped) return;

    this.logger.info("Connecting to CoinGecko WebSocket (G1 OnchainSimpleTokenPrice)…");
    const ws = new WebSocket(COINGECKO_WS_URL, {
      headers: {
        "x-cg-pro-api-key": this.env.COINGECKO_API_KEY,
      },
    });
    this.ws = ws;
    this.isSubscribed = false;

    ws.on("open", () => {
      this.reconnectDelayMs = 3_000;
      ws.send(
        JSON.stringify({
          command: "subscribe",
          identifier: CHANNEL_IDENTIFIER,
        }),
      );
    });

    ws.on("message", (raw) => {
      void this.handleMessage(raw.toString("utf8"));
    });

    ws.on("error", (err) => {
      this.logger.warn(`CoinGecko WebSocket error: ${err.message}`);
    });

    ws.on("close", (code, reason) => {
      this.isSubscribed = false;
      if (this.stopped) return;
      this.logger.warn(
        `CoinGecko WebSocket closed (code=${code}, reason=${reason.toString()}). Reconnecting in ${this.reconnectDelayMs}ms…`,
      );
      this.scheduleReconnect();
    });
  }

  private scheduleReconnect(): void {
    if (this.stopped || this.reconnectTimer) return;
    this.reconnectTimer = setTimeout(() => {
      this.reconnectTimer = null;
      this.reconnectDelayMs = Math.min(60_000, this.reconnectDelayMs * 2);
      this.connect();
    }, this.reconnectDelayMs);
  }

  async syncSubscriptions(): Promise<void> {
    if (!this.ws || this.ws.readyState !== WebSocket.OPEN || !this.isSubscribed) {
      return;
    }

    try {
      const items = await prisma.watchlistItem.findMany({
        where: { active: true },
        select: { tokenAddress: true },
        distinct: ["tokenAddress"],
      });

      const addresses = items.map((i) => i.tokenAddress);
      this.subscribedAddresses = new Set(addresses);

      if (addresses.length === 0) {
        return;
      }

      const networkTokens = addresses.map((addr) => `solana:${addr}`);
      this.ws.send(
        JSON.stringify({
          command: "message",
          identifier: CHANNEL_IDENTIFIER,
          data: JSON.stringify({
            "network_id:token_addresses": networkTokens,
            action: "set_tokens",
          }),
        }),
      );

      this.logger.info(
        `Synced ${addresses.length} Solana watchlist token(s) to CoinGecko G1 stream.`,
      );
    } catch (err) {
      this.logger.error(
        `Failed to sync watchlist subscriptions: ${err instanceof Error ? err.message : String(err)}`,
      );
    }
  }

  private async handleMessage(rawText: string): Promise<void> {
    let parsed: Record<string, unknown>;
    try {
      parsed = JSON.parse(rawText) as Record<string, unknown>;
    } catch {
      return;
    }

    if (parsed.type === "confirm_subscription") {
      this.isSubscribed = true;
      await this.syncSubscriptions();
      return;
    }

    if (parsed.type === "ping" || parsed.type === "welcome") {
      return;
    }

    // G1 stream payload: { c: "G1", n: "solana", ta: "<address>", p: ..., r: ..., tr: ... }
    if (parsed.c === "G1" && parsed.n === "solana" && typeof parsed.ta === "string") {
      await this.processTick(parsed as unknown as G1StreamTick);
    }
  }

  private async processTick(tick: G1StreamTick): Promise<void> {
    if (!this.subscribedAddresses.has(tick.ta)) return;

    const watchers = await prisma.watchlistItem.findMany({
      where: { active: true, tokenAddress: tick.ta },
    });

    for (const item of watchers) {
      // Seed missing baselines from the first live tick
      if (item.baselinePriceUsd === null && typeof tick.p === "number") {
        await prisma.watchlistItem.update({
          where: { id: item.id },
          data: {
            baselinePriceUsd: tick.p,
            baselineLiquidityUsd: tick.tr ?? tick.r ?? item.baselineLiquidityUsd,
          },
        });
        continue;
      }

      const alert = evaluateWatchAlert(item, tick);
      if (!alert) continue;

      // Reset baseline to current values & stamp cooldown before sending so duplicate ticks don't double-fire
      await prisma.watchlistItem.update({
        where: { id: item.id },
        data: {
          lastAlertAt: new Date(),
          baselinePriceUsd: alert.currentPriceUsd ?? item.baselinePriceUsd,
          baselineLiquidityUsd: alert.currentLiquidityUsd ?? item.baselineLiquidityUsd,
        },
      });

      await this.deliverAlert(alert);
    }
  }

  private async deliverAlert(alert: WatchAlertTrigger): Promise<void> {
    const priceStr =
      alert.currentPriceUsd !== null ? `$${formatCompactPrice(alert.currentPriceUsd)}` : "N/A";

    const kb = new InlineKeyboard()
      .text("🔍 Check Now", `deep:${alert.tokenAddress}`)
      .text("🔕 Unwatch", `unwatch:${alert.tokenAddress}`);

    const text = [
      `<b>${escapeHtml(alert.headline)}</b>`,
      `<code>${escapeHtml(alert.tokenAddress)}</code>`,
      "",
      escapeHtml(alert.explanation),
      `• Live Price: <b>${priceStr}</b>`,
      "",
      attributionFooter(),
    ].join("\n");

    try {
      await this.bot.api.sendMessage(alert.chatId, text, {
        parse_mode: "HTML",
        reply_markup: kb,
        link_preview_options: { is_disabled: true },
      });
    } catch (err) {
      this.logger.warn(
        `Failed to send watch alert to chat ${alert.chatId}: ${err instanceof Error ? err.message : String(err)}`,
      );
    }
  }
}
