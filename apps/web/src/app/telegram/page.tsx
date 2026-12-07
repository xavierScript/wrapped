"use client";

import Link from "next/link";
import {
  ArrowRight,
  ArrowUpRight,
  ChevronDown,
  Image as ImageIcon,
  MessageCircle,
  Mic,
  Search,
  UserPlus,
  Zap,
} from "lucide-react";
import { AppShell } from "@/components/AppShell";
import { CopyButton } from "@/components/CopyButton";
import { useBotHealth } from "@/hooks/useBotHealth";
import { BOT_API_URL } from "@/lib/api";

const SAMPLE_MINT = "JUPyiwrYJFskUPiHa7hkeR8VUtAeFoSYbKedZNsDvCN";

const NATURAL_ACTIONS = [
  {
    icon: Search,
    title: "Paste any Solana token address",
    example: "JUPyiwrYJFskUPiHa7hkeR8VUtAeFoSYbKedZNsDvCN",
    whatHappens:
      "Wrapped spots the address automatically (no slash command needed) and posts a plain-English risk, liquidity, and holder check with action buttons.",
  },
  {
    icon: Mic,
    title: "Send a voice note",
    example: "“Hey Wrapped, compare JUP and BONK — which has better liquidity?”",
    whatHappens:
      "Works in DMs and in groups when you mention Wrapped or reply to it. Wrapped transcribes your voice note and answers using live CoinGecko data.",
  },
  {
    icon: ImageIcon,
    title: "Forward a chart or token screenshot",
    example: "Screenshot + caption: “Wrapped, is this safe?”",
    whatHappens:
      "Wrapped identifies the token in the picture, ignores any unverified price claims in the screenshot, and checks live onchain data directly.",
  },
  {
    icon: MessageCircle,
    title: "Ask normal follow-up questions",
    example: "“What changed since we last checked JUP?” or “Quote 0.1 SOL to USDC”",
    whatHappens:
      "Reply to any Wrapped message or ask directly in DM. Wrapped can compare tokens, diff your group's past checks, or prepare a live Jupiter swap quote.",
  },
];

const COMMANDS = [
  {
    command: "/check JUP",
    copy: "/check JUP",
    purpose: "Run a full pre-swap safety, liquidity, authority, and top-holder check.",
  },
  {
    command: "/compare JUP BONK",
    copy: "/compare JUP BONK",
    purpose: "Compare two Solana tokens side-by-side on liquidity, momentum, and risk.",
  },
  {
    command: "/wallet <address>",
    copy: "/wallet vines1vzrYbzLMRdu58ou5XTby4qAqVRLmqo36NKPTg",
    purpose: "Inspect token balances, realized PnL, and unrealized PnL for any Solana wallet.",
  },
  {
    command: "/wrapped [wallet]",
    copy: "/wrapped",
    purpose:
      "Generate a shareable PNG Wrapped card: backtests your group's weekly checks (rugs dodged & top call) or summarizes a Solana wallet.",
  },
  {
    command: "/pay <amount> <currency> <wallet> [memo]",
    copy: "/pay 25 EUR vines1vzrYbzLMRdu58ou5XTby4qAqVRLmqo36NKPTg Dinner split",
    purpose:
      "Create a payment request in EUR, GBP, NGN, USD, CAD, AUD, MYR, or PHP — payable with SOL, USDC, JUP, BONK, or WIF.",
  },
  {
    command: "/watch JUP",
    copy: "/watch JUP",
    purpose: "Subscribe this chat to live CoinGecko WebSocket alerts for liquidity drops & price moves.",
  },
  {
    command: "/watchlist",
    copy: "/watchlist",
    purpose: "See all tokens currently being monitored in this chat and their alert thresholds.",
  },
  {
    command: "/unwatch JUP",
    copy: "/unwatch JUP",
    purpose: "Stop live alerts for a watched token.",
  },
  {
    command: "/memory",
    copy: "/memory",
    purpose: "View recent token investigations remembered for this chat (or use /memory off).",
  },
  {
    command: "/forget",
    copy: "/forget",
    purpose: "Erase stored investigation history for this chat (or /forget JUP for one token).",
  },
  {
    command: "/ping",
    copy: "/ping",
    purpose: "Check that Wrapped and the CoinGecko Pro API are online.",
  },
];

export default function TelegramGuidePage() {
  const { isOnline, isLoading, botUsername, telegramDmUrl, telegramGroupUrl, health } =
    useBotHealth();

  const blinkUrl = `${BOT_API_URL}/api/actions/swap`;

  return (
    <AppShell>
      <div className="mx-auto max-w-4xl space-y-12">
        {/* Header & Live Bot Status */}
        <section className="surface-elevated rounded-2xl p-6 sm:p-8">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <span
              className={`inline-flex items-center gap-2 rounded-full border px-3 py-1 text-xs font-semibold ${
                isOnline
                  ? "border-[#BBF7D0] bg-[#ECFDF3] text-[#166534]"
                  : "border-[#E7E5DE] bg-[#F8F7F4] text-[#575A63]"
              }`}
            >
              <span
                className={`h-1.5 w-1.5 rounded-full ${
                  isOnline ? "bg-[#166534]" : "bg-[#878A94]"
                }`}
              />
              {isLoading
                ? "Checking bot status…"
                : isOnline
                  ? `Bot Online${botUsername ? ` · @${botUsername}` : ""}`
                  : "Bot Companion Ready"}
            </span>

            {health?.coingeckoTier && (
              <span className="font-mono text-[11px] text-[#878A94]">
                CoinGecko {health.coingeckoTier.toUpperCase()} · Live WebSocket
              </span>
            )}
          </div>

          <h1 className="mt-4 text-2xl font-bold tracking-[-0.025em] text-[#141518] sm:text-3xl">
            Use Wrapped in Telegram
          </h1>
          <p className="mt-2 max-w-2xl text-sm leading-relaxed text-[#575A63]">
            Add Wrapped to a group chat with friends or message it privately. You don’t need to
            learn complicated commands — paste any Solana token address, record a quick voice note,
            or share a screenshot and get a straight answer in seconds.
          </p>

          <div className="mt-6 flex flex-wrap items-center gap-3">
            {telegramGroupUrl ? (
              <a
                href={telegramGroupUrl}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-2 rounded-xl bg-[#0F5C4D] px-5 py-3 text-sm font-semibold text-white transition hover:bg-[#0B463B]"
              >
                <UserPlus className="h-4 w-4" strokeWidth={1.75} />
                <span>Add to a Telegram Group</span>
                <ArrowUpRight className="h-4 w-4" strokeWidth={1.75} />
              </a>
            ) : null}

            {telegramDmUrl ? (
              <a
                href={telegramDmUrl}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-2 rounded-xl border border-[#E7E5DE] bg-white px-5 py-3 text-sm font-semibold text-[#141518] transition hover:border-[#D6D3C9] hover:bg-[#F8F7F4]"
              >
                <MessageCircle className="h-4 w-4 text-[#0F5C4D]" strokeWidth={1.75} />
                <span>Start a Private Chat</span>
                <ArrowUpRight className="h-4 w-4" strokeWidth={1.75} />
              </a>
            ) : (
              <span className="rounded-xl border border-[#E7E5DE] bg-[#F8F7F4] px-4 py-2.5 text-xs text-[#575A63]">
                Set <code className="font-mono">TELEGRAM_BOT_USERNAME</code> on your bot server to
                enable one-click Telegram launch buttons.
              </span>
            )}
          </div>
        </section>

        {/* 3 Plain Steps to Set Up in a Group */}
        <section className="space-y-5">
          <div>
            <h2 className="text-xl font-bold tracking-[-0.025em] text-[#141518]">
              Set up in a group chat in 3 steps
            </h2>
            <p className="mt-1 text-sm text-[#575A63]">
              Takes under a minute — no sign-up and no wallet needed to inspect tokens.
            </p>
          </div>

          <div className="grid gap-4 md:grid-cols-3">
            <div className="surface-card rounded-2xl p-5">
              <p className="font-mono text-xs font-semibold text-[#0F5C4D]">Step 01</p>
              <h3 className="mt-2 text-sm font-semibold text-[#141518]">Add Wrapped to your group</h3>
              <p className="mt-1.5 text-xs leading-relaxed text-[#575A63]">
                Tap <strong>Add to a Telegram Group</strong> above and pick the group where you and
                your friends talk about Solana tokens.
              </p>
            </div>

            <div className="surface-card rounded-2xl p-5">
              <p className="font-mono text-xs font-semibold text-[#0F5C4D]">Step 02</p>
              <h3 className="mt-2 text-sm font-semibold text-[#141518]">
                Paste a token address to test
              </h3>
              <p className="mt-1.5 text-xs leading-relaxed text-[#575A63]">
                Copy this JUP address and paste it straight into your chat — Wrapped will reply with
                a full safety check automatically:
              </p>
              <div className="mt-3 flex items-center justify-between gap-2 rounded-lg border border-[#E7E5DE] bg-[#F8F7F4] px-2.5 py-1.5">
                <span className="truncate font-mono text-[11px] text-[#141518]">
                  {SAMPLE_MINT.slice(0, 10)}…{SAMPLE_MINT.slice(-6)}
                </span>
                <CopyButton value={SAMPLE_MINT} label="Copy" />
              </div>
            </div>

            <div className="surface-card rounded-2xl p-5">
              <p className="font-mono text-xs font-semibold text-[#0F5C4D]">Step 03</p>
              <h3 className="mt-2 text-sm font-semibold text-[#141518]">
                Tap buttons — no commands required
              </h3>
              <p className="mt-1.5 text-xs leading-relaxed text-[#575A63]">
                Every reply includes one-tap buttons for <strong>Deep Dive</strong>,{" "}
                <strong>vs SOL</strong>, <strong>Watch</strong> (live alerts),{" "}
                <strong>Share Card</strong> (PNG), and <strong>Quote 0.1 SOL</strong> — opening
                natively inside Telegram’s Mini App in DMs.
              </p>
            </div>
          </div>

          {/* Quiet Collapsible Developer Note for Self-Hosters & Judges */}
          <details className="surface-card rounded-xl">
            <summary className="flex cursor-pointer list-none items-center justify-between px-4 py-3 text-xs font-medium text-[#575A63] hover:text-[#141518]">
              <span>Running your own copy of Wrapped? (BotFather group privacy note)</span>
              <ChevronDown className="h-4 w-4 text-[#878A94]" strokeWidth={1.5} />
            </summary>
            <div className="border-t border-[#E7E5DE] px-4 py-3 text-xs leading-relaxed text-[#575A63]">
              By default, Telegram hides regular group messages from newly created bots. If you are
              self-hosting your own bot token, open{" "}
              <code className="font-mono text-[#141518]">@BotFather</code>, run{" "}
              <code className="font-mono text-[#141518]">/setprivacy</code>, pick your bot, and
              select <strong>Disable</strong> so it can spot pasted Solana addresses without slash
              commands.
            </div>
          </details>
        </section>

        {/* Everyday Ways to Talk (No Commands Needed) */}
        <section className="space-y-4">
          <div>
            <h2 className="text-xl font-bold tracking-[-0.025em] text-[#141518]">
              Just talk, paste, or share
            </h2>
            <p className="mt-1 text-sm text-[#575A63]">
              You never have to memorize slash commands to get value from Wrapped.
            </p>
          </div>

          <div className="surface-card divide-y divide-[#E7E5DE] rounded-2xl">
            {NATURAL_ACTIONS.map((item) => {
              const Icon = item.icon;
              return (
                <div key={item.title} className="flex flex-col gap-3 p-5 sm:flex-row sm:items-start">
                  <span className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-[#E7E5DE] bg-[#F8F7F4] text-[#0F5C4D]">
                    <Icon className="h-4 w-4" strokeWidth={1.6} />
                  </span>
                  <div className="flex-1 space-y-1">
                    <h3 className="text-sm font-semibold text-[#141518]">{item.title}</h3>
                    <p className="font-mono text-xs text-[#0F5C4D]">{item.example}</p>
                    <p className="text-xs leading-relaxed text-[#575A63]">{item.whatHappens}</p>
                  </div>
                </div>
              );
            })}
          </div>
        </section>

        {/* Quick Commands Reference */}
        <section id="commands" className="space-y-4 scroll-mt-24">
          <div>
            <h2 className="text-xl font-bold tracking-[-0.025em] text-[#141518]">
              Quick command reference
            </h2>
            <p className="mt-1 text-sm text-[#575A63]">
              Handy shortcuts you can copy and paste into any chat with Wrapped.
            </p>
          </div>

          <div className="surface-card overflow-hidden rounded-2xl">
            <div className="divide-y divide-[#F1EFEA]">
              {COMMANDS.map((cmd) => (
                <div
                  key={cmd.command}
                  className="flex flex-col justify-between gap-2 px-5 py-3.5 sm:flex-row sm:items-center"
                >
                  <div className="space-y-0.5">
                    <code className="font-mono text-xs font-semibold text-[#141518]">
                      {cmd.command}
                    </code>
                    <p className="text-xs text-[#575A63]">{cmd.purpose}</p>
                  </div>
                  <CopyButton value={cmd.copy} label="Copy" className="self-start sm:self-center" />
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* Solana Actions (Blink) Endpoint Note */}
        <section className="surface-card rounded-2xl p-5 sm:p-6">
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div className="space-y-1">
              <div className="flex items-center gap-2 text-sm font-semibold text-[#141518]">
                <Zap className="h-4 w-4 text-[#0F5C4D]" strokeWidth={1.75} />
                <span>Solana Actions (Blink) Endpoint</span>
              </div>
              <p className="max-w-xl text-xs leading-relaxed text-[#575A63]">
                Wrapped also exposes a standard Solana Action endpoint so Blink-compatible wallets
                and feeds can preview CoinGecko-verified swap details and request a signable Jupiter
                Swap V2 transaction directly.
              </p>
            </div>

            <Link
              href="/token/JUPyiwrYJFskUPiHa7hkeR8VUtAeFoSYbKedZNsDvCN"
              className="inline-flex items-center gap-1 text-xs font-semibold text-[#0F5C4D] hover:underline"
            >
              <span>Check a token on the web</span>
              <ArrowRight className="h-3.5 w-3.5" strokeWidth={1.75} />
            </Link>
          </div>

          <div className="mt-4 flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[#E7E5DE] bg-[#F8F7F4] px-3.5 py-2.5">
            <code className="truncate font-mono text-xs text-[#141518]">{blinkUrl}</code>
            <CopyButton value={blinkUrl} label="Copy Blink URL" />
          </div>
        </section>
      </div>
    </AppShell>
  );
}
