"use client";

import type AudioMotionAnalyzer from "audiomotion-analyzer";
import { useEffect, useRef } from "react";
import { formatBandFreq } from "@/lib/eq/format-freq";

const DEFAULT_BAR_WIDTH = 40;

type Props = {
  analyzer: AudioMotionAnalyzer | null;
  version: number;
  bandCount: number;
  barWidth?: number;
};

function readThemeColor(variable: string, fallback: string) {
  if (typeof document === "undefined") return fallback;

  const value = getComputedStyle(document.documentElement).getPropertyValue(variable).trim();
  return value || fallback;
}

export function BandMeterStrip({
  analyzer,
  version,
  bandCount,
  barWidth = DEFAULT_BAR_WIDTH,
}: Props) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const stripWidth = Math.max(bandCount, 1) * barWidth;

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas || !analyzer) return;

    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    let frame = 0;

    const draw = () => {
      const bars = analyzer.getBars();
      const width = canvas.clientWidth;
      const height = canvas.clientHeight;

      if (width <= 0 || height <= 0 || bars.length === 0) {
        frame = requestAnimationFrame(draw);
        return;
      }

      const dpr = window.devicePixelRatio || 1;
      canvas.width = Math.floor(width * dpr);
      canvas.height = Math.floor(height * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, width, height);

      const plotTop = 8;
      const plotBottom = height - 18;
      const plotHeight = plotBottom - plotTop;
      const columnWidth = width / bars.length;
      const primary = readThemeColor("--primary", "#171717");
      const border = readThemeColor("--border", "#e5e5e5");
      const mutedFg = readThemeColor("--muted-foreground", "#737373");

      ctx.strokeStyle = border;
      ctx.lineWidth = 1;

      for (const y of [0.25, 0.5, 0.75]) {
        const lineY = plotTop + plotHeight * (1 - y);
        ctx.beginPath();
        ctx.moveTo(0, lineY);
        ctx.lineTo(width, lineY);
        ctx.stroke();
      }

      for (let index = 0; index < bars.length; index++) {
        const bar = bars[index]!;
        const level = Math.max(0, Math.min(1, bar.value[0] ?? 0));
        const barHeight = level * plotHeight;
        const x = index * columnWidth + 4;
        const w = Math.max(4, columnWidth - 8);

        ctx.fillStyle = primary;
        ctx.fillRect(x, plotBottom - barHeight, w, barHeight);

        ctx.strokeStyle = border;
        ctx.strokeRect(x, plotTop, w, plotHeight);

        ctx.fillStyle = mutedFg;
        ctx.font = "10px ui-monospace, monospace";
        ctx.textAlign = "center";
        ctx.fillText(formatBandFreq(bar.freq), x + w / 2, height - 5);
      }

      frame = requestAnimationFrame(draw);
    };

    draw();

    return () => cancelAnimationFrame(frame);
  }, [analyzer, version, barWidth]);

  return (
    <canvas
      ref={canvasRef}
      style={{ width: stripWidth }}
      className="h-full min-h-0 shrink-0 rounded-lg border border-border/60 bg-background/45 backdrop-blur-md"
      aria-label="Band level meter"
    />
  );
}
