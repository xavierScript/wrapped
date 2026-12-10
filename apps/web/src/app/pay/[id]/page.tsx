"use client";

import { useCallback, useEffect, useState } from "react";
import { useParams } from "next/navigation";
import Link from "next/link";
import {
  ArrowLeft,
  ArrowUpRight,
  CheckCircle2,
  ChevronDown,
  FlaskConical,
  Lock,
  Send,
  ShieldAlert,
  ShieldCheck,
} from "lucide-react";
import {
  getBase64Decoder,
  getBase64Encoder,
  getTransactionDecoder,
  getTransactionEncoder,
  isTransactionModifyingSigner,
  isTransactionPartialSigner,
} from "@solana/kit";
import { useConnectedWallet } from "@solana/kit-plugin-wallet/react";
import { solanaClient } from "@/app/providers";
import { AppShell } from "@/components/AppShell";
import { CopyButton } from "@/components/CopyButton";
import { apiFetch } from "@/lib/api";

interface PaymentRecord {
  id: string;
  recipientWallet: string;
  fiatCurrency: string;
  fiatAmount: number;
  usdcAmount: number;
  fiatPerUsdcRate: number;
  memo: string | null;
  status: string;
  txSignature: string | null;
}

interface SupportedToken {
  symbol: string;
  name: string;
  mint: string;
  decimals: number;
}

interface PaymentLoadResponse {
  payment: PaymentRecord;
  isExpired: boolean;
  supportedTokens: SupportedToken[];
}

interface AnyTokenQuote {
  payTokenSymbol: string;
  payTokenMint: string;
  payAmountUi: number;
  targetUsdcAmount: number;
  estimatedUsdcOutput: number;
  directUsdcTransfer: boolean;
  liquidityUsd: number | null;
  liquiditySufficient: boolean;
  liquidityNote: string;
  priceImpactPct: number | null;
  router: string | null;
  requestId: string | null;
  transaction: string | null;
  errorMessage?: string | null;
  solanaPayUri: string;
}

const FIAT_SYMBOLS: Record<string, string> = {
  USD: "$",
  EUR: "€",
  GBP: "£",
  NGN: "₦",
  CAD: "CA$",
  AUD: "A$",
  MYR: "RM",
  PHP: "₱",
};

function fmtFiat(amt: number, currency: string) {
  const sym = FIAT_SYMBOLS[currency.toUpperCase()] ?? `${currency} `;
  return `${sym}${amt.toLocaleString("en-US", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;
}

export default function PayCheckoutPage() {
  const params = useParams<{ id: string }>();
  const paymentId = params?.id;
  const connected = useConnectedWallet(solanaClient);

  const [data, setData] = useState<PaymentLoadResponse | null>(null);
  const [selectedMint, setSelectedMint] = useState<string>("");
  const [quote, setQuote] = useState<AnyTokenQuote | null>(null);
  const [simResult, setSimResult] = useState<{
    succeeded: boolean;
    unitsConsumed: number | null;
    logs: string[];
  } | null>(null);

  const [loading, setLoading] = useState(true);
  const [quoting, setQuoting] = useState(false);
  const [simulating, setSimulating] = useState(false);
  const [executing, setExecuting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [receipt, setReceipt] = useState<{ signature?: string; solscanUrl?: string | null } | null>(
    null,
  );
  const [shareUrl, setShareUrl] = useState("");

  useEffect(() => {
    if (typeof window !== "undefined") {
      setShareUrl(window.location.href);
    }
  }, [paymentId]);

  const fetchQuote = useCallback(
    async (id: string, mint: string, simulate = false) => {
      if (simulate) setSimulating(true);
      else setQuoting(true);
      setError(null);
      try {
        const res = await apiFetch<{
          quote: AnyTokenQuote;
          rpcSimulation: {
            succeeded: boolean;
            unitsConsumed: number | null;
            logs: string[];
          } | null;
        }>(`/api/pay/${encodeURIComponent(id)}/quote`, {
          method: "POST",
          body: JSON.stringify({
            payTokenMint: mint,
            taker: connected ? String(connected.account.address) : undefined,
            simulate,
          }),
        });
        setQuote(res.quote);
        if (simulate) {
          setSimResult(
            res.rpcSimulation ?? {
              succeeded: true,
              unitsConsumed: null,
              logs: [],
            },
          );
        } else {
          setSimResult(null);
        }
      } catch (err) {
        setError(err instanceof Error ? err.message : "Could not quote selected token");
      } finally {
        setQuoting(false);
        setSimulating(false);
      }
    },
    [connected],
  );

  useEffect(() => {
    if (!paymentId) return;
    let active = true;
    setLoading(true);
    apiFetch<PaymentLoadResponse>(`/api/pay/${encodeURIComponent(paymentId)}`)
      .then((res) => {
        if (!active) return;
        setData(res);
        const firstMint = res.supportedTokens[0]?.mint ?? "";
        setSelectedMint(firstMint);
        if (firstMint) {
          return fetchQuote(paymentId, firstMint, false);
        }
      })
      .catch((err) => {
        if (active) setError(err instanceof Error ? err.message : "Payment request not found");
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [paymentId, fetchQuote]);

  async function handleSelectToken(mint: string) {
    setSelectedMint(mint);
    if (paymentId) {
      await fetchQuote(paymentId, mint, false);
    }
  }

  async function handleSignAndPay() {
    if (!paymentId || !connected?.signer || !selectedMint) {
      setError("Connect your Solana wallet first.");
      return;
    }

    setExecuting(true);
    setError(null);
    try {
      const fresh = await apiFetch<{ quote: AnyTokenQuote }>(
        `/api/pay/${encodeURIComponent(paymentId)}/quote`,
        {
          method: "POST",
          body: JSON.stringify({
            payTokenMint: selectedMint,
            taker: String(connected.account.address),
          }),
        },
      );

      if (fresh.quote.directUsdcTransfer) {
        window.location.href = fresh.quote.solanaPayUri;
        return;
      }

      const txBase64 = fresh.quote.transaction;
      if (!txBase64 || !fresh.quote.requestId) {
        throw new Error(
          fresh.quote.errorMessage
            ? `Jupiter could not build this swap: ${fresh.quote.errorMessage}`
            : "Could not build a signable Jupiter swap transaction for this wallet (check that your wallet holds enough balance and the payment is at least ~$0.50).",
        );
      }

      const txBytes = getBase64Encoder().encode(txBase64);
      const tx = getTransactionDecoder().decode(txBytes);
      const signer = connected.signer;
      let signedBase64: string;

      if (isTransactionModifyingSigner(signer)) {
        type SignableTx = Parameters<typeof signer.modifyAndSignTransactions>[0][number];
        const [signedTx] = await signer.modifyAndSignTransactions([tx as unknown as SignableTx]);
        if (!signedTx) throw new Error("Wallet did not return a signed transaction.");
        signedBase64 = getBase64Decoder().decode(getTransactionEncoder().encode(signedTx));
      } else if (isTransactionPartialSigner(signer)) {
        type SignableTx = Parameters<typeof signer.signTransactions>[0][number];
        const [sigMap] = await signer.signTransactions([tx as unknown as SignableTx]);
        if (!sigMap) throw new Error("Wallet did not return signatures.");
        const merged = { ...tx, signatures: { ...tx.signatures, ...sigMap } };
        signedBase64 = getBase64Decoder().decode(getTransactionEncoder().encode(merged));
      } else {
        throw new Error("Connected wallet signer cannot sign transactions.");
      }

      const result = await apiFetch<{ signature?: string; solscanUrl?: string | null }>(
        `/api/pay/${encodeURIComponent(paymentId)}/execute`,
        {
          method: "POST",
          body: JSON.stringify({
            signedTransaction: signedBase64,
            requestId: fresh.quote.requestId,
            paidByWallet: String(connected.account.address),
            paidWithSymbol: fresh.quote.payTokenSymbol,
          }),
        },
      );

      setReceipt(result);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Payment execution failed");
    } finally {
      setExecuting(false);
    }
  }

  return (
    <AppShell>
      <div className="space-y-6">
        <div className="flex items-center justify-between">
          <Link
            href="/pay"
            className="inline-flex items-center gap-1.5 text-xs font-medium text-[#575A63] hover:text-[#141518]"
          >
            <ArrowLeft className="h-3.5 w-3.5" strokeWidth={1.6} />
            <span>Create another payment link</span>
          </Link>
          <span className="inline-flex items-center gap-1.5 text-xs font-medium text-[#575A63]">
            <Lock className="h-3.5 w-3.5 text-[#0F5C4D]" strokeWidth={1.6} />
            <span>Non-custodial Solana Pay</span>
          </span>
        </div>

        {loading && (
          <div className="grid gap-6 lg:grid-cols-12">
            <div className="surface-card h-72 animate-pulse rounded-2xl p-6 lg:col-span-6" />
            <div className="surface-card h-80 animate-pulse rounded-2xl p-6 lg:col-span-6" />
          </div>
        )}

        {error && (
          <div className="rounded-xl border border-[#FECACA] bg-[#FEE2E2]/70 p-4 text-sm text-[#991B1B]">
            {error}
          </div>
        )}

        {data && (
          <div className="grid items-start gap-6 lg:grid-cols-12">
            {/* Left: Payment Request Summary */}
            <section className="surface-card space-y-5 rounded-2xl p-6 lg:col-span-6">
              <div>
                <p className="text-xs font-semibold text-[#0F5C4D]">Wrapped Payment Request</p>
                <p className="mt-2 font-mono text-4xl font-bold tracking-tight text-[#141518] tabular-nums">
                  {fmtFiat(data.payment.fiatAmount, data.payment.fiatCurrency)}
                </p>
                <p className="mt-1 font-mono text-sm font-medium text-[#575A63] tabular-nums">
                  ≈ {data.payment.usdcAmount.toFixed(2)} USDC settlement
                </p>
              </div>

              <dl className="divide-y divide-[#F1EFEA] border-t border-[#F1EFEA] text-xs">
                <div className="flex items-center justify-between py-3">
                  <dt className="text-[#575A63]">CoinGecko Live Rate</dt>
                  <dd className="font-mono font-semibold text-[#141518] tabular-nums">
                    1 USDC = {data.payment.fiatPerUsdcRate.toLocaleString("en-US", { maximumFractionDigits: 4 })}{" "}
                    {data.payment.fiatCurrency}
                  </dd>
                </div>
                <div className="flex items-center justify-between gap-2 py-3">
                  <dt className="text-[#575A63]">Recipient Wallet</dt>
                  <dd className="flex items-center gap-1.5 font-mono text-[#141518]">
                    <span>
                      {data.payment.recipientWallet.slice(0, 6)}…
                      {data.payment.recipientWallet.slice(-4)}
                    </span>
                    <CopyButton value={data.payment.recipientWallet} />
                  </dd>
                </div>
                {data.payment.memo && (
                  <div className="flex items-center justify-between py-3">
                    <dt className="text-[#575A63]">Memo</dt>
                    <dd className="font-medium text-[#141518]">{data.payment.memo}</dd>
                  </div>
                )}
                <div className="flex items-center justify-between py-3">
                  <dt className="text-[#575A63]">Status</dt>
                  <dd className="font-semibold text-[#0F5C4D]">{data.payment.status}</dd>
                </div>
              </dl>

              {shareUrl && (
                <div className="flex flex-wrap items-center gap-2 border-t border-[#F1EFEA] pt-4">
                  <CopyButton value={shareUrl} label="Copy Payment Link" />
                  <a
                    href={`https://t.me/share/url?url=${encodeURIComponent(shareUrl)}&text=${encodeURIComponent(`Pay ${fmtFiat(data.payment.fiatAmount, data.payment.fiatCurrency)} (~${data.payment.usdcAmount.toFixed(2)} USDC)${data.payment.memo ? ` for ${data.payment.memo}` : ""} with any Solana token via Wrapped`)}`}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1.5 rounded-lg border border-[#0F5C4D]/25 bg-[#EBF5F2] px-3 py-1.5 text-xs font-semibold text-[#0F5C4D] transition hover:bg-[#0F5C4D] hover:text-white"
                  >
                    <Send className="h-3.5 w-3.5" strokeWidth={1.6} />
                    <span>Send in Telegram</span>
                  </a>
                </div>
              )}

              {quote?.solanaPayUri && (
                <div className="rounded-xl border border-[#E7E5DE] bg-[#F8F7F4] p-3.5 text-xs">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-semibold text-[#141518]">Solana Pay USDC URI</span>
                    <CopyButton value={quote.solanaPayUri} label="Copy URI" />
                  </div>
                  <p className="mt-1 truncate font-mono text-[11px] text-[#575A63]">
                    {quote.solanaPayUri}
                  </p>
                </div>
              )}

              <p className="text-[11px] text-[#878A94]">
                Exchange rates and pool liquidity verified via{" "}
                <a
                  href="https://www.coingecko.com/en/api"
                  target="_blank"
                  rel="noreferrer"
                  className="underline decoration-[#D6D3C9] hover:text-[#0F5C4D]"
                >
                  CoinGecko API
                </a>
                .
              </p>
            </section>

            {/* Right: Pay With Any Token Ticket */}
            <section className="surface-elevated space-y-5 rounded-2xl p-6 lg:col-span-6">
              <div>
                <h2 className="text-sm font-semibold text-[#141518]">Choose token to pay with</h2>
                <p className="mt-1 text-xs text-[#575A63]">
                  Pick any Solana token you hold. Wrapped checks pool liquidity and converts to
                  USDC via Jupiter Swap V2.
                </p>

                <div className="mt-3 flex flex-wrap gap-2">
                  {data.supportedTokens.map((tok) => (
                    <button
                      key={tok.mint}
                      type="button"
                      onClick={() => void handleSelectToken(tok.mint)}
                      className={`rounded-xl border px-3.5 py-2 font-mono text-xs font-semibold transition ${
                        selectedMint === tok.mint
                          ? "border-[#0F5C4D] bg-[#EBF5F2] text-[#0F5C4D]"
                          : "border-[#E7E5DE] bg-white text-[#575A63] hover:border-[#D6D3C9] hover:text-[#141518]"
                      }`}
                    >
                      {tok.symbol}
                    </button>
                  ))}
                </div>
              </div>

              {quoting && (
                <div className="rounded-xl border border-[#E7E5DE] bg-[#F8F7F4] p-4 text-xs text-[#575A63]">
                  Checking live CoinGecko pool liquidity &amp; Jupiter quote…
                </div>
              )}

              {quote && !quoting && (
                <>
                  <div className="rounded-xl border border-[#E7E5DE] bg-[#F8F7F4] p-4">
                    <div className="flex items-baseline justify-between">
                      <span className="text-xs text-[#575A63]">Estimated amount to pay</span>
                      <span className="font-mono text-xl font-bold text-[#141518] tabular-nums">
                        {quote.payAmountUi.toLocaleString("en-US", { maximumFractionDigits: 6 })}{" "}
                        {quote.payTokenSymbol}
                      </span>
                    </div>
                    <div className="mt-2 flex items-center justify-between text-xs text-[#575A63]">
                      <span>Estimated USDC output</span>
                      <span className="font-mono font-semibold text-[#0F5C4D] tabular-nums">
                        ~{quote.estimatedUsdcOutput.toFixed(2)} USDC
                      </span>
                    </div>
                  </div>

                  {/* Liquidity Verification Badge */}
                  <div
                    className={`flex items-start gap-2.5 rounded-xl border p-3.5 text-xs ${
                      quote.liquiditySufficient
                        ? "border-[#BBF7D0] bg-[#ECFDF3]/60 text-[#166534]"
                        : "border-[#FED7AA] bg-[#FFEDD5]/60 text-[#9A3412]"
                    }`}
                  >
                    {quote.liquiditySufficient ? (
                      <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0" strokeWidth={1.75} />
                    ) : (
                      <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0" strokeWidth={1.75} />
                    )}
                    <div>
                      <p className="font-semibold">
                        {quote.liquiditySufficient
                          ? "Liquidity verified"
                          : "Low pool liquidity warning"}
                      </p>
                      <p className="mt-0.5 opacity-90">{quote.liquidityNote}</p>
                    </div>
                  </div>

                  <div className="space-y-2.5">
                    {quote.directUsdcTransfer ? (
                      <a
                        href={quote.solanaPayUri}
                        className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-[#0F5C4D] px-4 py-3 text-sm font-semibold text-white transition hover:bg-[#0B463B]"
                      >
                        <span>Open in Solana Pay Wallet (USDC)</span>
                        <ArrowUpRight className="h-4 w-4" strokeWidth={1.75} />
                      </a>
                    ) : (
                      <button
                        type="button"
                        disabled={executing || !connected}
                        onClick={() => void handleSignAndPay()}
                        className="inline-flex w-full items-center justify-center rounded-xl bg-[#0F5C4D] px-4 py-3 text-sm font-semibold text-white transition hover:bg-[#0B463B] disabled:cursor-not-allowed disabled:opacity-45"
                      >
                        {executing
                          ? "Confirming in wallet / Solana…"
                          : connected
                            ? `Convert ${quote.payTokenSymbol} → USDC & Pay`
                            : "Connect Wallet to Pay"}
                      </button>
                    )}

                    {!quote.directUsdcTransfer && (
                      <button
                        type="button"
                        disabled={simulating}
                        onClick={() =>
                          paymentId && selectedMint && void fetchQuote(paymentId, selectedMint, true)
                        }
                        className="inline-flex w-full items-center justify-center gap-2 rounded-xl border border-[#E7E5DE] bg-white px-4 py-2.5 text-xs font-semibold text-[#141518] transition hover:bg-[#F8F7F4] disabled:opacity-50"
                      >
                        <FlaskConical className="h-3.5 w-3.5 text-[#0F5C4D]" strokeWidth={1.6} />
                        <span>
                          {simulating
                            ? "Simulating payment route…"
                            : "Simulate Payment ($0 Needed)"}
                        </span>
                      </button>
                    )}
                  </div>
                </>
              )}

              {simResult && (
                <div className="rounded-xl border border-[#BBF7D0] bg-[#ECFDF3]/50 p-4 text-xs">
                  <div className="flex items-center gap-2 font-semibold text-[#166534]">
                    <CheckCircle2 className="h-4 w-4" strokeWidth={1.75} />
                    <span>Payment Route Simulated ($0 spent)</span>
                  </div>
                  {simResult.logs.length > 0 && (
                    <details className="mt-2 rounded-lg border border-[#E7E5DE] bg-white">
                      <summary className="flex cursor-pointer list-none items-center justify-between px-3 py-2 text-[11px] font-medium text-[#575A63]">
                        <span>Technical simulation details</span>
                        <ChevronDown className="h-3.5 w-3.5" strokeWidth={1.5} />
                      </summary>
                      <pre className="max-h-32 overflow-auto border-t border-[#E7E5DE] p-2.5 font-mono text-[10px] text-[#575A63]">
                        {simResult.logs.join("\n")}
                      </pre>
                    </details>
                  )}
                </div>
              )}

              {receipt?.solscanUrl && (
                <div className="rounded-xl border border-[#BBF7D0] bg-[#ECFDF3]/70 p-4 text-xs">
                  <p className="font-semibold text-[#166534]">Payment transaction submitted!</p>
                  <a
                    href={receipt.solscanUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="mt-2 inline-flex items-center gap-1 font-semibold text-[#0F5C4D] underline"
                  >
                    <span>View Receipt on Solscan</span>
                    <ArrowUpRight className="h-3.5 w-3.5" strokeWidth={1.75} />
                  </a>
                </div>
              )}
            </section>
          </div>
        )}
      </div>
    </AppShell>
  );
}
