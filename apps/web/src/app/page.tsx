"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { ArrowRight, ClipboardPaste, Search, ShieldCheck } from "lucide-react";
import { AppShell } from "@/components/AppShell";

const POPULAR_TOKENS = [
  { symbol: "JUP", name: "Jupiter", address: "JUPyiwrYJFskUPiHa7hkeR8VUtAeFoSYbKedZNsDvCN" },
  { symbol: "BONK", name: "Bonk", address: "DezXAZ8z7PnrnRJjz3wXBoRgixCa6xjnB7YaB1pPB263" },
  { symbol: "WIF", name: "dogwifhat", address: "EKpQGSJtjMFqKZ9KQanSqYXRcF8fBopzLHYxdM65zcjm" },
  { symbol: "PYTH", name: "Pyth", address: "HZ1JovNiVvGrGNiiYvEozEVgZ58xaU3RKwX8eACQBCt3" },
];

const SOLANA_MINT_RE = /^[1-9A-HJ-NP-Za-km-z]{32,44}$/;

export default function HomePage() {
  const router = useRouter();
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
      <div className="space-y-16">
        {/* Asymmetric Editorial Hero */}
        <section className="grid items-center gap-10 pt-2 lg:grid-cols-12 lg:gap-12">
          {/* Left: Consumer Utility Entry */}
          <div className="lg:col-span-7">
            <h1 className="text-3xl font-bold tracking-[-0.03em] text-[#141518] sm:text-[42px] sm:leading-[1.12]">
              Know what you’re buying before you swap on Solana.
            </h1>
            <p className="mt-4 max-w-xl text-[15px] leading-relaxed text-[#575A63]">
              Wrapped checks pool liquidity, top-holder concentration, mint authorities, and live
              Jupiter routes right inside your Telegram chats — translated into plain English
              anyone can read in five seconds.
            </p>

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
                  <span>Inspect Token</span>
                  <ArrowRight className="h-4 w-4" strokeWidth={1.75} />
                </button>
              </div>
              {validationError && (
                <p className="mt-2 px-1 text-xs font-medium text-[#991B1B]">{validationError}</p>
              )}
            </form>

            {/* Popular Tokens Strip */}
            <div className="mt-5 flex flex-wrap items-center gap-2 text-xs">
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
          </div>

          {/* Right: Realistic Telegram-to-Solana Conversation Preview */}
          <div className="lg:col-span-5">
            <div className="surface-elevated overflow-hidden rounded-2xl">
              {/* Mock Group Chat Header */}
              <div className="flex items-center justify-between border-b border-[#E7E5DE] bg-[#F1EFEA]/70 px-4 py-3">
                <div>
                  <p className="text-xs font-semibold text-[#141518]">Solana Friends · Group Chat</p>
                  <p className="text-[11px] text-[#878A94]">Wrapped listening passively</p>
                </div>
                <span className="inline-flex items-center gap-1 rounded-full border border-[#BBF7D0] bg-[#ECFDF3] px-2 py-0.5 text-[10px] font-semibold text-[#166534]">
                  <span className="h-1.5 w-1.5 rounded-full bg-[#166534]" />
                  Live
                </span>
              </div>

              {/* Conversation Body */}
              <div className="space-y-3.5 bg-[#FAF9F6] p-4">
                {/* User Message */}
                <div className="ml-auto max-w-[85%] rounded-2xl rounded-tr-sm border border-[#E7E5DE] bg-white px-3.5 py-2.5 shadow-[0_1px_2px_rgba(20,21,24,0.03)]">
                  <p className="text-[11px] font-semibold text-[#575A63]">David</p>
                  <p className="mt-0.5 text-xs text-[#141518]">
                    Anyone checked this yet?{" "}
                    <span className="font-mono text-[11px] text-[#0F5C4D]">JUPyiw…NsDvCN</span>
                  </p>
                </div>

                {/* Wrapped Reply Card */}
                <div className="max-w-[95%] rounded-2xl rounded-tl-sm border border-[#E7E5DE] bg-white p-3.5 shadow-[0_1px_2px_rgba(20,21,24,0.04)]">
                  <div className="flex items-center justify-between gap-2">
                    <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#141518]">
                      <ShieldCheck className="h-3.5 w-3.5 text-[#0F5C4D]" strokeWidth={1.75} />
                      Wrapped · Pre-Swap Check
                    </span>
                    <span className="rounded-full border border-[#BBF7D0] bg-[#ECFDF3] px-2 py-0.5 text-[10px] font-semibold text-[#166534] tabular-nums">
                      Low Risk · 16/100
                    </span>
                  </div>

                  <div className="mt-2.5 grid grid-cols-3 gap-2 rounded-lg bg-[#F8F7F4] p-2 text-[11px]">
                    <div>
                      <p className="text-[#878A94]">Liquidity</p>
                      <p className="font-mono font-semibold text-[#141518] tabular-nums">$15.2M</p>
                    </div>
                    <div>
                      <p className="text-[#878A94]">Top 10</p>
                      <p className="font-mono font-semibold text-[#141518] tabular-nums">18.4%</p>
                    </div>
                    <div>
                      <p className="text-[#878A94]">Authorities</p>
                      <p className="font-semibold text-[#166534]">Revoked</p>
                    </div>
                  </div>

                  <p className="mt-2.5 text-xs leading-relaxed text-[#575A63]">
                    Deep Solana pool liquidity and revoked mint/freeze authorities. Broadly
                    distributed across holders.
                  </p>

                  <div className="mt-3 flex items-center justify-between border-t border-[#E7E5DE] pt-2.5">
                    <span className="text-[10px] text-[#878A94]">Data by CoinGecko</span>
                    <Link
                      href="/token/JUPyiwrYJFskUPiHa7hkeR8VUtAeFoSYbKedZNsDvCN"
                      className="inline-flex items-center gap-1 rounded-lg bg-[#0F5C4D] px-2.5 py-1.5 text-[11px] font-semibold text-white transition hover:bg-[#0B463B]"
                    >
                      <span>Open Dossier</span>
                      <ArrowRight className="h-3 w-3" strokeWidth={1.75} />
                    </Link>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Restrained Horizontal 3-Step Hairline Strip */}
        <section className="border-t border-[#E7E5DE] pt-10">
          <div className="grid gap-8 md:grid-cols-3 md:gap-0 md:divide-x md:divide-[#E7E5DE]">
            <div className="md:pr-8">
              <p className="font-mono text-xs font-semibold text-[#0F5C4D]">01</p>
              <h2 className="mt-2 text-sm font-semibold text-[#141518]">
                Paste in Telegram — or right here
              </h2>
              <p className="mt-1.5 text-xs leading-relaxed text-[#575A63]">
                Drop a Solana address, ask a question by voice note, or share a chart screenshot.
                Wrapped verifies live onchain facts directly from CoinGecko Pro.
              </p>
            </div>

            <div className="md:px-8">
              <p className="font-mono text-xs font-semibold text-[#0F5C4D]">02</p>
              <h2 className="mt-2 text-sm font-semibold text-[#141518]">
                Read the plain-English Skeptic Check
              </h2>
              <p className="mt-1.5 text-xs leading-relaxed text-[#575A63]">
                See liquidity depth, pool age, top-10 concentration, and sell pressure in seconds —
                plus what changed since your group last checked.
              </p>
            </div>

            <div className="md:pl-8">
              <p className="font-mono text-xs font-semibold text-[#0F5C4D]">03</p>
              <h2 className="mt-2 text-sm font-semibold text-[#141518]">
                Test swap or sign with your wallet
              </h2>
              <p className="mt-1.5 text-xs leading-relaxed text-[#575A63]">
                Run a zero-cost dry-run simulation on Jupiter Swap V2 first, or connect Phantom or
                Solflare to sign and execute non-custodially.
              </p>
            </div>
          </div>
        </section>
      </div>
    </AppShell>
  );
}
