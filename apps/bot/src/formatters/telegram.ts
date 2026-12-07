import { InlineKeyboard } from "grammy";
import {
  COINGECKO_ATTRIBUTION,
  formatCompactPrice,
  type GroupWrappedDigest,
  type RiskLevel,
  type SnapshotDiff,
  type TokenComparisonReport,
  type TokenInvestigationReport,
  type WalletReport,
  type WalletWrappedDigest,
} from "@wrapped/core";

export function escapeHtml(input: string): string {
  return input
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

/**
 * Safely converts LLM Markdown (**bold**, *italic*, `code`, headings, bullets)
 * into valid Telegram HTML without allowing raw HTML injection.
 */
export function markdownToTelegramHtml(input: string): string {
  // 1. Escape raw HTML first so untrusted text can never break Telegram's HTML parser
  let out = escapeHtml(input.trim());

  // 2. Extract fenced code blocks first so their contents aren't transformed
  const codeBlocks: string[] = [];
  out = out.replace(/```[a-zA-Z0-9_-]*\n?([\s\S]*?)```/g, (_m, code: string) => {
    const idx = codeBlocks.length;
    codeBlocks.push(`<pre>${code.trim()}</pre>`);
    return `%%CODEBLOCK_${idx}%%`;
  });

  // 3. Extract inline `code` spans
  const inlineCodes: string[] = [];
  out = out.replace(/`([^`\n]+)`/g, (_m, code: string) => {
    const idx = inlineCodes.length;
    inlineCodes.push(`<code>${code}</code>`);
    return `%%INLINECODE_${idx}%%`;
  });

  // 4. Convert headings (### Heading -> <b>Heading</b>)
  out = out.replace(/^#{1,6}\s+(.+)$/gm, "<b>$1</b>");

  // 5. Convert bold (**text** and __text__) -> <b>text</b>
  out = out.replace(/\*\*([^*\n]+?)\*\*/g, "<b>$1</b>");
  out = out.replace(/__([^_\n]+?)__/g, "<b>$1</b>");

  // 6. Convert single-asterisk italic (*text*) when not a list bullet
  out = out.replace(/(^|[^\w*])\*([^*\n]+?)\*(?!\*)/g, "$1<i>$2</i>");

  // 7. Convert nested and top-level markdown list bullets (- item / * item)
  out = out.replace(/^[ \t]{2,}[-*]\s+/gm, "  ◦ ");
  out = out.replace(/^[-*]\s+/gm, "• ");

  // 8. Strip any stray unmatched double asterisks
  out = out.replace(/\*\*/g, "");

  // 9. Restore inline code and code blocks
  out = out.replace(/%%INLINECODE_(\d+)%%/g, (_m, i: string) => inlineCodes[Number(i)] ?? "");
  out = out.replace(/%%CODEBLOCK_(\d+)%%/g, (_m, i: string) => codeBlocks[Number(i)] ?? "");

  return out;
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
  ];

  // Plain-English Reality Check (Round-Trip Exit Test + Whale Shock)
  const realityLines: string[] = [];
  if (report.exitTest && report.exitTest.status !== "UNAVAILABLE" && report.exitTest.status !== "NATIVE_SOL") {
    if (report.exitTest.status === "EXIT_TRAP") {
      realityLines.push(`🚨 <b>Exit Trap Test:</b> ${escapeHtml(report.exitTest.summary)}`);
    } else if (
      report.exitTest.estimatedReturnUsd !== null &&
      report.exitTest.roundTripLossPct !== null
    ) {
      realityLines.push(
        `🔁 <b>$${report.exitTest.testAmountUsd} Round-Trip:</b> ~$${report.exitTest.estimatedReturnUsd.toFixed(2)} back (${report.exitTest.roundTripLossPct.toFixed(1)}% cost)`,
      );
    } else {
      realityLines.push(`🔁 <b>Round-Trip Test:</b> ${escapeHtml(report.exitTest.summary)}`);
    }
  }
  if (report.whaleShock) {
    const icon = report.whaleShock.severity === "CRITICAL" ? "🚨" : "🐋";
    realityLines.push(
      `${icon} <b>Whale vs. Pool:</b> #1 holder = <b>${report.whaleShock.whaleToLiquidityMultiple}×</b> pool liquidity`,
    );
  }
  if (realityLines.length > 0) {
    lines.push(...realityLines);
  }

  lines.push(
    "",
    `💬 <b>Summary</b>`,
    markdownToTelegramHtml(report.plainEnglishSummary),
    "",
    `🧐 <b>Skeptic Check</b>`,
    markdownToTelegramHtml(report.skepticVerdict),
  );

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
    markdownToTelegramHtml(report.plainEnglishComparison),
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

export function formatGroupWrappedCard(digest: GroupWrappedDigest): string {
  const lines: string[] = [
    `🎁 <b>Your Group’s Week — Wrapped</b> (Last ${digest.windowDays}d)`,
    "",
    escapeHtml(digest.headline),
    "",
    `• Tokens checked: <b>${digest.uniqueTokens}</b> (${digest.totalChecks} checks)`,
    `• High-risk flagged: <b>${digest.highRiskFlaggedCount}</b>`,
    `• Rugs dodged (30%+ drop after warning): <b>${digest.rugsDodgedCount}</b>`,
  ];

  if (digest.bestCall && digest.bestCall.priceChangePct !== null) {
    lines.push(
      `• 🏆 Top group spot: <b>${escapeHtml(digest.bestCall.symbol)}</b> (+${digest.bestCall.priceChangePct.toFixed(1)}%)`,
    );
  }

  if (digest.rugsDodged.length > 0) {
    lines.push(
      `• 🚨 Dodged: ${digest.rugsDodged
        .slice(0, 3)
        .map((r) => `<b>${escapeHtml(r.symbol)}</b> (${r.priceChangePct?.toFixed(0) ?? "?"}%)`)
        .join(", ")}`,
    );
  }

  lines.push("", attributionFooter());
  return lines.join("\n");
}

export function formatWalletWrappedCard(digest: WalletWrappedDigest): string {
  const { wallet } = digest;
  const short = `${digest.address.slice(0, 6)}…${digest.address.slice(-6)}`;
  const lines: string[] = [
    `🎁 <b>Solana Wallet — Wrapped</b> (<code>${escapeHtml(short)}</code>)`,
    "",
    escapeHtml(digest.headline),
    "",
    `• Est. Balance: <b>${formatUsd(wallet.totalBalanceUsd)}</b>`,
    `• Realized PnL: <b>${formatUsd(wallet.realizedPnlUsd)}</b> · Unrealized: <b>${formatUsd(wallet.unrealizedPnlUsd)}</b>`,
  ];

  if (wallet.winRatePct !== null) {
    lines.push(`• Win Rate: <b>${wallet.winRatePct.toFixed(1)}%</b>`);
  }
  if (digest.recentTradeCount !== null) {
    lines.push(`• Recent tracked trades: <b>${digest.recentTradeCount}</b>`);
  }

  lines.push("", attributionFooter());
  return lines.join("\n");
}

export function buildTokenKeyboard(
  address: string,
  webAppUrl: string,
  isPrivateChat = false,
): InlineKeyboard {
  const kb = new InlineKeyboard()
    .text("🔍 Deep Dive", `deep:${address}`)
    .text("⚖️ vs SOL", `cmp:${address}`)
    .row()
    .text("👁 Watch", `watch:${address}`)
    .text("💱 Quote 0.1 SOL", `quote:${address}`)
    .row()
    .text("🖼 Share Card", `card:${address}`);

  // Telegram supports native Mini App `web_app` inline buttons in private chats,
  // while groups require standard HTTPS `url` buttons.
  if (webAppUrl.startsWith("https://")) {
    const targetUrl = `${webAppUrl.replace(/\/$/, "")}/token/${address}`;
    if (isPrivateChat) {
      kb.webApp("🌐 Open Dossier", targetUrl);
    } else {
      kb.url("🌐 Open Dossier", targetUrl);
    }
  }

  return kb;
}
