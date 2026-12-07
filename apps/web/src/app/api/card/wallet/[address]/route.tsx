import { ImageResponse } from "next/og";
import { BOT_API_URL, formatUsd, type WalletReportResponse } from "@/lib/api";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

interface WalletDigestPayload {
  address: string;
  wallet: WalletReportResponse;
  recentTradeCount: number | null;
  headline: string;
}

export async function GET(
  _request: Request,
  context: { params: Promise<{ address: string }> },
) {
  const { address } = await context.params;
  const res = await fetch(`${BOT_API_URL}/api/digest/wallet/${encodeURIComponent(address)}`, {
    cache: "no-store",
  });

  if (!res.ok) {
    return new Response("Could not load wallet digest for card", { status: 404 });
  }

  const digest = (await res.json()) as WalletDigestPayload;
  const { wallet } = digest;

  return new ImageResponse(
    (
      <div
        style={{
          width: "1200px",
          height: "630px",
          backgroundColor: "#F8F7F4",
          display: "flex",
          flexDirection: "column",
          padding: "44px",
          fontFamily: "sans-serif",
          color: "#141518",
        }}
      >
        <div
          style={{
            flex: 1,
            backgroundColor: "#FFFFFF",
            border: "2px solid #E7E5DE",
            borderRadius: "28px",
            padding: "42px 46px",
            display: "flex",
            flexDirection: "column",
            justifyContent: "space-between",
          }}
        >
          {/* Header */}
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
                  width: "40px",
                  height: "40px",
                  borderRadius: "10px",
                  backgroundColor: "#0F5C4D",
                  color: "#F8F7F4",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  fontSize: "22px",
                  fontWeight: 800,
                }}
              >
                W
              </div>
              <span style={{ fontSize: "22px", fontWeight: 800, color: "#0F5C4D" }}>
                Solana Wallet — Wrapped
              </span>
            </div>

            <span
              style={{
                backgroundColor: "#F8F7F4",
                border: "1px solid #E7E5DE",
                borderRadius: "999px",
                padding: "8px 18px",
                fontSize: "16px",
                fontWeight: 700,
                color: "#575A63",
              }}
            >
              {address.slice(0, 8)}…{address.slice(-6)}
            </span>
          </div>

          {/* Headline */}
          <span
            style={{
              fontSize: "38px",
              fontWeight: 800,
              lineHeight: 1.2,
              letterSpacing: "-0.8px",
              color: "#141518",
            }}
          >
            {digest.headline}
          </span>

          {/* 4 Metric Tiles */}
          <div style={{ display: "flex", flexDirection: "row", gap: "18px" }}>
            {[
              {
                label: "Est. Balance",
                value: formatUsd(wallet.totalBalanceUsd),
                color: "#141518",
              },
              {
                label: "Realized PnL",
                value: formatUsd(wallet.realizedPnlUsd),
                color: (wallet.realizedPnlUsd ?? 0) >= 0 ? "#166534" : "#991B1B",
              },
              {
                label: "Unrealized PnL",
                value: formatUsd(wallet.unrealizedPnlUsd),
                color: (wallet.unrealizedPnlUsd ?? 0) >= 0 ? "#166534" : "#991B1B",
              },
              {
                label: "Win Rate",
                value: wallet.winRatePct !== null ? `${wallet.winRatePct.toFixed(1)}%` : "N/A",
                color: "#0F5C4D",
              },
            ].map((m) => (
              <div
                key={m.label}
                style={{
                  flex: 1,
                  backgroundColor: "#F8F7F4",
                  border: "1px solid #E7E5DE",
                  borderRadius: "18px",
                  padding: "20px",
                  display: "flex",
                  flexDirection: "column",
                }}
              >
                <span style={{ fontSize: "14px", fontWeight: 700, color: "#878A94" }}>
                  {m.label}
                </span>
                <span
                  style={{
                    fontSize: "32px",
                    fontWeight: 800,
                    color: m.color,
                    marginTop: "10px",
                  }}
                >
                  {m.value}
                </span>
              </div>
            ))}
          </div>

          {/* Top Holdings Row */}
          {wallet.topHoldings.length > 0 && (
            <div style={{ display: "flex", flexDirection: "row", gap: "12px", alignItems: "center" }}>
              <span style={{ fontSize: "15px", fontWeight: 700, color: "#878A94" }}>
                Top holdings:
              </span>
              {wallet.topHoldings.slice(0, 4).map((h, idx) => (
                <span
                  key={`${h.symbol}-${idx}`}
                  style={{
                    backgroundColor: "#F1EFEA",
                    borderRadius: "10px",
                    padding: "6px 14px",
                    fontSize: "15px",
                    fontWeight: 700,
                    color: "#141518",
                  }}
                >
                  {h.symbol} · {formatUsd(h.valueUsd)}
                </span>
              ))}
            </div>
          )}

          {/* Footer */}
          <div
            style={{
              display: "flex",
              flexDirection: "row",
              justifyContent: "space-between",
              alignItems: "center",
              borderTop: "1px solid #F1EFEA",
              paddingTop: "16px",
              fontSize: "15px",
              color: "#575A63",
            }}
          >
            <span>Wrapped · Plain-English Solana Wallet Intelligence</span>
            <span style={{ fontWeight: 700, color: "#0F5C4D" }}>Data powered by CoinGecko</span>
          </div>
        </div>
      </div>
    ),
    { width: 1200, height: 630 },
  );
}
