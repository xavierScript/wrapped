"use client";

import { useState } from "react";
import { formatPrice } from "@/lib/api";

interface OhlcvChartProps {
  candles: Array<[number, number, number, number, number, number]>;
}

export function OhlcvChart({ candles }: OhlcvChartProps) {
  const [hoverIdx, setHoverIdx] = useState<number | null>(null);

  if (!candles || candles.length < 2) return null;

  // CoinGecko returns newest first; reverse to chronological left -> right
  const ordered = [...candles].reverse();
  const closes = ordered.map((c) => c[4]);
  const timestamps = ordered.map((c) => c[0]);

  const min = Math.min(...closes);
  const max = Math.max(...closes);
  const range = max - min || 1;

  const width = 560;
  const height = 160;
  const padY = 14;

  const coords = closes.map((val, idx) => {
    const x = (idx / (closes.length - 1)) * width;
    const y = height - padY - ((val - min) / range) * (height - padY * 2);
    return { x, y, val, ts: timestamps[idx] ?? 0 };
  });

  const linePoints = coords.map((p) => `${p.x.toFixed(1)},${p.y.toFixed(1)}`).join(" ");
  const areaPath = `M 0,${height} L ${coords
    .map((p) => `${p.x.toFixed(1)},${p.y.toFixed(1)}`)
    .join(" L ")} L ${width},${height} Z`;

  const first = closes[0] ?? 0;
  const last = closes[closes.length - 1] ?? 0;
  const isUp = last >= first;
  const strokeColor = isUp ? "#0F5C4D" : "#B91C1C";
  const activePoint = hoverIdx !== null ? coords[hoverIdx] : null;

  function formatTime(unixSec: number): string {
    if (!unixSec) return "";
    const ms = unixSec > 1e12 ? unixSec : unixSec * 1000;
    return new Date(ms).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
  }

  return (
    <section className="surface-card rounded-2xl p-5 sm:p-6">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <div>
          <h2 className="text-sm font-semibold text-[#141518]">24-Hour Price Movement</h2>
          <p className="text-xs text-[#878A94]">
            {activePoint ? (
              <span className="font-mono text-[#141518] tabular-nums">
                {formatPrice(activePoint.val)} · {formatTime(activePoint.ts)}
              </span>
            ) : (
              "Hover chart to inspect hourly closes · CoinGecko Onchain OHLCV"
            )}
          </p>
        </div>

        <div className="flex items-center gap-3 font-mono text-xs tabular-nums">
          <span className="text-[#878A94]">
            L <strong className="font-medium text-[#575A63]">{formatPrice(min)}</strong>
          </span>
          <span className="text-[#878A94]">
            H <strong className="font-medium text-[#575A63]">{formatPrice(max)}</strong>
          </span>
        </div>
      </div>

      <div className="relative mt-4">
        <svg
          viewBox={`0 0 ${width} ${height}`}
          className="h-40 w-full cursor-crosshair overflow-visible"
          onMouseLeave={() => setHoverIdx(null)}
          onMouseMove={(e) => {
            const rect = e.currentTarget.getBoundingClientRect();
            const relX = Math.max(0, Math.min(1, (e.clientX - rect.left) / rect.width));
            const idx = Math.round(relX * (coords.length - 1));
            setHoverIdx(idx);
          }}
        >
          <defs>
            <linearGradient id="wrappedAreaGrad" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor={strokeColor} stopOpacity="0.16" />
              <stop offset="100%" stopColor={strokeColor} stopOpacity="0.0" />
            </linearGradient>
          </defs>

          {/* Subtle horizontal baseline grid */}
          <line x1="0" y1={padY} x2={width} y2={padY} stroke="#E7E5DE" strokeDasharray="3 4" />
          <line
            x1="0"
            y1={height / 2}
            x2={width}
            y2={height / 2}
            stroke="#E7E5DE"
            strokeDasharray="3 4"
          />
          <line
            x1="0"
            y1={height - padY}
            x2={width}
            y2={height - padY}
            stroke="#E7E5DE"
            strokeDasharray="3 4"
          />

          <path d={areaPath} fill="url(#wrappedAreaGrad)" />
          <polyline
            fill="none"
            stroke={strokeColor}
            strokeWidth="2.2"
            strokeLinejoin="round"
            strokeLinecap="round"
            points={linePoints}
          />

          {activePoint && (
            <>
              <line
                x1={activePoint.x}
                y1={0}
                x2={activePoint.x}
                y2={height}
                stroke="#878A94"
                strokeWidth="1"
                strokeDasharray="3 3"
              />
              <circle
                cx={activePoint.x}
                cy={activePoint.y}
                r="4.5"
                fill="#FFFFFF"
                stroke={strokeColor}
                strokeWidth="2.2"
              />
            </>
          )}
        </svg>

        <div className="mt-1.5 flex items-center justify-between font-mono text-[10px] text-[#878A94] tabular-nums">
          <span>{formatTime(timestamps[0] ?? 0)}</span>
          <span>{formatTime(timestamps[Math.floor(timestamps.length / 2)] ?? 0)}</span>
          <span>{formatTime(timestamps[timestamps.length - 1] ?? 0)}</span>
        </div>
      </div>
    </section>
  );
}
