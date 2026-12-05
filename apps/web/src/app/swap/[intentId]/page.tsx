"use client";

import { useCallback, useEffect, useState } from "react";
import { useParams } from "next/navigation";
import Link from "next/link";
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
import {
  apiFetch,
  formatPrice,
  formatUsd,
  type JupiterOrderPayload,
  type RiskLevel,
  type SimulationResponse,
  type SwapIntentPayload,
} from "@/lib/api";

function riskColors(level: RiskLevel): string {
  switch (level) {
    case "LOW":
      return "border-emerald-500/40 bg-emerald-500/10 text-emerald-300";
    case "MODERATE":
      return "border-amber-500/40 bg-amber-500/10 text-amber-300";
    case "HIGH":
      return "border-orange-500/40 bg-orange-500/10 text-orange-300";
    case "EXTREME":
      return "border-rose-500/40 bg-rose-500/10 text-rose-300";
  }
}

export default function SwapReviewPage() {
  const params = useParams<{ intentId: string }>();
  const intentId = params?.intentId;
  const connected = useConnectedWallet(solanaClient);

  const [data, setData] = useState<SwapIntentPayload | null>(null);
  const [quote, setQuote] = useState<JupiterOrderPayload | null>(null);
  const [countdown, setCountdown] = useState<number>(30);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [simLoading, setSimLoading] = useState(false);
  const [simResult, setSimResult] = useState<SimulationResponse | null>(null);

  const [execLoading, setExecLoading] = useState(false);
  const [execResult, setExecResult] = useState<{
    status: string;
    signature?: string;
    solscanUrl?: string | null;
    error?: string;
  } | null>(null);

  const refreshQuote = useCallback(
    async (id: string) => {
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
      setError(err instanceof Error ? err.message : "Dry-run simulation failed");
    } finally {
      setSimLoading(false);
    }
  }

  async function handleSignAndExecute() {
    if (!intentId || !connected?.signer) {
      setError("Connect a Solana wallet that supports signing first.");
      return;
    }

    setExecLoading(true);
    setError(null);
    setExecResult(null);

    try {
      // 1. Always fetch a fresh Jupiter order with taker before asking for wallet signature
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

      // 2. Decode base64 -> @solana/kit Transaction (wire tx from Jupiter already carries a live blockhash)
      const txBytes = getBase64Encoder().encode(txBase64);
      const tx = getTransactionDecoder().decode(txBytes);

      // 3. Request explicit user signature via Wallet Standard signer (non-custodial)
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

      // 4. Submit signed transaction to Jupiter Swap API V2 /execute via backend proxy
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
      setExecLoading(false);
    }
  }

  const outDecimals = data?.outputDecimals ?? 6;
  const outAmountUi = quote?.order?.outAmount
    ? Number(quote.order.outAmount) / 10 ** outDecimals
    : null;
  const priceImpact =
    quote?.order?.priceImpactPct !== undefined ? Number(quote.order.priceImpactPct) : null;
  const safety = data?.safetyReport;

  return (
    <AppShell>
      <div className="mx-auto max-w-2xl space-y-6">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wider text-emerald-400">
            Non-Custodial Solana Swap Review
          </p>
          <h1 className="mt-1 text-2xl font-bold text-white">Review, Simulate &amp; Sign</h1>
          <p className="mt-1 text-sm text-zinc-400">
            Inspect CoinGecko risk checks and live Jupiter Swap V2 routing before signing in your
            wallet.
          </p>
        </div>

        {loading && (
          <div className="rounded-2xl border border-white/10 bg-white/[0.03] p-6 text-sm text-zinc-400">
            Loading CoinGecko safety check &amp; live Jupiter Swap V2 quote…
          </div>
        )}

        {error && (
          <div className="rounded-xl border border-rose-500/40 bg-rose-500/10 p-4 text-sm text-rose-200">
            {error}
          </div>
        )}

        {data && (
          <>
            {/* Pre-Swap CoinGecko Safety Gate */}
            {safety && (
              <section className="rounded-2xl border border-white/10 bg-white/[0.03] p-6">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <h2 className="text-base font-semibold text-white">
                      {safety.market.name} ({safety.market.symbol}) — Pre-Swap Check
                    </h2>
                    <Link
                      href={`/token/${safety.address}`}
                      className="font-mono text-xs text-zinc-400 underline decoration-white/20 hover:text-emerald-300"
                    >
                      {safety.address}
                    </Link>
                  </div>
                  <span
                    className={`rounded-full border px-3 py-1 text-xs font-semibold ${riskColors(safety.skeptic.riskLevel)}`}
                  >
                    {safety.skeptic.riskLevel} RISK ({safety.skeptic.riskScore}/100)
                  </span>
                </div>

                <div className="mt-4 grid grid-cols-3 gap-3 text-xs">
                  <div className="rounded-xl border border-white/5 bg-black/30 p-3">
                    <p className="text-zinc-500">Price</p>
                    <p className="mt-1 font-semibold text-white">
                      {formatPrice(safety.market.priceUsd)}
                    </p>
                  </div>
                  <div className="rounded-xl border border-white/5 bg-black/30 p-3">
                    <p className="text-zinc-500">Pool Liquidity</p>
                    <p className="mt-1 font-semibold text-white">
                      {formatUsd(safety.liquidity.totalLiquidityUsd)}
                    </p>
                  </div>
                  <div className="rounded-xl border border-white/5 bg-black/30 p-3">
                    <p className="text-zinc-500">Top 10 Holders</p>
                    <p className="mt-1 font-semibold text-white">
                      {safety.security.top10HolderPct !== null
                        ? `${safety.security.top10HolderPct.toFixed(1)}%`
                        : "N/A"}
                    </p>
                  </div>
                </div>

                <p className="mt-4 text-sm text-zinc-300">{safety.plainEnglishSummary}</p>
                <p className="mt-2 text-xs text-amber-200/90">
                  <strong>Skeptic check:</strong> {safety.skepticVerdict}
                </p>

                {safety.skeptic.redFlags.length > 0 && (
                  <ul className="mt-3 space-y-1 text-xs text-rose-300">
                    {safety.skeptic.redFlags.slice(0, 4).map((flag, i) => (
                      <li key={i}>• {flag.message}</li>
                    ))}
                  </ul>
                )}
              </section>
            )}

            {/* Live Jupiter Quote Card */}
            <section className="rounded-2xl border border-white/10 bg-white/[0.03] p-6">
              <div className="flex items-center justify-between">
                <h2 className="text-base font-semibold text-white">Live Jupiter Swap V2 Quote</h2>
                <div className="flex items-center gap-2 text-xs text-zinc-400">
                  <span>Refreshes in {countdown}s</span>
                  <button
                    type="button"
                    onClick={() => intentId && void refreshQuote(intentId)}
                    className="rounded-md border border-white/15 px-2 py-1 text-zinc-200 hover:bg-white/10"
                  >
                    Refresh
                  </button>
                </div>
              </div>

              <div className="mt-4 space-y-3 text-sm">
                <div className="flex items-center justify-between rounded-xl bg-black/30 px-4 py-3">
                  <span className="text-zinc-400">You Pay</span>
                  <span className="font-semibold text-white">
                    {data.intent.amountUi} {data.intent.inputSymbol}
                  </span>
                </div>
                <div className="flex items-center justify-between rounded-xl bg-black/30 px-4 py-3">
                  <span className="text-zinc-400">Estimated Output</span>
                  <span className="font-semibold text-emerald-300">
                    {outAmountUi !== null
                      ? `~${outAmountUi.toLocaleString("en-US", { maximumFractionDigits: 6 })} ${data.intent.outputSymbol}`
                      : "Quoting…"}
                  </span>
                </div>
                <div className="flex flex-wrap items-center justify-between gap-2 px-1 text-xs text-zinc-400">
                  <span>
                    Price Impact:{" "}
                    <strong
                      className={
                        priceImpact !== null && priceImpact > 5
                          ? "text-rose-400"
                          : "text-zinc-200"
                      }
                    >
                      {priceImpact !== null ? `${priceImpact.toFixed(2)}%` : "N/A"}
                    </strong>
                  </span>
                  <span>
                    Platform Fee:{" "}
                    {quote?.order?.feeBps !== undefined ? `${quote.order.feeBps} bps` : "Included"}
                  </span>
                  <span>Router: {quote?.order?.router ?? "Jupiter V2"}</span>
                </div>
              </div>

              {priceImpact !== null && priceImpact > 5 && (
                <div className="mt-4 rounded-xl border border-rose-500/40 bg-rose-500/10 p-3 text-xs text-rose-200">
                  High price impact ({priceImpact.toFixed(2)}%). Consider reducing your swap size.
                </div>
              )}

              {/* Actions: Tier 1 Simulate + Tier 3 Live Sign */}
              <div className="mt-6 grid gap-3 sm:grid-cols-2">
                <button
                  type="button"
                  disabled={simLoading}
                  onClick={() => void handleSimulate()}
                  className="rounded-xl border border-emerald-500/40 bg-emerald-500/10 px-4 py-3 text-sm font-semibold text-emerald-300 transition hover:bg-emerald-500/20 disabled:opacity-50"
                >
                  {simLoading ? "Simulating…" : "Simulate Swap (Dry-Run · $0)"}
                </button>

                <button
                  type="button"
                  disabled={execLoading || !connected}
                  onClick={() => void handleSignAndExecute()}
                  className="rounded-xl bg-emerald-500 px-4 py-3 text-sm font-semibold text-zinc-950 transition hover:bg-emerald-400 disabled:cursor-not-allowed disabled:opacity-50"
                >
                  {execLoading
                    ? "Waiting for Wallet / Landing…"
                    : connected
                      ? "Sign & Execute (Mainnet)"
                      : "Connect Wallet to Sign"}
                </button>
              </div>
              <p className="mt-2 text-center text-[11px] text-zinc-500">
                Non-custodial: Wrapped prepares the Jupiter quote, but only your wallet can sign.
              </p>
            </section>

            {/* Tier 1 Simulation Result */}
            {simResult && (
              <section className="rounded-2xl border border-emerald-500/30 bg-emerald-500/[0.06] p-5 text-sm">
                <h3 className="font-semibold text-emerald-300">
                  Dry-Run Simulation Verified (Tier 1)
                </h3>
                <p className="mt-1 text-xs text-zinc-300">{simResult.note}</p>
                {simResult.rpcSimulation && (
                  <div className="mt-3 space-y-2 rounded-xl bg-black/40 p-3 font-mono text-xs text-zinc-300">
                    <div>
                      RPC Status:{" "}
                      <span
                        className={
                          simResult.rpcSimulation.succeeded ? "text-emerald-400" : "text-amber-300"
                        }
                      >
                        {simResult.rpcSimulation.succeeded ? "PASSED" : "SIMULATED WITH BALANCE/STATE ERR"}
                      </span>
                      {simResult.rpcSimulation.unitsConsumed !== null &&
                        ` · Compute Units: ${simResult.rpcSimulation.unitsConsumed.toLocaleString()}`}
                    </div>
                    {simResult.rpcSimulation.logs.length > 0 && (
                      <pre className="max-h-36 overflow-auto whitespace-pre-wrap text-[11px] text-zinc-400">
                        {simResult.rpcSimulation.logs.join("\n")}
                      </pre>
                    )}
                  </div>
                )}
              </section>
            )}

            {/* Tier 3 Live Execution Result */}
            {execResult && (
              <section className="rounded-2xl border border-emerald-500/40 bg-emerald-500/10 p-5 text-sm">
                <h3 className="font-semibold text-emerald-200">
                  Swap Submission Status: {execResult.status}
                </h3>
                {execResult.signature && (
                  <p className="mt-2 font-mono text-xs text-zinc-200 break-all">
                    Signature: {execResult.signature}
                  </p>
                )}
                {execResult.solscanUrl && (
                  <a
                    href={execResult.solscanUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="mt-3 inline-block rounded-lg bg-emerald-500 px-3.5 py-2 text-xs font-semibold text-zinc-950 hover:bg-emerald-400"
                  >
                    View Transaction on Solscan →
                  </a>
                )}
              </section>
            )}
          </>
        )}
      </div>
    </AppShell>
  );
}
