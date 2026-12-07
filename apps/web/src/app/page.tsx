"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import {
  ArrowRight,
  ArrowUpRight,
  ClipboardPaste,
  MessageCircle,
  Search,
  ShieldCheck,
  UserPlus,
} from "lucide-react";
import { AppShell } from "@/components/AppShell";
import { CapabilityShowcase } from "@/components/CapabilityShowcase";
import { SolanaRadar } from "@/components/SolanaRadar";
import { useBotHealth } from "@/hooks/useBotHealth";

const POPULAR_TOKENS = [
  { symbol: "JUP", name: "Jupiter", address: "JUPyiwrYJFskUPiHa7hkeR8VUtAeFoSYbKedZNsDvCN" },
  { symbol: "BONK", name: "Bonk", address: "DezXAZ8z7PnrnRJjz3wXBoRgixCa6xjnB7YaB1pPB263" },
  { symbol: "WIF", name: "dogwifhat", address: "EKpQGSJtjMFqKZ9KQanSqYXRcF8fBopzLHYxdM65zcjm" },
  { symbol: "PYTH", name: "Pyth", address: "HZ1JovNiVvGrGNiiYvEozEVgZ58xaU3RKwX8eACQBCt3" },
];

const SOLANA_MINT_RE = /^[1-9A-HJ-NP-Za-km-z]{32,44}$/;

export default function HomePage() {
  const router = useRouter();
  const { isOnline, botUsername, telegramDmUrl, telegramGroupUrl } = useBotHealth();
  const [address, setAddress] = useState("");
  const [validationError, setValidationError] = useState<string | null>(null);

  function handleInspect(e: React.FormEvent) {
    e.preventDefault();
    const cleaned = address.trim();
    if (!cleaned) {
      setValidationError("Paste a Solana token mint address to inspect.");
      return;
    }
    if (!SOLANA_MINT_RE.test(cleaned)) {
      setValidationError(
        "That doesn't look like a Solana mint address (expected 32–44 base58 characters).",
      );
      return;
    }
    setValidationError(null);
    router.push(`/token/${encodeURIComponent(cleaned)}`);
  }

  async function handlePaste() {
    try {
      const text = (await navigator.clipboard.readText()).trim();
      if (text) {
        setAddress(text);
        setValidationError(null);
      }
    } catch {
      // Clipboard permission denied
    }
  }

  return (
    <AppShell>
      <div className="space-y-20">
        {/* 1. Asymmetric Editorial Hero */}
        <section className="grid items-center gap-10 pt-2 lg:grid-cols-12 lg:gap-12">
          {/* Left: Consumer Utility Entry */}
          <div className="lg:col-span-7">
            <div className="mb-4 inline-flex items-center gap-2 rounded-full border border-[#E7E5DE] bg-white px-3 py-1 text-xs font-medium text-[#575A63] shadow-[0_1px_2px_rgba(20,21,24,0.03)]">
              <span className="relative flex h-2 w-2">
                <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-[#0F5C4D]/50" />
                <span className="relative inline-flex h-2 w-2 rounded-full bg-[#0F5C4D]" />
              </span>
              <span className="font-semibold text-[#141518]">Live on Solana Mainnet</span>
              <span className="text-[#D6D3C9]">·</span>
              <span>CoinGecko Pro + Jupiter V2</span>
            </div>
            <h1 className="text-3xl font-bold tracking-[-0.03em] text-[#141518] sm:text-[42px] sm:leading-[1.12]">
              Check before you buy. Swap and pay safely on Solana.
            </h1>
            <div className="mt-4 max-w-xl space-y-2.5 text-[15px] leading-relaxed text-[#575A63]">
              <p>
                <strong className="text-[#141518]">In Telegram:</strong> Paste a Solana token
                address, send a voice note asking about a token, or forward a chart screenshot.
                Wrapped replies with live CoinGecko market and holder checks, remembers what your
                group looked at before, alerts you if pool liquidity drops, and builds weekly{" "}
                <code className="font-mono text-xs text-[#141518]">/wrapped</code> recap cards.
              </p>
              <p>
                <strong className="text-[#141518]">Here on the web:</strong> Explore live Solana
                pools and full token charts, verify liquidity with a live $100 buy-then-sell exit
                test, inspect any wallet’s PnL, create multi-currency payment links, or simulate and
                sign swaps directly with your own wallet.
              </p>
            </div>

            {/* Elevated Address Search Bar */}
            <form onSubmit={handleInspect} className="mt-7">
              <div className="surface-elevated flex flex-col gap-2 rounded-2xl p-2 sm:flex-row sm:items-center">
                <div className="flex flex-1 items-center gap-2.5 px-3 py-1.5">
                  <Search className="h-4 w-4 shrink-0 text-[#878A94]" strokeWidth={1.6} />
                  <input
                    type="text"
                    value={address}
                    onChange={(e) => {
                      setAddress(e.target.value);
                      if (validationError) setValidationError(null);
                    }}
                    placeholder="Paste any Solana token address…"
                    aria-label="Solana token mint address"
                    className="w-full bg-transparent font-mono text-xs text-[#141518] placeholder:font-sans placeholder:text-sm placeholder:text-[#878A94] focus:outline-none"
                  />
                  <button
                    type="button"
                    onClick={() => void handlePaste()}
                    className="inline-flex shrink-0 items-center gap-1 rounded-md border border-[#E7E5DE] bg-[#F8F7F4] px-2 py-1 text-[11px] font-medium text-[#575A63] transition hover:border-[#D6D3C9] hover:text-[#141518]"
                    title="Paste from clipboard"
                  >
                    <ClipboardPaste className="h-3 w-3" strokeWidth={1.6} />
                    <span>Paste</span>
                  </button>
                </div>
                <button
                  type="submit"
                  className="inline-flex items-center justify-center gap-2 rounded-xl bg-[#0F5C4D] px-5 py-3 text-sm font-semibold text-white transition hover:bg-[#0B463B]"
                >
                  <span>Check Token</span>
                  <ArrowRight className="h-4 w-4" strokeWidth={1.75} />
                </button>
              </div>
              {validationError && (
                <p className="mt-2 px-1 text-xs font-medium text-[#991B1B]">{validationError}</p>
              )}
            </form>

            {/* Popular Tokens Strip */}
            <div className="mt-4 flex flex-wrap items-center gap-2 text-xs">
              <span className="font-medium text-[#878A94]">Popular on Solana:</span>
              {POPULAR_TOKENS.map((token) => (
                <Link
                  key={token.symbol}
                  href={`/token/${token.address}`}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-[#E7E5DE] bg-white px-2.5 py-1.5 font-medium text-[#141518] transition hover:border-[#0F5C4D]/40 hover:bg-[#EBF5F2]/50 hover:text-[#0F5C4D]"
                >
                  <span className="font-mono text-[11px] font-semibold">{token.symbol}</span>
                  <span className="text-[#878A94]">{token.name}</span>
                </Link>
              ))}
            </div>

            {/* Direct Telegram Entry Actions */}
            <div className="mt-6 flex flex-wrap items-center gap-3 border-t border-[#E7E5DE] pt-5">
              {telegramGroupUrl ? (
                <a
                  href={telegramGroupUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-2 rounded-xl border border-[#0F5C4D]/25 bg-[#EBF5F2] px-4 py-2.5 text-xs font-semibold text-[#0F5C4D] transition hover:bg-[#0F5C4D] hover:text-white"
                >
                  <UserPlus className="h-3.5 w-3.5" strokeWidth={1.75} />
                  <span>Add Wrapped to Telegram</span>
                  <ArrowUpRight className="h-3.5 w-3.5" strokeWidth={1.75} />
                </a>
              ) : null}

              <Link
                href="/telegram"
                className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#575A63] transition hover:text-[#141518]"
              >
                <MessageCircle className="h-3.5 w-3.5 text-[#0F5C4D]" strokeWidth={1.6} />
                <span>
                  {botUsername ? `How @${botUsername} works in Telegram` : "How Telegram setup works"}
                </span>
                <ArrowRight className="h-3.5 w-3.5" strokeWidth={1.6} />
              </Link>
            </div>
          </div>

          {/* Right: Realistic Telegram-to-Solana Conversation Preview */}
          <div className="lg:col-span-5">
            <div className="surface-elevated overflow-hidden rounded-2xl">
              <div className="flex items-center justify-between border-b border-[#E7E5DE] bg-[#F1EFEA]/70 px-4 py-3">
                <div>
                  <p className="text-xs font-semibold text-[#141518]">Solana Friends · Group Chat</p>
                  <p className="text-[11px] text-[#878A94]">
                    {botUsername ? `@${botUsername}` : "Wrapped"} listening passively
                  </p>
                </div>
                <span className="inline-flex items-center gap-1 rounded-full border border-[#BBF7D0] bg-[#ECFDF3] px-2 py-0.5 text-[10px] font-semibold text-[#166534]">
                  <span className="h-1.5 w-1.5 rounded-full bg-[#166534]" />
                  {isOnline ? "Online" : "Live"}
                </span>
              </div>

              <div className="space-y-3.5 bg-[#FAF9F6] p-4">
                <div className="ml-auto max-w-[85%] rounded-2xl rounded-tr-sm border border-[#E7E5DE] bg-white px-3.5 py-2.5 shadow-[0_1px_2px_rgba(20,21,24,0.03)]">
                  <p className="text-[11px] font-semibold text-[#575A63]">David</p>
                  <p className="mt-0.5 text-xs text-[#141518]">
                    Anyone checked this yet?{" "}
                    <span className="font-mono text-[11px] text-[#0F5C4D]">JUPyiw…NsDvCN</span>
                  </p>
                </div>

                <div className="max-w-[95%] rounded-2xl rounded-tl-sm border border-[#E7E5DE] bg-white p-3.5 shadow-[0_1px_2px_rgba(20,21,24,0.04)]">
                  <div className="flex items-center justify-between gap-2">
                    <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#141518]">
                      <ShieldCheck className="h-3.5 w-3.5 text-[#0F5C4D]" strokeWidth={1.75} />
                      Wrapped · Safety Check
                    </span>
                    <span className="rounded-full border border-[#BBF7D0] bg-[#ECFDF3] px-2 py-0.5 text-[10px] font-semibold text-[#166534] tabular-nums">
                      Low Risk · 15/100
                    </span>
                  </div>

                  <div className="mt-2.5 grid grid-cols-3 gap-2 rounded-lg bg-[#F8F7F4] p-2 text-[11px]">
                    <div>
                      <p className="text-[#878A94]">$100 Exit Test</p>
                      <p className="font-mono font-semibold text-[#166534] tabular-nums">~$99.92</p>
                    </div>
                    <div>
                      <p className="text-[#878A94]">Liquidity</p>
                      <p className="font-mono font-semibold text-[#141518] tabular-nums">$3.2M</p>
                    </div>
                    <div>
                      <p className="text-[#878A94]">Authorities</p>
                      <p className="font-semibold text-[#166534]">Revoked</p>
                    </div>
                  </div>

                  <p className="mt-2.5 text-xs leading-relaxed text-[#575A63]">
                    Passed live $100 buy-then-sell round-trip via Jupiter V2 (0.08% cost). Deep
                    Solana liquidity and revoked mint/freeze authorities.
                  </p>

                  <div className="mt-3 flex items-center justify-between border-t border-[#E7E5DE] pt-2.5">
                    <span className="text-[10px] text-[#878A94]">Data by CoinGecko</span>
                    <Link
                      href="/token/JUPyiwrYJFskUPiHa7hkeR8VUtAeFoSYbKedZNsDvCN"
                      className="inline-flex items-center gap-1 rounded-lg bg-[#0F5C4D] px-2.5 py-1.5 text-[11px] font-semibold text-white transition hover:bg-[#0B463B]"
                    >
                      <span>Open Safety Report</span>
                      <ArrowRight className="h-3 w-3" strokeWidth={1.75} />
                    </Link>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* 1.5 Live CoinGecko Megafilter Solana Radar */}
        <SolanaRadar />

        {/* 2. Interactive 6-Capability Walkthrough */}
        <CapabilityShowcase />

        {/* 3. Use Wrapped in Telegram in 30 Seconds */}
        <section className="border-t border-[#E7E5DE] pt-12">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div className="max-w-xl">
              <h2 className="text-2xl font-bold tracking-[-0.025em] text-[#141518]">
                Start using Wrapped in Telegram in 30 seconds
              </h2>
              <p className="mt-1.5 text-sm text-[#575A63]">
                Works in private DMs or any friend group. No account signup, no wallet connection
                required to investigate tokens.
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2.5">
              {telegramGroupUrl && (
                <a
                  href={telegramGroupUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1.5 rounded-xl bg-[#0F5C4D] px-4 py-2.5 text-xs font-semibold text-white transition hover:bg-[#0B463B]"
                >
                  <span>Add to Group</span>
                  <ArrowUpRight className="h-3.5 w-3.5" strokeWidth={1.75} />
                </a>
              )}
              {telegramDmUrl && (
                <a
                  href={telegramDmUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1.5 rounded-xl border border-[#E7E5DE] bg-white px-4 py-2.5 text-xs font-semibold text-[#141518] transition hover:border-[#D6D3C9] hover:bg-[#F8F7F4]"
                >
                  <span>Open Private Chat</span>
                  <ArrowUpRight className="h-3.5 w-3.5" strokeWidth={1.75} />
                </a>
              )}
              <Link
                href="/telegram"
                className="inline-flex items-center gap-1 rounded-xl px-3 py-2.5 text-xs font-semibold text-[#0F5C4D] hover:underline"
              >
                <span>Full setup &amp; commands</span>
                <ArrowRight className="h-3.5 w-3.5" strokeWidth={1.75} />
              </Link>
            </div>
          </div>

          <div className="mt-8 grid gap-8 md:grid-cols-3 md:gap-0 md:divide-x md:divide-[#E7E5DE]">
            <div className="md:pr-8">
              <p className="font-mono text-xs font-semibold text-[#0F5C4D]">01</p>
              <h3 className="mt-2 text-sm font-semibold text-[#141518]">
                Add Wrapped or start a DM
              </h3>
              <p className="mt-1.5 text-xs leading-relaxed text-[#575A63]">
                Open a direct message with Wrapped or add it to your group chat. It stays quiet
                during normal conversation and only chimes in when crypto tokens come up.
              </p>
            </div>

            <div className="md:px-8">
              <p className="font-mono text-xs font-semibold text-[#0F5C4D]">02</p>
              <h3 className="mt-2 text-sm font-semibold text-[#141518]">
                Paste an address, speak, or send a screenshot
              </h3>
              <p className="mt-1.5 text-xs leading-relaxed text-[#575A63]">
                Drop any Solana contract address, record a voice note asking a question, or forward
                a chart screenshot. Wrapped fetches live CoinGecko data and replies in plain
                English.
              </p>
            </div>

            <div className="md:pl-8">
              <p className="font-mono text-xs font-semibold text-[#0F5C4D]">03</p>
              <h3 className="mt-2 text-sm font-semibold text-[#141518]">
                Watch, compare, or review a swap safely
              </h3>
              <p className="mt-1.5 text-xs leading-relaxed text-[#575A63]">
                Tap inline buttons to watch liquidity live, compare against SOL, or open a
                non-custodial checkout link where you can dry-run a swap for $0 before signing.
              </p>
            </div>
          </div>
        </section>

        {/* 4. Built on Four Plain Rules (Trust & Grounding Ledger) */}
        <section className="border-t border-[#E7E5DE] pt-12">
          <h2 className="text-xl font-bold tracking-[-0.025em] text-[#141518]">
            Four plain rules Wrapped follows
          </h2>
          <div className="mt-6 grid gap-x-10 gap-y-6 sm:grid-cols-2">
            <div className="border-t border-[#E7E5DE] pt-4">
              <h3 className="text-sm font-semibold text-[#141518]">Real market numbers only</h3>
              <p className="mt-1 text-xs leading-relaxed text-[#575A63]">
                Every price, liquidity pool, top-holder share, and wallet PnL figure is fetched live
                from CoinGecko Pro. Wrapped never lets an AI guess or invent market statistics.
              </p>
            </div>

            <div className="border-t border-[#E7E5DE] pt-4">
              <h3 className="text-sm font-semibold text-[#141518]">You always hold your keys</h3>
              <p className="mt-1 text-xs leading-relaxed text-[#575A63]">
                Wrapped prepares Jupiter Swap V2 quotes and simulations, but it can never move your
                funds or sign transactions. Every swap is approved directly in Phantom or Solflare.
              </p>
            </div>

            <div className="border-t border-[#E7E5DE] pt-4">
              <h3 className="text-sm font-semibold text-[#141518]">
                Your group’s memory stays private
              </h3>
              <p className="mt-1 text-xs leading-relaxed text-[#575A63]">
                Saved token checks are strictly isolated per chat. Private messages never appear in
                groups, and anyone in a chat can pause or erase memory with{" "}
                <code className="font-mono text-[#141518]">/memory off</code> or{" "}
                <code className="font-mono text-[#141518]">/forget</code>.
              </p>
            </div>

            <div className="border-t border-[#E7E5DE] pt-4">
              <h3 className="text-sm font-semibold text-[#141518]">Honest skepticism by default</h3>
              <p className="mt-1 text-xs leading-relaxed text-[#575A63]">
                Every check includes a dedicated Skeptic counter-view that flags thin pools, young
                launches, active mint or freeze authorities, heavy sell pressure, and missing data.
              </p>
            </div>
          </div>
        </section>
      </div>
    </AppShell>
  );
}
