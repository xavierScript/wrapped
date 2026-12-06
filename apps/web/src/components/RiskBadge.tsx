import type { RiskLevel } from "@/lib/api";

export const RISK_STYLES: Record<
  RiskLevel,
  {
    badge: string;
    bar: string;
    dot: string;
    label: string;
  }
> = {
  LOW: {
    badge: "bg-[#ECFDF3] text-[#166534] border-[#BBF7D0]",
    bar: "bg-[#166534]",
    dot: "bg-[#166534]",
    label: "Low Risk",
  },
  MODERATE: {
    badge: "bg-[#FEF9C3] text-[#92400E] border-[#FDE68A]",
    bar: "bg-[#B45309]",
    dot: "bg-[#B45309]",
    label: "Moderate Risk",
  },
  HIGH: {
    badge: "bg-[#FFEDD5] text-[#9A3412] border-[#FED7AA]",
    bar: "bg-[#C2410C]",
    dot: "bg-[#C2410C]",
    label: "High Risk",
  },
  EXTREME: {
    badge: "bg-[#FEE2E2] text-[#991B1B] border-[#FECACA]",
    bar: "bg-[#B91C1C]",
    dot: "bg-[#B91C1C]",
    label: "Extreme Risk",
  },
};

export function RiskBadge({
  level,
  score,
  compact = false,
}: {
  level: RiskLevel;
  score: number;
  compact?: boolean;
}) {
  const s = RISK_STYLES[level];
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-xs font-semibold tabular-nums ${s.badge}`}
    >
      <span className={`h-1.5 w-1.5 rounded-full ${s.dot}`} />
      <span>{s.label}</span>
      {!compact && <span className="opacity-75">· {score}/100</span>}
    </span>
  );
}

export function RiskMeterBar({ level, score }: { level: RiskLevel; score: number }) {
  const s = RISK_STYLES[level];
  const clamped = Math.max(4, Math.min(100, score));
  return (
    <div className="space-y-1.5">
      <div className="flex items-center justify-between text-xs">
        <span className="font-medium text-[#575A63]">Automated Risk Score</span>
        <span className="font-mono font-semibold text-[#141518] tabular-nums">{score} / 100</span>
      </div>
      <div className="h-2 w-full overflow-hidden rounded-full bg-[#F1EFEA]">
        <div
          className={`h-full rounded-full transition-all duration-500 ${s.bar}`}
          style={{ width: `${clamped}%` }}
        />
      </div>
    </div>
  );
}
