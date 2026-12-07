import { ImageResponse } from "next/og";
import {
  BOT_API_URL,
  formatPrice,
  formatUsd,
  type RiskLevel,
  type TokenInvestigationResponse,
} from "@/lib/api";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

function riskPalette(level: RiskLevel) {
  switch (level) {
    case "LOW":
      return { bg: "#ECFDF3", fg: "#166534", border: "#BBF7D0", label: "LOW RISK" };
    case "MODERATE":
      return { bg: "#FEF9C3", fg: "#92400E", border: "#FDE68A", label: "MODERATE RISK" };
    case "HIGH":
      return { bg: "#FFEDD5", fg: "#9A3412", border: "#FED7AA", label: "HIGH RISK" };
    case "EXTREME":
      return { bg: "#FEE2E2", fg: "#991B1B", border: "#FECACA", label: "EXTREME RISK" };
  }
}

export async function GET(
  _request: Request,
  context: { params: Promise<{ address: string }> },
) {
  const { address } = await context.params;
  const res = await fetch(`${BOT_API_URL}/api/token/${encodeURIComponent(address)}`, {
    cache: "no-store",
  });

  if (!res.ok) {
    return new Response("Could not load token data for card", { status: 404 });
  }

  const report = (await res.json()) as TokenInvestigationResponse;
  const risk = riskPalette(report.skeptic.riskLevel);

  const exitHeadline =
    report.exitTest && report.exitTest.estimatedReturnUsd !== null
      ? `$${report.exitTest.testAmountUsd} → ~$${report.exitTest.estimatedReturnUsd.toFixed(2)}`
      : report.exitTest?.status === "EXIT_TRAP"
        ? "EXIT TRAP"
        : "N/A";

  const whaleHeadline = report.whaleShock
    ? `${report.whaleShock.whaleToLiquidityMultiple}× pool`
    : "N/A";

  const truncatedSummary =
    report.skepticVerdict.length > 165
      ? `${report.skepticVerdict.slice(0, 162)}…`
      : report.skepticVerdict;

  return new ImageResponse(
    (
      <div
        style={{
          width: "1200px",
          height: "630px",
          backgroundColor: "#F8F7F4",
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          padding: "44px",
          fontFamily: "sans-serif",
          color: "#141518",
        }}
      >
        {/* Inner Editorial Frame */}
        <div
          style={{
            flex: 1,
            backgroundColor: "#FFFFFF",
            border: "2px solid #E7E5DE",
            borderRadius: "28px",
            padding: "40px 44px",
            display: "flex",
            flexDirection: "column",
            justifyContent: "space-between",
          }}
        >
          {/* Top Brand + Risk Row */}
          <div
            style={{
              display: "flex",
              flexDirection: "row",
              justifyContent: "space-between",
              alignItems: "center",
            }}
          >
            <div style={{ display: "flex", flexDirection: "row", alignItems: "center", gap: "14px" }}>
              <div
                style={{
                  width: "38px",
                  height: "38px",
                  borderRadius: "10px",
                  backgroundColor: "#0F5C4D",
                  color: "#F8F7F4",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  fontSize: "20px",
                  fontWeight: 800,
                }}
              >
                W
              </div>
              <div style={{ display: "flex", flexDirection: "column" }}>
                <span style={{ fontSize: "20px", fontWeight: 800, color: "#141518" }}>
                  Wrapped · Pre-Swap Check
                </span>
                <span style={{ fontSize: "14px", color: "#878A94" }}>
                  {report.address.slice(0, 10)}…{report.address.slice(-8)} · Solana
                </span>
              </div>
            </div>

            <div
              style={{
                display: "flex",
                flexDirection: "row",
                alignItems: "center",
                backgroundColor: risk.bg,
                color: risk.fg,
                border: `2px solid ${risk.border}`,
                borderRadius: "999px",
                padding: "10px 22px",
                fontSize: "18px",
                fontWeight: 800,
              }}
            >
              {risk.label} · {report.skeptic.riskScore}/100
            </div>
          </div>

          {/* Token Identity + Price */}
          <div
            style={{
              display: "flex",
              flexDirection: "row",
              justifyContent: "space-between",
              alignItems: "flex-end",
              marginTop: "12px",
            }}
          >
            <div style={{ display: "flex", flexDirection: "column" }}>
              <span style={{ fontSize: "48px", fontWeight: 800, letterSpacing: "-1px" }}>
                {report.market.name} ({report.market.symbol})
              </span>
            </div>
            <div style={{ display: "flex", flexDirection: "column", alignItems: "flex-end" }}>
              <span style={{ fontSize: "40px", fontWeight: 800, color: "#0F5C4D" }}>
                {formatPrice(report.market.priceUsd)}
              </span>
              <span
                style={{
                  fontSize: "18px",
                  fontWeight: 700,
                  color: (report.market.priceChange24hPct ?? 0) >= 0 ? "#166534" : "#991B1B",
                }}
              >
                {report.market.priceChange24hPct !== null
                  ? `${report.market.priceChange24hPct > 0 ? "+" : ""}${report.market.priceChange24hPct.toFixed(2)}% (24h)`
                  : "24h N/A"}
              </span>
            </div>
          </div>

          {/* 4 Key Metrics Strip */}
          <div
            style={{
              display: "flex",
              flexDirection: "row",
              gap: "16px",
              marginTop: "16px",
            }}
          >
            {[
              { label: "Pool Liquidity", value: formatUsd(report.liquidity.totalLiquidityUsd) },
              {
                label: "Top 10 Holders",
                value:
                  report.security.top10HolderPct !== null
                    ? `${report.security.top10HolderPct.toFixed(1)}%`
                    : "N/A",
              },
              { label: "$100 Round-Trip", value: exitHeadline },
              { label: "Whale vs. Pool", value: whaleHeadline },
            ].map((m) => (
              <div
                key={m.label}
                style={{
                  flex: 1,
                  backgroundColor: "#F8F7F4",
                  border: "1px solid #E7E5DE",
                  borderRadius: "16px",
                  padding: "16px 20px",
                  display: "flex",
                  flexDirection: "column",
                }}
              >
                <span style={{ fontSize: "14px", color: "#878A94", fontWeight: 600 }}>
                  {m.label}
                </span>
                <span
                  style={{
                    fontSize: "24px",
                    fontWeight: 800,
                    color: "#141518",
                    marginTop: "6px",
                  }}
                >
                  {m.value}
                </span>
              </div>
            ))}
          </div>

          {/* Skeptic Callout */}
          <div
            style={{
              marginTop: "16px",
              backgroundColor: "#FFFBEB",
              border: "1px solid #FDE68A",
              borderLeft: "6px solid #B45309",
              borderRadius: "14px",
              padding: "16px 20px",
              display: "flex",
              flexDirection: "column",
            }}
          >
            <span style={{ fontSize: "14px", fontWeight: 800, color: "#92400E" }}>
              SKEPTIC CHECK
            </span>
            <span
              style={{
                fontSize: "19px",
                color: "#78350F",
                marginTop: "4px",
                lineHeight: 1.35,
              }}
            >
              {truncatedSummary}
            </span>
          </div>

          {/* Footer Attribution */}
          <div
            style={{
              display: "flex",
              flexDirection: "row",
              justifyContent: "space-between",
              alignItems: "center",
              marginTop: "12px",
              borderTop: "1px solid #F1EFEA",
              paddingTop: "14px",
              fontSize: "15px",
              color: "#575A63",
            }}
          >
            <span>Wrapped · Non-custodial Solana Intelligence</span>
            <span style={{ fontWeight: 700, color: "#0F5C4D" }}>Data powered by CoinGecko</span>
          </div>
        </div>
      </div>
    ),
    { width: 1200, height: 630 },
  );
}
