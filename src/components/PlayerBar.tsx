"use client";

import {
  FastForward,
  Loader2,
  Pause,
  Play,
  RefreshCw,
  Rewind,
  SkipBack,
  SkipForward,
  SlidersHorizontal,
} from "lucide-react";
import { useEffect, useState } from "react";
import { QueueDialog } from "@/components/QueueDialog";
import { Button } from "@/components/ui/button";
import { Slider } from "@/components/ui/slider";
import { formatDuration } from "@/lib/format";
import type { Track } from "@/lib/api";
import { copy } from "@/lib/brand";

const SKIP_SECONDS = 10;

type Props = {
  track: Track | null;
  isPlaying: boolean;
  isLoading: boolean;
  currentTime: number;
  duration: number;
  queue: Track[];
  currentIndex: number;
  onToggle: () => void;
  onSeek: (time: number) => void;
  onSkip: (delta: number) => void;
  onNext: () => void;
  onPrevious: () => void;
  onQueueSelect: (index: number) => void;
  onQueueRemove: (index: number) => void;
  eqPanelOpen: boolean;
  onToggleEqPanel: () => void;
  showFindAlternative?: boolean;
  onFindAlternative?: () => void;
};

export function PlayerBar({
  track,
  isPlaying,
  isLoading,
  currentTime,
  duration,
  queue,
  currentIndex,
  onToggle,
  onSeek,
  onSkip,
  onNext,
  onPrevious,
  onQueueSelect,
  onQueueRemove,
  eqPanelOpen,
  onToggleEqPanel,
  showFindAlternative = false,
  onFindAlternative,
}: Props) {
  const [isSeeking, setIsSeeking] = useState(false);
  const [seekValue, setSeekValue] = useState(0);
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  const hasTrack = Boolean(track);
  const playDisabled = mounted && (!hasTrack || isLoading);
  const seekDisabled = mounted && (!hasTrack || duration <= 0);
  const skipDisabled = mounted && !hasTrack;
  const sliderValue = isSeeking ? seekValue : currentTime;

  return (
    <footer className="z-20 mt-auto shrink-0 border-t border-border/60 bg-card/55 px-4 py-2 shadow-[0_-2px_12px_-2px_rgba(0,0,0,0.04)] backdrop-blur-xl supports-[backdrop-filter]:bg-card/45 dark:border-sky-950/40 dark:shadow-[0_-4px_20px_-6px_oklch(0.45_0.08_230_/_10%)]">
      <div className="mx-auto grid w-full max-w-7xl grid-cols-[minmax(0,1fr)_minmax(0,22rem)_minmax(0,1fr)] items-center gap-3 sm:grid-cols-[minmax(0,1fr)_minmax(0,28rem)_minmax(0,1fr)] sm:gap-4">
        <div className="flex min-w-0 items-center gap-2.5">
          {track?.thumbnailUrl ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={track.thumbnailUrl}
              alt=""
              className="size-10 shrink-0 rounded-md object-cover shadow-sm ring-1 ring-border/50"
            />
          ) : (
            <div className="size-10 shrink-0 rounded-md bg-muted ring-1 ring-border/50" />
          )}
          <div className="min-w-0">
            <p className="truncate text-sm font-medium leading-tight">
              {track?.title ?? copy.playerIdleTitle}
            </p>
            <p className="truncate text-xs text-muted-foreground">
              {track?.artist ?? copy.playerIdleArtist}
            </p>
          </div>
        </div>

        <div className="flex w-full min-w-0 flex-col gap-1">
          <div className="flex items-center justify-center gap-0.5">
            <Button
              variant="ghost"
              size="icon-sm"
              onClick={onPrevious}
              aria-label="Previous track"
            >
              <Rewind />
            </Button>
            <Button
              variant="ghost"
              size="icon-sm"
              onClick={() => onSkip(-SKIP_SECONDS)}
              disabled={skipDisabled}
              aria-label={`Rewind ${SKIP_SECONDS} seconds`}
            >
              <SkipBack />
            </Button>
            <Button
              size="icon"
              onClick={onToggle}
              disabled={playDisabled}
              aria-label={isPlaying ? "Pause" : "Play"}
            >
              {isLoading ? (
                <Loader2 className="animate-spin" />
              ) : isPlaying ? (
                <Pause />
              ) : (
                <Play />
              )}
            </Button>
            <Button
              variant="ghost"
              size="icon-sm"
              onClick={() => onSkip(SKIP_SECONDS)}
              disabled={skipDisabled}
              aria-label={`Fast forward ${SKIP_SECONDS} seconds`}
            >
              <SkipForward />
            </Button>
            <Button
              variant="ghost"
              size="icon-sm"
              onClick={onNext}
              aria-label="Next track"
            >
              <FastForward />
            </Button>
          </div>

          <div className="flex items-center gap-2">
            <span className="w-9 shrink-0 text-right text-[11px] text-muted-foreground tabular-nums">
              {formatDuration(sliderValue)}
            </span>
            <Slider
              value={[sliderValue]}
              max={duration || 100}
              step={0.1}
              onValueChange={(values) => {
                const next = Array.isArray(values) ? values[0] : values;
                setIsSeeking(true);
                setSeekValue(next ?? 0);
              }}
              onValueCommitted={(values) => {
                const next = Array.isArray(values) ? values[0] : values;
                onSeek(next ?? 0);
                setIsSeeking(false);
              }}
              disabled={seekDisabled}
              className="flex-1 cursor-pointer"
            />
            <span className="w-9 shrink-0 text-[11px] text-muted-foreground tabular-nums">
              {formatDuration(duration)}
            </span>
          </div>
        </div>

        <div className="flex shrink-0 items-center justify-end gap-2">
          {showFindAlternative && onFindAlternative && (
            <Button
              type="button"
              variant="outline"
              size="icon-sm"
              onClick={onFindAlternative}
              aria-label="Find alternative"
            >
              <RefreshCw />
            </Button>
          )}
          <Button
            type="button"
            variant={eqPanelOpen ? "default" : "outline"}
            size="icon-sm"
            onClick={onToggleEqPanel}
            aria-pressed={eqPanelOpen}
            aria-label={copy.eqTitle}
          >
            <SlidersHorizontal />
          </Button>
          <QueueDialog
            queue={queue}
            currentIndex={currentIndex}
            onSelect={onQueueSelect}
            onRemove={onQueueRemove}
          />
        </div>
      </div>
    </footer>
  );
}
