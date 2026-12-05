import { InlineKeyboard } from "grammy";
import {
  COINGECKO_ATTRIBUTION,
  formatCompactPrice,
  type RiskLevel,
  type SnapshotDiff,
  type TokenComparisonReport,
  type TokenInvestigationReport,
  type WalletReport,
} from "@wrapped/core";

export function escapeHtml(input: string): string {
  return input
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function formatUsd(val: number | null): string {
  if (val === null) return "N/A";
  const abs = Math.abs(val);
  const sign = val < 0 ? "-" : "";
  if (abs >= 1_000_000_000) return `${sign}$${(abs / 1_000_000_000).toFixed(2)}B`;
  if (abs >= 1_000_000) return `${sign}$${(abs / 1_000_000).toFixed(2)}M`;
  if (abs >= 1_000) return `${sign}$${(abs / 1_000).toFixed(1)}K`;
  return `${sign}$${abs.toFixed(2)}`;
}

function formatPct(val: number | null, showPlus = true): string {
  if (val === null) return "N/A";
  const prefix = showPlus && val > 0 ? "+" : "";
  return `${prefix}${val.toFixed(2)}%`;
}

function riskBadge(level: RiskLevel): string {
  switch (level) {
    case "LOW":
      return "🟢 LOW RISK";
    case "MODERATE":
      return "🟡 MODERATE RISK";
    case "HIGH":
      return "🟠 HIGH RISK";
    case "EXTREME":
      return "🔴 EXTREME RISK";
  }
}

function formatPoolAge(hours: number | null): string {
  if (hours === null) return "Unknown";
  if (hours < 24) return `${hours.toFixed(1)}h`;
  const days = Math.floor(hours / 24);
  if (days < 365) return `${days}d`;
  return `${(days / 365).toFixed(1)}y`;
}

function authorityLabel(active: boolean | null): string {
  if (active === null) return "Unknown";
  return active ? "⚠️ Active" : "✅ Revoked";
}

export function attributionFooter(): string {
  return `<i><a href="${COINGECKO_ATTRIBUTION.url}">${COINGECKO_ATTRIBUTION.label}</a> · Risk indicators are not financial advice.</i>`;
}

export function formatInvestigationCard(
  report: TokenInvestigationReport,
  memoryDiff?: SnapshotDiff | null,
): string {
  const { market, liquidity, security, skeptic } = report;
  const priceStr = market.priceUsd !== null ? `$${formatCompactPrice(market.priceUsd)}` : "N/A";
  const headerTag = report.deepMode ? "🔍 <b>Deep Investigation</b>" : "🧪 <b>Pre-Swap Check</b>";

  const lines: string[] = [
    `${headerTag} — <b>${escapeHtml(market.name)} (${escapeHtml(market.symbol)})</b>`,
    `<code>${escapeHtml(report.address)}</code>`,
    "",
    `<b>Verdict:</b> ${riskBadge(skeptic.riskLevel)} (${skeptic.riskScore}/100)`,
    "",
    `📊 <b>Market</b>: ${priceStr} (${formatPct(market.priceChange24hPct)} 24h) · FDV ${formatUsd(market.fdvUsd)} · Vol ${formatUsd(market.volume24hUsd)}`,
    `💧 <b>Liquidity</b>: ${formatUsd(liquidity.totalLiquidityUsd)} · Pool age ${formatPoolAge(liquidity.topPoolAgeHours)}${
      liquidity.sellPressurePct !== null
        ? ` · Recent sells ${liquidity.sellPressurePct.toFixed(0)}%`
        : ""
    }`,
    `🛡 <b>Security</b>: GT ${security.gtScore !== null ? `${security.gtScore.toFixed(0)}/100` : "N/A"} · Mint ${authorityLabel(security.mintAuthorityActive)} · Freeze ${authorityLabel(security.freezeAuthorityActive)}`,
    `👥 <b>Holders</b>: ${
      security.holderCount !== null ? security.holderCount.toLocaleString() : "N/A"
    }${
      security.top10HolderPct !== null
        ? ` · Top 10 own <b>${security.top10HolderPct.toFixed(1)}%</b>`
        : ""
    }`,
    "",
    `💬 <b>Summary</b>`,
    escapeHtml(report.plainEnglishSummary),
    "",
    `🧐 <b>Skeptic Check</b>`,
    escapeHtml(report.skepticVerdict),
  ];

  if (skeptic.redFlags.length > 0) {
    lines.push("");
    lines.push("<b>Key Watchouts:</b>");
    for (const flag of skeptic.redFlags.slice(0, report.deepMode ? 6 : 3)) {
      const icon = flag.severity === "critical" ? "🚨" : "⚠️";
      lines.push(`${icon} ${escapeHtml(flag.message)}`);
    }
  }

  if (report.deepMode && security.topHolders.length > 0) {
    lines.push("");
    lines.push("<b>Top 3 Holders:</b>");
    for (const h of security.topHolders.slice(0, 3)) {
      const short = `${h.address.slice(0, 4)}…${h.address.slice(-4)}`;
      const label = h.label ? ` (${escapeHtml(h.label)})` : "";
      const pnl = h.unrealizedPnlPct !== null ? ` · uPnL ${formatPct(h.unrealizedPnlPct)}` : "";
      lines.push(
        `• #${h.rank} <code>${short}</code>${label}: ${h.percentage?.toFixed(2) ?? "?"}%${pnl}`,
      );
    }
  }

  if (memoryDiff && memoryDiff.bullets.length > 0) {
    lines.push("");
    lines.push(
      `🧠 <b>Since last check (${escapeHtml(memoryDiff.elapsedLabel)}):</b> ${escapeHtml(memoryDiff.bullets.join(" · "))}`,
    );
  }

  if (skeptic.dataLimitations.length > 0) {
    lines.push("");
    lines.push(`<i>Note: ${escapeHtml(skeptic.dataLimitations[0] ?? "")}</i>`);
  }

  lines.push("");
  lines.push(attributionFooter());

  return lines.join("\n");
}

export function formatComparisonCard(report: TokenComparisonReport): string {
  const { tokenA, tokenB } = report;
  const priceA =
    tokenA.market.priceUsd !== null ? `$${formatCompactPrice(tokenA.market.priceUsd)}` : "N/A";
  const priceB =
    tokenB.market.priceUsd !== null ? `$${formatCompactPrice(tokenB.market.priceUsd)}` : "N/A";

  const lines: string[] = [
    `⚖️ <b>Comparison: ${escapeHtml(tokenA.market.symbol)} vs ${escapeHtml(tokenB.market.symbol)}</b>`,
    "",
    `<b>${escapeHtml(tokenA.market.symbol)}</b> — ${riskBadge(tokenA.skeptic.riskLevel)} (${tokenA.skeptic.riskScore}/100)`,
    `• Price: ${priceA} (${formatPct(tokenA.market.priceChange24hPct)} 24h) · Liq: ${formatUsd(tokenA.liquidity.totalLiquidityUsd)} · Top 10: ${tokenA.security.top10HolderPct !== null ? `${tokenA.security.top10HolderPct.toFixed(1)}%` : "N/A"}`,
    "",
    `<b>${escapeHtml(tokenB.market.symbol)}</b> — ${riskBadge(tokenB.skeptic.riskLevel)} (${tokenB.skeptic.riskScore}/100)`,
    `• Price: ${priceB} (${formatPct(tokenB.market.priceChange24hPct)} 24h) · Liq: ${formatUsd(tokenB.liquidity.totalLiquidityUsd)} · Top 10: ${tokenB.security.top10HolderPct !== null ? `${tokenB.security.top10HolderPct.toFixed(1)}%` : "N/A"}`,
    "",
    `💬 <b>Takeaway</b>`,
    escapeHtml(report.plainEnglishComparison),
    "",
    attributionFooter(),
  ];

  return lines.join("\n");
}

export function formatWalletCard(report: WalletReport): string {
  const short = `${report.address.slice(0, 6)}…${report.address.slice(-6)}`;
  const lines: string[] = [
    `👛 <b>Solana Wallet Overview</b> (<code>${escapeHtml(short)}</code>)`,
    "",
    `💰 <b>Est. Balance:</b> ${formatUsd(report.totalBalanceUsd)}`,
    `📈 <b>Realized PnL:</b> ${formatUsd(report.realizedPnlUsd)} · <b>Unrealized PnL:</b> ${formatUsd(report.unrealizedPnlUsd)}`,
  ];

  if (report.winRatePct !== null) {
    lines.push(`🎯 <b>Win Rate:</b> ${report.winRatePct.toFixed(1)}%`);
  }

  if (report.topHoldings.length > 0) {
    lines.push("");
    lines.push("<b>Top Holdings:</b>");
    for (const h of report.topHoldings.slice(0, 5)) {
      const qty =
        h.amount !== null
          ? h.amount.toLocaleString("en-US", { maximumFractionDigits: 4 })
          : "?";
      lines.push(`• <b>${escapeHtml(h.symbol)}</b>: ${qty} (${formatUsd(h.valueUsd)})`);
    }
  } else {
    lines.push("");
    lines.push("<i>No tracked token holdings were returned for this wallet.</i>");
  }

  if (report.dataNotes.length > 0) {
    lines.push("");
    lines.push(`<i>${escapeHtml(report.dataNotes.join(" "))}</i>`);
  }

  lines.push("");
  lines.push(attributionFooter());
  return lines.join("\n");
}

export function buildTokenKeyboard(address: string, webAppUrl: string): InlineKeyboard {
  const kb = new InlineKeyboard()
    .text("🔍 Deep Dive", `deep:${address}`)
    .text("⚖️ vs SOL", `cmp:${address}`)
    .row()
    .text("👁 Watch", `watch:${address}`)
    .text("💱 Quote 0.1 SOL", `quote:${address}`);

  // Telegram rejects http://localhost URLs on inline keyboard buttons; attach URL button only on HTTPS
  if (webAppUrl.startsWith("https://")) {
    kb.row().url("🌐 Open Companion Card", `${webAppUrl.replace(/\/$/, "")}/token/${address}`);
  }

  return kb;
}
