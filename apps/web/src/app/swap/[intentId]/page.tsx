"use client";

import { useCallback, useEffect, useState } from "react";
import { useParams } from "next/navigation";
import Link from "next/link";
import {
  AlertTriangle,
  ArrowDown,
  ArrowUpRight,
  CheckCircle2,
  ChevronDown,
  FlaskConical,
  Lock,
  RefreshCw,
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
import { RealityCheckCard } from "@/components/RealityCheckCard";
import { RiskBadge, RiskMeterBar } from "@/components/RiskBadge";
import {
  apiFetch,
  formatPrice,
  formatUsd,
  type JupiterOrderPayload,
  type SimulationResponse,
  type SwapIntentPayload,
} from "@/lib/api";

type ExecStep = "idle" | "fetching_route" | "awaiting_wallet" | "confirming";

function SwapCheckoutSkeleton() {
  return (
    <div className="grid gap-6 lg:grid-cols-12">
      <div className="surface-card h-80 animate-pulse rounded-2xl p-6 lg:col-span-7" />
      <div className="surface-card h-96 animate-pulse rounded-2xl p-6 lg:col-span-5" />
    </div>
  );
}

export default function SwapReviewPage() {
  const params = useParams<{ intentId: string }>();
  const intentId = params?.intentId;
  const connected = useConnectedWallet(solanaClient);

  const [data, setData] = useState<SwapIntentPayload | null>(null);
  const [quote, setQuote] = useState<JupiterOrderPayload | null>(null);
  const [countdown, setCountdown] = useState<number>(30);
  const [refreshing, setRefreshing] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [riskAcknowledged, setRiskAcknowledged] = useState(false);
  const [simLoading, setSimLoading] = useState(false);
  const [simResult, setSimResult] = useState<SimulationResponse | null>(null);

  const [execStep, setExecStep] = useState<ExecStep>("idle");
  const [execResult, setExecResult] = useState<{
    status: string;
    signature?: string;
    solscanUrl?: string | null;
    error?: string;
  } | null>(null);

  const refreshQuote = useCallback(
    async (id: string) => {
      setRefreshing(true);
      try {
        const orderRes = await apiFetch<JupiterOrderPayload>("/api/swap/order", {
          method: "POST",
          body: JSON.stringify({
            intentId: id,
            taker: connected ? String(connected.account.address) : undefined,
          }),
        });
        setQuote(orderRes);
        setCountdown(orderRes.ttlSeconds || 30);
      } catch (err) {
        setError(err instanceof Error ? err.message : "Failed to refresh Jupiter quote");
      } finally {
        setRefreshing(false);
      }
    },
    [connected],
  );

  useEffect(() => {
    if (!intentId) return;
    let active = true;
    setLoading(true);
    setError(null);

    apiFetch<SwapIntentPayload>(`/api/swap/intent/${encodeURIComponent(intentId)}`)
      .then((res) => {
        if (!active) return;
        setData(res);
        return refreshQuote(intentId);
      })
      .catch((err) => {
        if (!active) return;
        setError(err instanceof Error ? err.message : "Failed to load swap intent");
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [intentId, refreshQuote]);

  useEffect(() => {
    if (!quote || !intentId) return;
    const timer = setInterval(() => {
      setCountdown((prev) => {
        if (prev <= 1) {
          void refreshQuote(intentId);
          return 30;
        }
        return prev - 1;
      });
    }, 1000);
    return () => clearInterval(timer);
  }, [quote, intentId, refreshQuote]);

  async function handleSimulate() {
    if (!intentId) return;
    setSimLoading(true);
    setError(null);
    try {
      const res = await apiFetch<SimulationResponse>("/api/swap/simulate", {
        method: "POST",
        body: JSON.stringify({
          intentId,
          taker: connected ? String(connected.account.address) : undefined,
        }),
      });
      setSimResult(res);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Swap simulation failed");
    } finally {
      setSimLoading(false);
    }
  }

  async function handleSignAndExecute() {
    if (!intentId || !connected?.signer) {
      setError("Connect a Solana wallet using the button in the top-right corner first.");
      return;
    }

    setExecStep("fetching_route");
    setError(null);
    setExecResult(null);

    try {
      // 1. Fetch a fresh Jupiter order with taker before asking for wallet signature
      const freshOrder = await apiFetch<JupiterOrderPayload>("/api/swap/order", {
        method: "POST",
        body: JSON.stringify({
          intentId,
          taker: String(connected.account.address),
        }),
      });

      const txBase64 = freshOrder.order.transaction;
      if (!txBase64) {
        throw new Error("Jupiter did not return a signable transaction for this wallet.");
      }

      // 2. Decode base64 -> @solana/kit Transaction
      const txBytes = getBase64Encoder().encode(txBase64);
      const tx = getTransactionDecoder().decode(txBytes);

      // 3. Explicit user signature via Wallet Standard signer (non-custodial)
      setExecStep("awaiting_wallet");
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
        const mergedTx = {
          ...tx,
          signatures: { ...tx.signatures, ...sigMap },
        };
        signedBase64 = getBase64Decoder().decode(getTransactionEncoder().encode(mergedTx));
      } else {
        throw new Error("Connected wallet signer does not support transaction signing.");
      }

      // 4. Submit signed transaction to Jupiter Swap API V2 /execute
      setExecStep("confirming");
      const result = await apiFetch<{
        status: string;
        signature?: string;
        solscanUrl?: string | null;
        error?: string;
      }>("/api/swap/execute", {
        method: "POST",
        body: JSON.stringify({
          intentId,
          requestId: freshOrder.order.requestId,
          signedTransaction: signedBase64,
        }),
      });

      setExecResult(result);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Swap signing or execution failed");
    } finally {
      setExecStep("idle");
    }
  }

  const outDecimals = data?.outputDecimals ?? 6;
  const outAmountUi = quote?.order?.outAmount
    ? Number(quote.order.outAmount) / 10 ** outDecimals
    : null;
  const priceImpact =
    quote?.order?.priceImpactPct !== undefined ? Number(quote.order.priceImpactPct) : null;
  const safety = data?.safetyReport;

  const requiresRiskAck = Boolean(
    safety?.skeptic.riskLevel === "HIGH" ||
      safety?.skeptic.riskLevel === "EXTREME" ||
      (priceImpact !== null && priceImpact > 5),
  );

  const execBusy = execStep !== "idle";
  const execButtonLabel =
    execStep === "fetching_route"
      ? "1/3 Fetching fresh route…"
      : execStep === "awaiting_wallet"
        ? "2/3 Confirm in your wallet…"
        : execStep === "confirming"
          ? "3/3 Confirming on Solana…"
          : connected
            ? "Sign & Swap with Wallet"
            : "Connect Wallet to Sign";

  return (
    <AppShell>
      <div className="space-y-6">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <h1 className="text-2xl font-bold tracking-[-0.025em] text-[#141518]">
              Swap Safety Checkout
            </h1>
            <p className="mt-1 text-sm text-[#575A63]">
              Review the CoinGecko safety briefing and live Jupiter quote before approving in your
              wallet.
            </p>
          </div>
          <span className="inline-flex items-center gap-1.5 text-xs font-medium text-[#575A63]">
            <Lock className="h-3.5 w-3.5 text-[#0F5C4D]" strokeWidth={1.6} />
            <span>Non-custodial · Your wallet signs</span>
          </span>
        </div>

        {loading && <SwapCheckoutSkeleton />}

        {error && (
          <div className="rounded-xl border border-[#FECACA] bg-[#FEE2E2]/70 p-4 text-sm text-[#991B1B]">
            {error}
          </div>
        )}

        {data && (
          <div className="grid items-start gap-6 lg:grid-cols-12">
            {/* Left Column (7 cols): Pre-Swap CoinGecko Safety Briefing */}
            <div className="space-y-5 lg:col-span-7">
              {safety ? (
                <section className="surface-card rounded-2xl p-5 sm:p-6">
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div className="flex items-center gap-3">
                      {safety.market.imageUrl ? (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img
                          src={safety.market.imageUrl}
                          alt={safety.market.name}
                          className="h-10 w-10 rounded-full border border-[#E7E5DE] bg-[#F8F7F4] object-cover"
                        />
                      ) : (
                        <div className="flex h-10 w-10 items-center justify-center rounded-full border border-[#E7E5DE] bg-[#F1EFEA] font-mono text-xs font-bold text-[#0F5C4D]">
                          {safety.market.symbol.slice(0, 3)}
                        </div>
                      )}
                      <div>
                        <h2 className="text-base font-bold text-[#141518]">
                          {safety.market.name}{" "}
                          <span className="font-mono text-xs font-semibold text-[#575A63]">
                            ({safety.market.symbol})
                          </span>
                        </h2>
                        <Link
                          href={`/token/${safety.address}`}
                          className="inline-flex items-center gap-1 text-xs font-medium text-[#0F5C4D] hover:underline"
                        >
                          <span>View full safety report</span>
                          <ArrowUpRight className="h-3.5 w-3.5" strokeWidth={1.6} />
                        </Link>
                      </div>
                    </div>

                    <RiskBadge level={safety.skeptic.riskLevel} score={safety.skeptic.riskScore} />
                  </div>

                  <div className="mt-5">
                    <RiskMeterBar
                      level={safety.skeptic.riskLevel}
                      score={safety.skeptic.riskScore}
                    />
                  </div>

                  <div className="mt-5 grid grid-cols-3 gap-3">
                    <div className="rounded-xl border border-[#E7E5DE] bg-[#F8F7F4] p-3">
                      <p className="text-[11px] text-[#878A94]">Live Price</p>
                      <p className="mt-0.5 font-mono text-sm font-semibold text-[#141518] tabular-nums">
                        {formatPrice(safety.market.priceUsd)}
                      </p>
                    </div>
                    <div className="rounded-xl border border-[#E7E5DE] bg-[#F8F7F4] p-3">
                      <p className="text-[11px] text-[#878A94]">Pool Liquidity</p>
                      <p className="mt-0.5 font-mono text-sm font-semibold text-[#141518] tabular-nums">
                        {formatUsd(safety.liquidity.totalLiquidityUsd)}
                      </p>
                    </div>
                    <div className="rounded-xl border border-[#E7E5DE] bg-[#F8F7F4] p-3">
                      <p className="text-[11px] text-[#878A94]">Top 10 Share</p>
                      <p className="mt-0.5 font-mono text-sm font-semibold text-[#141518] tabular-nums">
                        {safety.security.top10HolderPct !== null
                          ? `${safety.security.top10HolderPct.toFixed(1)}%`
                          : "N/A"}
                      </p>
                    </div>
                  </div>

                  <p className="mt-5 text-sm leading-relaxed text-[#141518]">
                    {safety.plainEnglishSummary}
                  </p>

                  <div className="mt-4 rounded-xl border border-[#FDE68A] border-l-4 border-l-[#B45309] bg-[#FFFBEB] p-3.5">
                    <p className="text-xs font-semibold text-[#92400E]">Skeptic Check</p>
                    <p className="mt-1 text-xs leading-relaxed text-[#78350F]">
                      {safety.skepticVerdict}
                    </p>
                  </div>

                  {safety.skeptic.redFlags.length > 0 && (
                    <div className="mt-4 border-t border-[#E7E5DE] pt-4">
                      <p className="text-xs font-semibold text-[#9A3412]">
                        Key watchouts before swapping
                      </p>
                      <ul className="mt-2 space-y-1.5 text-xs text-[#575A63]">
                        {safety.skeptic.redFlags.slice(0, 5).map((flag, i) => (
                          <li key={i} className="flex items-start gap-2">
                            <ShieldAlert
                              className={`mt-0.5 h-3.5 w-3.5 shrink-0 ${
                                flag.severity === "critical" ? "text-[#991B1B]" : "text-[#B45309]"
                              }`}
                              strokeWidth={1.75}
                            />
                            <span>{flag.message}</span>
                          </li>
                        ))}
                      </ul>
                    </div>
                  )}

                  <p className="mt-5 text-[11px] text-[#878A94]">
                    Pre-swap safety metrics powered by{" "}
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
              ) : (
                <section className="surface-card rounded-2xl p-6 text-sm text-[#575A63]">
                  Pre-swap CoinGecko safety briefing was unavailable for this mint. Verify the
                  destination address carefully before signing.
                </section>
              )}

              {safety && (
                <RealityCheckCard
                  exitTest={safety.exitTest}
                  whaleShock={safety.whaleShock}
                  riskLevel={safety.skeptic.riskLevel}
                  compact
                />
              )}

              {/* Friendly Dry-Run Simulation Receipt */}
              {simResult && (
                <section className="surface-card rounded-2xl border-[#BBF7D0] bg-[#ECFDF3]/40 p-5">
                  <div className="flex items-start gap-3">
                    <CheckCircle2
                      className="mt-0.5 h-5 w-5 shrink-0 text-[#166534]"
                      strokeWidth={1.75}
                    />
                    <div className="flex-1">
                      <h3 className="text-sm font-semibold text-[#166534]">
                        Simulated Swap Route Verified
                      </h3>
                      <p className="mt-1 text-xs leading-relaxed text-[#141518]">
                        {simResult.rpcSimulation
                          ? simResult.rpcSimulation.succeeded
                            ? "Jupiter route and onchain transaction dry-run both passed cleanly. No funds were spent."
                            : "Live Jupiter route verified and transaction dry-run completed. A balance check notice is normal if your connected wallet has less than the swap amount."
                          : "Live Solana Mainnet route verified through Jupiter Swap V2 with $0 spent. Connect a wallet if you'd also like to test full transaction signing."}
                      </p>

                      {simResult.rpcSimulation && (
                        <details className="mt-3 rounded-lg border border-[#E7E5DE] bg-white">
                          <summary className="flex cursor-pointer list-none items-center justify-between px-3 py-2 text-xs font-medium text-[#575A63] hover:text-[#141518]">
                            <span>Technical simulation details</span>
                            <ChevronDown className="h-3.5 w-3.5" strokeWidth={1.5} />
                          </summary>
                          <div className="border-t border-[#E7E5DE] p-3 font-mono text-[11px] text-[#575A63] tabular-nums">
                            <div>
                              Dry-Run Status:{" "}
                              <strong
                                className={
                                  simResult.rpcSimulation.succeeded
                                    ? "text-[#166534]"
                                    : "text-[#92400E]"
                                }
                              >
                                {simResult.rpcSimulation.succeeded
                                  ? "PASSED"
                                  : "INSUFFICIENT BALANCE / STATE CHECK"}
                              </strong>
                              {simResult.rpcSimulation.unitsConsumed !== null &&
                                ` · Compute: ${simResult.rpcSimulation.unitsConsumed.toLocaleString()} CU`}
                            </div>
                            {simResult.rpcSimulation.logs.length > 0 && (
                              <pre className="mt-2 max-h-36 overflow-auto whitespace-pre-wrap rounded bg-[#F8F7F4] p-2 text-[10px] text-[#575A63]">
                                {simResult.rpcSimulation.logs.join("\n")}
                              </pre>
                            )}
                          </div>
                        </details>
                      )}
                    </div>
                  </div>
                </section>
              )}

              {/* Post-Execution Confirmed Receipt */}
              {execResult && (
                <section className="surface-card rounded-2xl border-[#BBF7D0] bg-[#ECFDF3]/60 p-5">
                  <div className="flex items-start gap-3">
                    <ShieldCheck
                      className="mt-0.5 h-5 w-5 shrink-0 text-[#166534]"
                      strokeWidth={1.75}
                    />
                    <div className="flex-1">
                      <h3 className="text-sm font-semibold text-[#166534]">
                        Swap Submitted · {execResult.status}
                      </h3>
                      {execResult.signature && (
                        <div className="mt-2 flex flex-wrap items-center gap-2">
                          <span className="font-mono text-xs text-[#141518] tabular-nums">
                            {execResult.signature.slice(0, 14)}…{execResult.signature.slice(-10)}
                          </span>
                          <CopyButton value={execResult.signature} label="Copy signature" />
                        </div>
                      )}
                      {execResult.solscanUrl && (
                        <a
                          href={execResult.solscanUrl}
                          target="_blank"
                          rel="noreferrer"
                          className="mt-3 inline-flex items-center gap-1.5 rounded-lg bg-[#0F5C4D] px-3.5 py-2 text-xs font-semibold text-white transition hover:bg-[#0B463B]"
                        >
                          <span>View Receipt on Solscan</span>
                          <ArrowUpRight className="h-3.5 w-3.5" strokeWidth={1.75} />
                        </a>
                      )}
                    </div>
                  </div>
                </section>
              )}
            </div>

            {/* Right Column (5 cols, sticky): Swap Execution Ticket */}
            <aside className="lg:sticky lg:top-24 lg:col-span-5">
              <section className="surface-elevated rounded-2xl p-5 sm:p-6">
                <div className="flex items-center justify-between gap-2">
                  <h2 className="text-sm font-semibold text-[#141518]">Swap Execution Ticket</h2>
                  <button
                    type="button"
                    disabled={refreshing}
                    onClick={() => intentId && void refreshQuote(intentId)}
                    className="inline-flex items-center gap-1.5 rounded-full border border-[#E7E5DE] bg-[#F8F7F4] px-2.5 py-1 font-mono text-[11px] font-medium text-[#575A63] tabular-nums transition hover:border-[#D6D3C9] hover:text-[#141518]"
                    title="Refresh live quote"
                  >
                    <RefreshCw
                      className={`h-3 w-3 ${refreshing ? "animate-spin" : ""}`}
                      strokeWidth={1.6}
                    />
                    <span>{countdown}s</span>
                  </button>
                </div>

                {/* Pay -> Receive Ticket */}
                <div className="mt-4 space-y-2">
                  <div className="rounded-xl border border-[#E7E5DE] bg-[#F8F7F4] px-4 py-3.5">
                    <p className="text-[11px] font-medium text-[#878A94]">You Pay</p>
                    <div className="mt-1 flex items-baseline justify-between">
                      <span className="font-mono text-xl font-bold text-[#141518] tabular-nums">
                        {data.intent.amountUi}
                      </span>
                      <span className="rounded-md bg-white px-2 py-0.5 font-mono text-xs font-semibold text-[#141518] ring-1 ring-[#E7E5DE]">
                        {data.intent.inputSymbol}
                      </span>
                    </div>
                  </div>

                  <div className="relative flex justify-center -my-3 z-10">
                    <span className="inline-flex h-7 w-7 items-center justify-center rounded-full border border-[#E7E5DE] bg-white text-[#575A63] shadow-[0_1px_2px_rgba(20,21,24,0.05)]">
                      <ArrowDown className="h-3.5 w-3.5" strokeWidth={1.75} />
                    </span>
                  </div>

                  <div className="rounded-xl border border-[#E7E5DE] bg-[#F8F7F4] px-4 py-3.5">
                    <p className="text-[11px] font-medium text-[#878A94]">
                      You Receive (Estimated)
                    </p>
                    <div className="mt-1 flex items-baseline justify-between gap-2">
                      <span className="truncate font-mono text-xl font-bold text-[#0F5C4D] tabular-nums">
                        {outAmountUi !== null
                          ? `~${outAmountUi.toLocaleString("en-US", { maximumFractionDigits: 6 })}`
                          : "Quoting…"}
                      </span>
                      <span className="shrink-0 rounded-md bg-white px-2 py-0.5 font-mono text-xs font-semibold text-[#141518] ring-1 ring-[#E7E5DE]">
                        {data.intent.outputSymbol}
                      </span>
                    </div>
                  </div>
                </div>

                {/* Route Summary Rows */}
                <dl className="mt-4 divide-y divide-[#F1EFEA] border-t border-[#F1EFEA] text-xs">
                  <div className="flex items-center justify-between py-2.5">
                    <dt className="text-[#575A63]">Price Impact</dt>
                    <dd
                      className={`font-mono font-semibold tabular-nums ${
                        priceImpact !== null && priceImpact > 5
                          ? "text-[#991B1B]"
                          : "text-[#141518]"
                      }`}
                    >
                      {priceImpact !== null ? `${priceImpact.toFixed(2)}%` : "—"}
                    </dd>
                  </div>
                  <div className="flex items-center justify-between py-2.5">
                    <dt className="text-[#575A63]">Platform Fee</dt>
                    <dd className="font-mono font-medium text-[#141518] tabular-nums">
                      {quote?.order?.feeBps !== undefined
                        ? `${(quote.order.feeBps / 100).toFixed(2)}% (${quote.order.feeBps} bps)`
                        : "Included in quote"}
                    </dd>
                  </div>
                  <div className="flex items-center justify-between py-2.5">
                    <dt className="text-[#575A63]">Route Provider</dt>
                    <dd className="font-medium text-[#141518]">
                      {quote?.order?.router ?? "Jupiter Swap V2"}
                    </dd>
                  </div>
                </dl>

                {/* Deliberate Safety Friction for High/Extreme Risk or >5% Price Impact */}
                {requiresRiskAck && (
                  <label className="mt-4 flex cursor-pointer items-start gap-2.5 rounded-xl border border-[#FED7AA] bg-[#FFEDD5]/60 p-3 text-xs text-[#9A3412]">
                    <input
                      type="checkbox"
                      checked={riskAcknowledged}
                      onChange={(e) => setRiskAcknowledged(e.target.checked)}
                      className="mt-0.5 h-4 w-4 rounded border-[#C2410C] accent-[#0F5C4D]"
                    />
                    <span className="leading-relaxed">
                      <strong className="inline-flex items-center gap-1">
                        <AlertTriangle className="h-3.5 w-3.5" strokeWidth={1.75} />
                        Elevated risk detected.
                      </strong>{" "}
                      I have reviewed the safety flags above and want to proceed.
                    </span>
                  </label>
                )}

                {/* Primary & Secondary Actions */}
                <div className="mt-5 space-y-2.5">
                  <button
                    type="button"
                    disabled={
                      execBusy || !connected || (requiresRiskAck && !riskAcknowledged)
                    }
                    onClick={() => void handleSignAndExecute()}
                    className="inline-flex w-full items-center justify-center rounded-xl bg-[#0F5C4D] px-4 py-3 text-sm font-semibold text-white transition hover:bg-[#0B463B] disabled:cursor-not-allowed disabled:opacity-45"
                  >
                    {execButtonLabel}
                  </button>

                  <button
                    type="button"
                    disabled={simLoading}
                    onClick={() => void handleSimulate()}
                    className="inline-flex w-full items-center justify-center gap-2 rounded-xl border border-[#E7E5DE] bg-white px-4 py-2.5 text-xs font-semibold text-[#141518] transition hover:border-[#D6D3C9] hover:bg-[#F8F7F4] disabled:opacity-50"
                  >
                    <FlaskConical className="h-3.5 w-3.5 text-[#0F5C4D]" strokeWidth={1.6} />
                    <span>
                      {simLoading ? "Simulating…" : "Simulate Swap ($0 Needed)"}
                    </span>
                  </button>
                </div>

                <p className="mt-3 text-center text-[11px] leading-relaxed text-[#878A94]">
                  Wrapped never holds your keys. Quotes refresh automatically every 30s.
                </p>
              </section>
            </aside>
          </div>
        )}
      </div>
    </AppShell>
  );
}
