"use client";

import { useState } from "react";
import Link from "next/link";
import {
  ArrowRight,
  ArrowRightLeft,
  Bell,
  History,
  Mic,
  Scale,
  ShieldCheck,
} from "lucide-react";

interface CapabilityItem {
  id: string;
  title: string;
  shortDesc: string;
  icon: typeof ShieldCheck;
  userSender: string;
  userMessage: string;
  userBadge?: string;
  botTitle: string;
  botStatus?: { label: string; tone: "green" | "amber" | "red" };
  botBody: string;
  botStats?: Array<{ label: string; value: string }>;
  botNote?: string;
  ctaLabel: string;
  ctaHref: string;
}

const CAPABILITIES: CapabilityItem[] = [
  {
    id: "preswap",
    title: "Pre-Swap Safety Checks",
    shortDesc: "Paste a Solana address and see risks in five seconds.",
    icon: ShieldCheck,
    userSender: "David · Group Chat",
    userMessage: "Anyone know if this is legit? 7xKX…9pQm",
    botTitle: "Pre-Swap Check · New Token",
    botStatus: { label: "High Risk · 68/100", tone: "red" },
    botBody:
      "Pool liquidity is thin ($14.2K) and top 10 wallets hold 58%. Wrapped tests buying $100 and selling it right back on Jupiter V2 — returning only ~$71 (29% loss) — and warns that the top holder owns 3.1× the whole liquidity pool.",
    botStats: [
      { label: "$100 Round-Trip", value: "~$71 back" },
      { label: "Whale vs. Pool", value: "3.1× pool" },
      { label: "Top 10 Share", value: "58.2%" },
    ],
    botNote: "Live forward + reverse Jupiter quotes catch exit traps and hidden sell taxes automatically.",
    ctaLabel: "Try a live safety report",
    ctaHref: "/token/JUPyiwrYJFskUPiHa7hkeR8VUtAeFoSYbKedZNsDvCN",
  },
  {
    id: "multimodal",
    title: "Voice Notes & Screenshots",
    shortDesc: "Speak naturally or share a chart picture someone sent you.",
    icon: Mic,
    userSender: "Maya · Voice Note (0:06)",
    userBadge: "Voice / Image",
    userMessage: "“Hey Wrapped, compare JUP and BONK — which one has deeper liquidity right now?”",
    botTitle: "Verified Live Answer",
    botStatus: { label: "CoinGecko Live", tone: "green" },
    botBody:
      "JUP currently holds deeper Solana pool liquidity than BONK and carries a lower automated risk score. When you send a chart screenshot, Wrapped ignores numbers in the image and pulls live CoinGecko data instead.",
    botNote: "Works with Telegram voice notes (.ogg) and token/chart screenshots.",
    ctaLabel: "See how to use it in Telegram",
    ctaHref: "/telegram",
  },
  {
    id: "memory",
    title: "Group Memory & /wrapped Cards",
    shortDesc: "Tracks what changed and generates backtested weekly PNG cards.",
    icon: History,
    userSender: "Alex · Group Chat",
    userMessage: "/wrapped",
    botTitle: "Your Group’s Week — Wrapped (PNG Card)",
    botStatus: { label: "2 Rugs Dodged", tone: "green" },
    botBody:
      "Your group checked 11 tokens this week. Wrapped flagged 2 high-risk launches that later dropped 60%+, and your best spot was JUP (+14.2% since first checked). Shareable PNG card delivered right in chat.",
    botStats: [
      { label: "Tokens Checked", value: "11" },
      { label: "Rugs Dodged", value: "2" },
      { label: "Top Call", value: "JUP +14.2%" },
    ],
    botNote: "Memory stays strictly inside your chat — type /memory off or /forget anytime.",
    ctaLabel: "Read privacy & memory commands",
    ctaHref: "/telegram#commands",
  },
  {
    id: "alerts",
    title: "Live Liquidity & Price Alerts",
    shortDesc: "Get a heads-up when watched pool liquidity drops or price swings.",
    icon: Bell,
    userSender: "Wrapped · Proactive Watchlist Alert",
    userBadge: "Live Stream",
    userMessage: "/watch BONK  →  Watching live via CoinGecko WebSocket",
    botTitle: "Liquidity Drop Alert · Example",
    botStatus: { label: "Liquidity -18%", tone: "amber" },
    botBody:
      "Tracked Solana pool liquidity dropped 18.4% from your group's baseline. Thinner liquidity increases slippage and makes exiting harder. Tap Check Now to inspect top holders and recent sells.",
    botStats: [
      { label: "Trigger", value: "≥15% Liq Drop" },
      { label: "Price Move", value: "±10% Alert" },
      { label: "Cooldown", value: "30 min" },
    ],
    botNote: "Manage watches anytime with /watch, /watchlist, and /unwatch.",
    ctaLabel: "View Telegram alert commands",
    ctaHref: "/telegram#commands",
  },
  {
    id: "compare-wallet",
    title: "Compare Tokens & Wallet PnL",
    shortDesc: "Compare two tokens side-by-side or inspect any Solana wallet.",
    icon: Scale,
    userSender: "Sam · Direct Message",
    userMessage: "/wallet vines1…NKPTg",
    botTitle: "Solana Wallet Overview",
    botStatus: { label: "Live Balances & PnL", tone: "green" },
    botBody:
      "See estimated holdings, realized gains, unrealized PnL, and win rate for your own wallet or any public Solana address — plus run /compare JUP WIF right inside chat.",
    botStats: [
      { label: "Holdings", value: "Live USD" },
      { label: "Realized", value: "Tracked" },
      { label: "Unrealized", value: "Tracked" },
    ],
    botNote: "Click any Solana holding in the web app to open its full safety report.",
    ctaLabel: "Check a Solana wallet now",
    ctaHref: "/wallet",
  },
  {
    id: "swaps",
    title: "Act Safely: Swaps & /pay Links",
    shortDesc: "Simulate any swap for $0, or request payment in NGN/EUR/GBP/USD payable in any token.",
    icon: ArrowRightLeft,
    userSender: "David · Group Chat",
    userMessage: "/pay 25000 NGN vines1…NKPTg Dinner split",
    botTitle: "Wrapped Payment Request · ₦25,000 (≈ 16.50 USDC)",
    botStatus: { label: "Any Solana Token", tone: "green" },
    botBody:
      "Once you've checked a token, act safely from the same chat. Open the web app or Telegram Mini App to simulate any swap for $0 and sign in Phantom or Solflare — or create a local-currency payment link that verifies liquidity before your friend pays.",
    botStats: [
      { label: "Local Fiat", value: "8 Currencies" },
      { label: "Pre-Sign Check", value: "$0 Simulation" },
      { label: "Signing", value: "Your Wallet" },
    ],
    botNote: "Wrapped never holds your keys — works for both swaps and multi-currency payments.",
    ctaLabel: "Create a multi-currency payment link",
    ctaHref: "/pay",
  },
];

function toneClasses(tone: "green" | "amber" | "red") {
  if (tone === "green") return "border-[#BBF7D0] bg-[#ECFDF3] text-[#166534]";
  if (tone === "amber") return "border-[#FDE68A] bg-[#FEF9C3] text-[#92400E]";
  return "border-[#FECACA] bg-[#FEE2E2] text-[#991B1B]";
}

export function CapabilityShowcase() {
  const [activeId, setActiveId] = useState<string>(CAPABILITIES[0]!.id);
  const current = CAPABILITIES.find((c) => c.id === activeId) ?? CAPABILITIES[0]!;

  return (
    <section className="space-y-6">
      <div className="max-w-2xl">
        <h2 className="text-2xl font-bold tracking-[-0.025em] text-[#141518]">
          One flow across Telegram &amp; the web
        </h2>
        <p className="mt-1.5 text-sm leading-relaxed text-[#575A63]">
          Check a token in chat, verify exitability with a live $100 test, track changes over time,
          and act safely on the web whenever you're ready to swap or pay.
        </p>
      </div>

      <div className="surface-card overflow-hidden rounded-2xl">
        <div className="grid lg:grid-cols-12">
          {/* Left Rail: 6 Clean Selectable Rows */}
          <div
            role="tablist"
            aria-label="Wrapped capabilities"
            className="divide-y divide-[#E7E5DE] border-b border-[#E7E5DE] lg:col-span-5 lg:border-b-0 lg:border-r"
          >
            {CAPABILITIES.map((item) => {
              const Icon = item.icon;
              const isSelected = item.id === current.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  role="tab"
                  aria-selected={isSelected}
                  onClick={() => setActiveId(item.id)}
                  className={`flex w-full items-start gap-3.5 px-5 py-4 text-left transition ${
                    isSelected
                      ? "bg-[#EBF5F2]/70 text-[#141518]"
                      : "bg-white text-[#575A63] hover:bg-[#FAF9F6]"
                  }`}
                >
                  <span
                    className={`mt-0.5 inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border ${
                      isSelected
                        ? "border-[#0F5C4D]/25 bg-white text-[#0F5C4D]"
                        : "border-[#E7E5DE] bg-[#F8F7F4] text-[#575A63]"
                    }`}
                  >
                    <Icon className="h-4 w-4" strokeWidth={1.6} />
                  </span>
                  <div className="min-w-0 flex-1">
                    <p
                      className={`text-sm font-semibold ${
                        isSelected ? "text-[#0F5C4D]" : "text-[#141518]"
                      }`}
                    >
                      {item.title}
                    </p>
                    <p className="mt-0.5 text-xs leading-relaxed text-[#575A63]">
                      {item.shortDesc}
                    </p>
                  </div>
                </button>
              );
            })}
          </div>

          {/* Right Pane: Realistic Telegram Preview + Action */}
          <div className="flex flex-col justify-between bg-[#FAF9F6] p-5 sm:p-7 lg:col-span-7">
            <div className="space-y-4">
              {/* Incoming Message */}
              <div className="ml-auto max-w-[90%] rounded-2xl rounded-tr-sm border border-[#E7E5DE] bg-white px-4 py-3 shadow-[0_1px_2px_rgba(20,21,24,0.03)]">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[11px] font-semibold text-[#575A63]">
                    {current.userSender}
                  </span>
                  {current.userBadge && (
                    <span className="rounded bg-[#F1EFEA] px-1.5 py-0.5 text-[10px] font-medium text-[#575A63]">
                      {current.userBadge}
                    </span>
                  )}
                </div>
                <p className="mt-1 text-xs leading-relaxed text-[#141518] sm:text-sm">
                  {current.userMessage}
                </p>
              </div>

              {/* Wrapped Response */}
              <div className="max-w-[96%] rounded-2xl rounded-tl-sm border border-[#E7E5DE] bg-white p-4 shadow-[0_1px_2px_rgba(20,21,24,0.04)] sm:p-5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="text-xs font-bold text-[#141518] sm:text-sm">
                    {current.botTitle}
                  </span>
                  {current.botStatus && (
                    <span
                      className={`rounded-full border px-2.5 py-0.5 text-[11px] font-semibold tabular-nums ${toneClasses(current.botStatus.tone)}`}
                    >
                      {current.botStatus.label}
                    </span>
                  )}
                </div>

                {current.botStats && (
                  <div className="mt-3 grid grid-cols-3 gap-2 rounded-xl bg-[#F8F7F4] p-2.5">
                    {current.botStats.map((stat) => (
                      <div key={stat.label}>
                        <p className="text-[10px] text-[#878A94]">{stat.label}</p>
                        <p className="mt-0.5 font-mono text-xs font-semibold text-[#141518] tabular-nums">
                          {stat.value}
                        </p>
                      </div>
                    ))}
                  </div>
                )}

                <p className="mt-3 text-xs leading-relaxed text-[#575A63] sm:text-sm">
                  {current.botBody}
                </p>

                <div className="mt-3.5 flex items-center justify-between border-t border-[#F1EFEA] pt-2.5 text-[11px] text-[#878A94]">
                  <span>Data by CoinGecko</span>
                  <span>Illustrative preview</span>
                </div>
              </div>
            </div>

            <div className="mt-6 flex flex-wrap items-center justify-between gap-3 border-t border-[#E7E5DE] pt-4">
              <p className="text-xs text-[#575A63]">{current.botNote}</p>
              <Link
                href={current.ctaHref}
                className="inline-flex shrink-0 items-center gap-1.5 text-xs font-semibold text-[#0F5C4D] transition hover:text-[#0B463B]"
              >
                <span>{current.ctaLabel}</span>
                <ArrowRight className="h-3.5 w-3.5" strokeWidth={1.75} />
              </Link>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
