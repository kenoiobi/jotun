"use client";

import type AudioMotionAnalyzer from "audiomotion-analyzer";
import { Volume2 } from "lucide-react";
import { useState } from "react";
import { BandMeterStrip } from "@/components/BandMeterCanvas";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Slider } from "@/components/ui/slider";
import { EQ_GAIN_MAX, EQ_GAIN_MIN, snapEqGain, type EqTier } from "@/lib/eq/types";
import type { Track } from "@/lib/api";
import { clampVolume, formatVolumePercent } from "@/lib/volume";
import { copy } from "@/lib/brand";

type EqController = {
  tier: EqTier;
  bypass: boolean;
  gains: number[];
  bands: ReturnType<AudioMotionAnalyzer["getBars"]>;
  analyzer: AudioMotionAnalyzer | null;
  analyzerVersion: number;
  setTier: (tier: EqTier) => void;
  setBypass: (enabled: boolean) => void;
  setBandGain: (index: number, gain: number) => void;
  resetEq: () => void;
};

type Props = {
  track: Track | null;
  isPlaying: boolean;
  eq: EqController;
  volume: number;
  onVolumeChange: (volume: number) => void;
};

function formatGain(value: number) {
  const rounded = Math.round(value * 10) / 10;
  return rounded > 0 ? `+${rounded}` : `${rounded}`;
}

const COLUMN_WIDTH: Record<EqTier, number> = {
  beginner: 48,
  advanced: 40,
};

const EQ_WHEEL_STEP = 0.5;
const VOLUME_WHEEL_STEP = 0.005;

function clampGain(value: number) {
  return Math.min(EQ_GAIN_MAX, Math.max(EQ_GAIN_MIN, value));
}

export function EqPanel({ track, isPlaying, eq, volume, onVolumeChange }: Props) {
  const [activeBand, setActiveBand] = useState<number | null>(null);
  const bandCount = eq.bands.length || eq.gains.length;
  const columnWidth = COLUMN_WIDTH[eq.tier];

  function adjustBand(index: number, delta: number) {
    if (eq.bypass) return;
    const current = eq.gains[index] ?? 0;
    eq.setBandGain(index, snapEqGain(clampGain(current + delta)));
  }

  function adjustVolume(delta: number) {
    if (!track) return;
    onVolumeChange(clampVolume(volume + delta));
  }

  return (
    <Card className="flex h-full min-h-0 flex-col dark:border-sky-950/35 dark:shadow-[inset_0_1px_0_0_oklch(0.72_0.06_220_/_6%)]">
      <CardHeader className="shrink-0 gap-3 border-b border-border/60 pb-4">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="space-y-1">
            <CardTitle>{copy.eqTitle}</CardTitle>
            <CardDescription>
              {track
                ? `${track.title} · ${bandCount} bands · ${isPlaying ? "live frost" : "frozen"}`
                : copy.eqIdle}
            </CardDescription>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <div className="flex rounded-lg border border-border/60 p-0.5">
              {(["beginner", "advanced"] as const).map((option) => (
                <Button
                  key={option}
                  type="button"
                  size="xs"
                  variant={eq.tier === option ? "default" : "ghost"}
                  onClick={() => eq.setTier(option)}
                >
                  {option === "beginner" ? "Beginner (10)" : "Advanced (20)"}
                </Button>
              ))}
            </div>

            <div className="flex rounded-lg border border-border/60 p-0.5">
              <Button
                type="button"
                size="xs"
                variant={!eq.bypass ? "default" : "ghost"}
                onClick={() => eq.setBypass(false)}
              >
                EQ on
              </Button>
              <Button
                type="button"
                size="xs"
                variant={eq.bypass ? "default" : "ghost"}
                onClick={() => eq.setBypass(true)}
              >
                Bypass
              </Button>
            </div>

            <Button type="button" size="xs" variant="outline" onClick={eq.resetEq} disabled={eq.bypass}>
              Reset EQ
            </Button>
          </div>
        </div>

        <div className="flex w-full min-w-0 items-center gap-3">
          <div className="flex shrink-0 items-center gap-2 text-sm text-muted-foreground">
            <Volume2 className="size-4" aria-hidden />
            Volume
          </div>
          <div
            className="min-w-0 flex-1 overflow-hidden px-2"
            onWheel={(event) => {
              if (!track) return;
              event.preventDefault();
              const delta = event.deltaY < 0 ? VOLUME_WHEEL_STEP : -VOLUME_WHEEL_STEP;
              adjustVolume(delta);
            }}
          >
            <Slider
              orientation="horizontal"
              thumbAlignment="center"
              value={[volume * 100]}
              min={0}
              max={100}
              step={0.5}
              onValueChange={(values) => {
                const next = Array.isArray(values) ? values[0] : values;
                onVolumeChange(clampVolume((next ?? 50) / 100));
              }}
              disabled={!track}
              className="w-full cursor-pointer"
              aria-label="Volume"
            />
          </div>
          <span className="w-12 shrink-0 text-right text-xs tabular-nums text-muted-foreground">
            {formatVolumePercent(volume)}
          </span>
        </div>

        {eq.bypass && (
          <Badge variant="secondary">{copy.eqBypass}</Badge>
        )}
      </CardHeader>

      <CardContent className="flex min-h-0 flex-1 flex-col overflow-hidden pt-4">
        {!track ? (
          <p className="py-8 text-center text-sm text-muted-foreground">
            {copy.eqIdle}
          </p>
        ) : bandCount === 0 ? (
          <p className="py-8 text-center text-sm text-muted-foreground">
            {copy.eqInit}
          </p>
        ) : (
          <div className="grid min-h-0 flex-1 grid-rows-2 gap-3 overflow-hidden px-2 pb-1">
            <div className="flex min-h-0 items-stretch justify-center overflow-x-auto overflow-y-hidden">
              <BandMeterStrip
                analyzer={eq.analyzer}
                version={eq.analyzerVersion}
                bandCount={bandCount}
                barWidth={columnWidth}
              />
            </div>

            <div
              className="flex min-h-0 justify-center overflow-x-auto overflow-y-hidden"
              onMouseLeave={() => setActiveBand(null)}
              onWheel={(event) => {
                if (activeBand === null || eq.bypass) return;
                event.preventDefault();
                const delta = event.deltaY < 0 ? EQ_WHEEL_STEP : -EQ_WHEEL_STEP;
                adjustBand(activeBand, delta);
              }}
            >
              <div
                className="grid h-full gap-x-0"
                style={{ gridTemplateColumns: `repeat(${bandCount}, ${columnWidth}px)` }}
              >
                {Array.from({ length: bandCount }, (_, index) => {
                  const bar = eq.bands[index];
                  const gain = eq.gains[index] ?? 0;

                  return (
                    <div
                      key={`${bar?.freq ?? index}-${index}`}
                      className="flex flex-col items-center gap-1.5"
                      onMouseEnter={() => setActiveBand(index)}
                    >
                      <div className="flex min-h-0 flex-1 items-center justify-center py-1">
                        <Slider
                          orientation="vertical"
                          value={[gain]}
                          min={EQ_GAIN_MIN}
                          max={EQ_GAIN_MAX}
                          step={0.5}
                          disabled={eq.bypass}
                          onValueChange={(values) => {
                            const next = Array.isArray(values) ? values[0] : values;
                            eq.setBandGain(index, snapEqGain(next ?? 0));
                          }}
                          className="h-full"
                        />
                      </div>
                      <div className="text-center font-mono text-[10px] tabular-nums leading-none text-foreground">
                        {formatGain(gain)} dB
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
