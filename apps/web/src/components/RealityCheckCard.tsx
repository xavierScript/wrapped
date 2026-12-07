import { AlertOctagon, ArrowLeftRight, ShieldAlert, ShieldCheck, Waves } from "lucide-react";
import {
  formatUsd,
  type RoundTripExitTestResponse,
  type WhaleShockResponse,
} from "@/lib/api";

interface RealityCheckCardProps {
  exitTest?: RoundTripExitTestResponse | null;
  whaleShock?: WhaleShockResponse | null;
  riskLevel?: "LOW" | "MODERATE" | "HIGH" | "EXTREME";
  compact?: boolean;
}

export function RealityCheckCard({
  exitTest,
  whaleShock,
  riskLevel,
  compact = false,
}: RealityCheckCardProps) {
  const showExit =
    exitTest && exitTest.status !== "UNAVAILABLE" && exitTest.status !== "NATIVE_SOL";

  if (!showExit && !whaleShock) {
    return null;
  }

  const isExitTrap = exitTest?.status === "EXIT_TRAP";
  const isHighSlippage = exitTest?.status === "HIGH_SLIPPAGE";

  return (
    <section
      className={`surface-card rounded-2xl ${compact ? "p-4 sm:p-5" : "p-5 sm:p-6"}`}
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h2 className="text-sm font-semibold text-[#141518]">
            Plain-English Reality Check
          </h2>
          <p className="text-xs text-[#878A94]">
            Live buy-then-sell test and whale impact translated into real dollars
          </p>
        </div>
        <span className="font-mono text-[11px] text-[#878A94]">Jupiter V2 + CoinGecko</span>
      </div>

      <div className={`mt-4 grid gap-3.5 ${showExit && whaleShock ? "sm:grid-cols-2" : ""}`}>
        {showExit && exitTest && (
          <div
            className={`rounded-xl border p-4 ${
              isExitTrap
                ? "border-[#FECACA] bg-[#FEE2E2]/55"
                : isHighSlippage
                  ? "border-[#FED7AA] bg-[#FFEDD5]/50"
                  : "border-[#E7E5DE] bg-[#F8F7F4]"
            }`}
          >
            <div className="flex items-center justify-between gap-2">
              <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#141518]">
                <ArrowLeftRight className="h-3.5 w-3.5 text-[#0F5C4D]" strokeWidth={1.7} />
                <span>${exitTest.testAmountUsd} Round-Trip Exit Test</span>
              </span>

              {isExitTrap ? (
                <span className="inline-flex items-center gap-1 rounded-full bg-[#FEE2E2] px-2 py-0.5 text-[10px] font-semibold text-[#991B1B]">
                  <AlertOctagon className="h-3 w-3" strokeWidth={1.75} />
                  Exit Trap
                </span>
              ) : exitTest.status === "PASS" ? (
                <span className="inline-flex items-center gap-1 rounded-full bg-[#ECFDF3] px-2 py-0.5 text-[10px] font-semibold text-[#166534]">
                  <ShieldCheck className="h-3 w-3" strokeWidth={1.75} />
                  Exit Verified
                </span>
              ) : (
                <span className="inline-flex items-center gap-1 rounded-full bg-[#FEF9C3] px-2 py-0.5 text-[10px] font-semibold text-[#92400E]">
                  <ShieldAlert className="h-3 w-3" strokeWidth={1.75} />
                  Caution
                </span>
              )}
            </div>

            {exitTest.estimatedReturnUsd !== null && exitTest.roundTripRetentionPct !== null && (
              <div className="mt-3">
                <div className="flex items-baseline justify-between font-mono text-sm tabular-nums">
                  <span className="text-xs text-[#575A63]">
                    ${exitTest.testAmountUsd} in →
                  </span>
                  <span
                    className={`font-bold ${
                      isExitTrap
                        ? "text-[#991B1B]"
                        : isHighSlippage
                          ? "text-[#9A3412]"
                          : "text-[#166534]"
                    }`}
                  >
                    ~${exitTest.estimatedReturnUsd.toFixed(2)} back
                  </span>
                </div>
                <div className="mt-1.5 h-2 w-full overflow-hidden rounded-full bg-[#E7E5DE]">
                  <div
                    className={`h-full rounded-full ${
                      isExitTrap
                        ? "bg-[#B91C1C]"
                        : isHighSlippage
                          ? "bg-[#C2410C]"
                          : "bg-[#166534]"
                    }`}
                    style={{ width: `${Math.max(4, Math.min(100, exitTest.roundTripRetentionPct))}%` }}
                  />
                </div>
              </div>
            )}

            <p className="mt-2.5 text-xs leading-relaxed text-[#575A63]">{exitTest.summary}</p>
          </div>
        )}

        {whaleShock && (
          <div
            className={`rounded-xl border p-4 ${
              whaleShock.severity === "CRITICAL" && riskLevel !== "LOW"
                ? "border-[#FECACA] bg-[#FEE2E2]/55"
                : whaleShock.severity === "WARNING" ||
                    (whaleShock.severity === "CRITICAL" && riskLevel === "LOW")
                  ? "border-[#FDE68A] bg-[#FEF9C3]/40"
                  : "border-[#E7E5DE] bg-[#F8F7F4]"
            }`}
          >
            <div className="flex items-center justify-between gap-2">
              <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#141518]">
                <Waves className="h-3.5 w-3.5 text-[#0F5C4D]" strokeWidth={1.7} />
                <span>Whale vs. Pool Depth</span>
              </span>
              <span
                className={`font-mono text-xs font-bold tabular-nums ${
                  whaleShock.severity === "CRITICAL" && riskLevel !== "LOW"
                    ? "text-[#991B1B]"
                    : whaleShock.severity === "WARNING" ||
                        (whaleShock.severity === "CRITICAL" && riskLevel === "LOW")
                      ? "text-[#92400E]"
                      : "text-[#166534]"
                }`}
              >
                {whaleShock.whaleToLiquidityMultiple}× pool
              </span>
            </div>

            <div className="mt-3 flex items-center justify-between rounded-lg bg-white/80 px-3 py-2 font-mono text-[11px] tabular-nums ring-1 ring-[#E7E5DE]">
              <div>
                <span className="block text-[10px] font-sans text-[#878A94]">#1 Non-Pool Wallet</span>
                <strong className="text-[#141518]">{formatUsd(whaleShock.topHolderValueUsd)}</strong>
              </div>
              <span className="text-[#878A94]">vs</span>
              <div className="text-right">
                <span className="block text-[10px] font-sans text-[#878A94]">Total Pool Liquidity</span>
                <strong className="text-[#141518]">{formatUsd(whaleShock.poolLiquidityUsd)}</strong>
              </div>
            </div>

            <p className="mt-2.5 text-xs leading-relaxed text-[#575A63]">
              {whaleShock.summary}
              {whaleShock.severity === "CRITICAL" && riskLevel === "LOW"
                ? " For established CoinGecko-listed tokens, large unlabeled addresses are often DAO treasuries, vesting vaults, or exchange cold storage."
                : ""}
            </p>
          </div>
        )}
      </div>
    </section>
  );
}
