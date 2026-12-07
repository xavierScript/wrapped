"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { ArrowRight, Banknote, ShieldCheck } from "lucide-react";
import { useConnectedWallet } from "@solana/kit-plugin-wallet/react";
import { solanaClient } from "@/app/providers";
import { AppShell } from "@/components/AppShell";
import { apiFetch } from "@/lib/api";

const CURRENCIES = [
  { code: "USD", symbol: "$", label: "US Dollar" },
  { code: "EUR", symbol: "€", label: "Euro" },
  { code: "GBP", symbol: "£", label: "British Pound" },
  { code: "NGN", symbol: "₦", label: "Nigerian Naira" },
  { code: "CAD", symbol: "CA$", label: "Canadian Dollar" },
  { code: "AUD", symbol: "A$", label: "Australian Dollar" },
  { code: "MYR", symbol: "RM", label: "Malaysian Ringgit" },
  { code: "PHP", symbol: "₱", label: "Philippine Peso" },
];

const DEMO_RECIPIENT = "vines1vzrYbzLMRdu58ou5XTby4qAqVRLmqo36NKPTg";

export default function PayCreatePage() {
  const router = useRouter();
  const connected = useConnectedWallet(solanaClient);

  const [currency, setCurrency] = useState("EUR");
  const [amount, setAmount] = useState("25");
  const [recipient, setRecipient] = useState("");
  const [memo, setMemo] = useState("Dinner split");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (connected && !recipient) {
      setRecipient(String(connected.account.address));
    }
  }, [connected, recipient]);

  async function handleCreate(e: React.FormEvent) {
    e.preventDefault();
    setSubmitting(true);
    setError(null);
    try {
      const res = await apiFetch<{ paymentId: string }>("/api/pay/request", {
        method: "POST",
        body: JSON.stringify({
          fiatAmount: Number(amount),
          fiatCurrency: currency,
          recipientWallet: recipient.trim(),
          memo: memo.trim() || undefined,
        }),
      });
      router.push(`/pay/${res.paymentId}`);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not create payment link");
      setSubmitting(false);
    }
  }

  const activeCurrency = CURRENCIES.find((c) => c.code === currency) ?? CURRENCIES[0]!;

  return (
    <AppShell>
      <div className="mx-auto max-w-2xl space-y-8">
        <div>
          <h1 className="text-2xl font-bold tracking-[-0.025em] text-[#141518] sm:text-3xl">
            Price in local currency, get paid from any Solana token
          </h1>
          <p className="mt-2 text-sm leading-relaxed text-[#575A63]">
            Create a shareable Solana payment link priced in NGN, EUR, GBP, USD, CAD, AUD, MYR, or
            PHP. Friends can pay with SOL, USDC, JUP, BONK, or WIF — Wrapped uses the same live
            CoinGecko pool liquidity check behind our token safety reports so payers can simulate
            for $0 before signing.
          </p>
        </div>

        <form onSubmit={handleCreate} className="surface-elevated space-y-5 rounded-2xl p-6">
          {/* Currency & Amount */}
          <div className="grid gap-4 sm:grid-cols-12">
            <div className="sm:col-span-5">
              <label
                htmlFor="pay-currency"
                className="block text-xs font-semibold text-[#141518]"
              >
                Local Currency
              </label>
              <select
                id="pay-currency"
                value={currency}
                onChange={(e) => setCurrency(e.target.value)}
                className="mt-1.5 w-full rounded-xl border border-[#E7E5DE] bg-[#F8F7F4] px-3.5 py-2.5 text-sm font-medium text-[#141518] focus:border-[#0F5C4D] focus:bg-white focus:outline-none"
              >
                {CURRENCIES.map((c) => (
                  <option key={c.code} value={c.code}>
                    {c.code} ({c.symbol}) — {c.label}
                  </option>
                ))}
              </select>
            </div>

            <div className="sm:col-span-7">
              <label htmlFor="pay-amount" className="block text-xs font-semibold text-[#141518]">
                Amount ({currency})
              </label>
              <div className="mt-1.5 flex items-center rounded-xl border border-[#E7E5DE] bg-[#F8F7F4] px-3.5 py-2.5 focus-within:border-[#0F5C4D] focus-within:bg-white">
                <span className="mr-2 font-mono text-sm font-semibold text-[#575A63]">
                  {activeCurrency.symbol}
                </span>
                <input
                  id="pay-amount"
                  type="number"
                  step="any"
                  min="0.01"
                  required
                  value={amount}
                  onChange={(e) => setAmount(e.target.value)}
                  className="w-full bg-transparent font-mono text-base font-bold text-[#141518] tabular-nums focus:outline-none"
                />
              </div>
            </div>
          </div>

          {/* Recipient Wallet */}
          <div>
            <div className="flex items-center justify-between">
              <label
                htmlFor="pay-recipient"
                className="block text-xs font-semibold text-[#141518]"
              >
                Recipient Solana Wallet (receives USDC)
              </label>
              {!recipient && (
                <button
                  type="button"
                  onClick={() => setRecipient(DEMO_RECIPIENT)}
                  className="text-xs font-medium text-[#0F5C4D] hover:underline"
                >
                  Use demo wallet
                </button>
              )}
            </div>
            <input
              id="pay-recipient"
              type="text"
              required
              value={recipient}
              onChange={(e) => setRecipient(e.target.value)}
              placeholder="Paste recipient Solana address…"
              className="mt-1.5 w-full rounded-xl border border-[#E7E5DE] bg-[#F8F7F4] px-3.5 py-2.5 font-mono text-xs text-[#141518] placeholder:font-sans placeholder:text-sm placeholder:text-[#878A94] focus:border-[#0F5C4D] focus:bg-white focus:outline-none"
            />
          </div>

          {/* Optional Memo */}
          <div>
            <label htmlFor="pay-memo" className="block text-xs font-semibold text-[#141518]">
              Note / Reference (optional)
            </label>
            <input
              id="pay-memo"
              type="text"
              maxLength={120}
              value={memo}
              onChange={(e) => setMemo(e.target.value)}
              placeholder="e.g. Dinner split, invoice #14…"
              className="mt-1.5 w-full rounded-xl border border-[#E7E5DE] bg-[#F8F7F4] px-3.5 py-2.5 text-sm text-[#141518] placeholder:text-[#878A94] focus:border-[#0F5C4D] focus:bg-white focus:outline-none"
            />
          </div>

          {error && (
            <div className="rounded-xl border border-[#FECACA] bg-[#FEE2E2]/70 p-3 text-xs text-[#991B1B]">
              {error}
            </div>
          )}

          <button
            type="submit"
            disabled={submitting}
            className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-[#0F5C4D] px-5 py-3 text-sm font-semibold text-white transition hover:bg-[#0B463B] disabled:opacity-50"
          >
            <Banknote className="h-4 w-4" strokeWidth={1.75} />
            <span>{submitting ? "Quoting live CoinGecko rate…" : "Create Payment Link"}</span>
            <ArrowRight className="h-4 w-4" strokeWidth={1.75} />
          </button>

          <p className="flex items-center justify-center gap-1.5 text-[11px] text-[#878A94]">
            <ShieldCheck className="h-3.5 w-3.5 text-[#0F5C4D]" strokeWidth={1.6} />
            <span>
              Tip: You can also run{" "}
              <code className="font-mono text-[#575A63]">/pay 25000 NGN &lt;wallet&gt;</code>{" "}
              directly in Telegram.
            </span>
          </p>
        </form>
      </div>
    </AppShell>
  );
}
