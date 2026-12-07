import { ImageResponse } from "next/og";
import { BOT_API_URL } from "@/lib/api";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

interface GroupDigestPayload {
  windowDays: number;
  totalChecks: number;
  uniqueTokens: number;
  highRiskFlaggedCount: number;
  rugsDodgedCount: number;
  bestCall: { symbol: string; priceChangePct: number | null } | null;
  worstDrop: { symbol: string; priceChangePct: number | null } | null;
  headline: string;
}

export async function GET(
  request: Request,
  context: { params: Promise<{ chatId: string }> },
) {
  const { chatId } = await context.params;
  const { searchParams } = new URL(request.url);
  const days = searchParams.get("days") ?? "7";

  const res = await fetch(
    `${BOT_API_URL}/api/digest/group/${encodeURIComponent(chatId)}?days=${encodeURIComponent(days)}`,
    { cache: "no-store" },
  );

  if (!res.ok) {
    return new Response("Could not load group digest for card", { status: 404 });
  }

  const digest = (await res.json()) as GroupDigestPayload;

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
                Your Group’s Week — Wrapped
              </span>
            </div>

            <span
              style={{
                backgroundColor: "#EBF5F2",
                color: "#0F5C4D",
                border: "1px solid #BBF7D0",
                borderRadius: "999px",
                padding: "8px 18px",
                fontSize: "16px",
                fontWeight: 700,
              }}
            >
              Last {digest.windowDays} Days · Live Backtest
            </span>
          </div>

          {/* Big Headline */}
          <div style={{ display: "flex", flexDirection: "column", marginTop: "8px" }}>
            <span
              style={{
                fontSize: "40px",
                fontWeight: 800,
                lineHeight: 1.18,
                letterSpacing: "-0.8px",
                color: "#141518",
              }}
            >
              {digest.headline}
            </span>
          </div>

          {/* 4 Impact Tiles */}
          <div style={{ display: "flex", flexDirection: "row", gap: "18px" }}>
            {[
              {
                label: "Tokens Checked",
                value: String(digest.uniqueTokens),
                sub: `${digest.totalChecks} total checks`,
                accent: "#141518",
              },
              {
                label: "High Risk Flagged",
                value: String(digest.highRiskFlaggedCount),
                sub: "Skeptic warnings",
                accent: "#9A3412",
              },
              {
                label: "Rugs Dodged",
                value: String(digest.rugsDodgedCount),
                sub: "Dropped 30%+ after warning",
                accent: "#166534",
              },
              {
                label: "Top Group Call",
                value: digest.bestCall ? digest.bestCall.symbol : "—",
                sub:
                  digest.bestCall?.priceChangePct !== null &&
                  digest.bestCall?.priceChangePct !== undefined
                    ? `+${digest.bestCall.priceChangePct.toFixed(1)}% since check`
                    : "Keep checking together",
                accent: "#0F5C4D",
              },
            ].map((tile) => (
              <div
                key={tile.label}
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
                  {tile.label}
                </span>
                <span
                  style={{
                    fontSize: "38px",
                    fontWeight: 800,
                    color: tile.accent,
                    marginTop: "8px",
                  }}
                >
                  {tile.value}
                </span>
                <span style={{ fontSize: "14px", color: "#575A63", marginTop: "6px" }}>
                  {tile.sub}
                </span>
              </div>
            ))}
          </div>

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
            <span>Community Memory · Private to your Telegram group</span>
            <span style={{ fontWeight: 700, color: "#0F5C4D" }}>Data powered by CoinGecko</span>
          </div>
        </div>
      </div>
    ),
    { width: 1200, height: 630 },
  );
}
