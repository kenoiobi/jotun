"use client";

import type AudioMotionAnalyzer from "audiomotion-analyzer";
import { BandMeterStrip } from "@/components/BandMeterCanvas";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Slider } from "@/components/ui/slider";
import { EQ_GAIN_MAX, EQ_GAIN_MIN, type EqTier } from "@/lib/eq/types";
import type { Track } from "@/lib/api";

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
};

function formatGain(value: number) {
  const rounded = Math.round(value * 10) / 10;
  return rounded > 0 ? `+${rounded}` : `${rounded}`;
}

const COLUMN_WIDTH: Record<EqTier, number> = {
  beginner: 48,
  advanced: 40,
};

export function EqPanel({ track, isPlaying, eq }: Props) {
  const bandCount = eq.bands.length || eq.gains.length;
  const columnWidth = COLUMN_WIDTH[eq.tier];

  return (
    <Card className="flex h-full min-h-0 flex-col">
      <CardHeader className="shrink-0 gap-3 border-b border-border/60 pb-4">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="space-y-1">
            <CardTitle>Equalizer</CardTitle>
            <CardDescription>
              {track
                ? `${track.title} · ${bandCount} bands · ${isPlaying ? "live" : "paused"}`
                : "Play a track to shape its sound"}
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
              Reset flat
            </Button>
          </div>
        </div>

        {eq.bypass && (
          <Badge variant="secondary">Bypass active — sliders disabled, meter shows pass-through</Badge>
        )}
      </CardHeader>

      <CardContent className="flex min-h-0 flex-1 flex-col overflow-hidden pt-4">
        {!track ? (
          <p className="py-8 text-center text-sm text-muted-foreground">
            Search and play something to tune the EQ.
          </p>
        ) : bandCount === 0 ? (
          <p className="py-8 text-center text-sm text-muted-foreground">
            Initializing audio analyzer…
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

            <div className="flex min-h-0 justify-center overflow-x-auto overflow-y-hidden">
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
                            eq.setBandGain(index, next ?? 0);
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
