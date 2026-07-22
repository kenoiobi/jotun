"use client";

import { Button } from "@/components/ui/button";
import { formatDuration } from "@/lib/format";
import type { Track } from "@/lib/api";
import { cn } from "@/lib/utils";

type Props = {
  track: Track;
  position?: number;
  isActive?: boolean;
  isPlaying?: boolean;
  onPlay: (track: Track) => void;
  onQueue: (track: Track) => void;
  onFindAlternative?: (track: Track) => void;
};

export function TrackRow({
  track,
  position,
  isActive = false,
  isPlaying = false,
  onPlay,
  onQueue,
  onFindAlternative,
}: Props) {
  return (
    <li
      className={cn(
        "flex items-center gap-3 rounded-lg border p-2 transition-colors",
        isActive
          ? "border-primary/40 bg-primary/10 shadow-sm ring-1 ring-primary/20"
          : "border-transparent hover:border-border/50 hover:bg-muted/60 hover:shadow-sm"
      )}
    >
      {position !== undefined && (
        <span
          className={cn(
            "w-7 shrink-0 text-center text-sm tabular-nums",
            isActive ? "font-semibold text-primary" : "text-muted-foreground"
          )}
          aria-hidden
        >
          {position}
        </span>
      )}
      {isActive && position === undefined && (
        <span
          className={cn(
            "flex w-1 shrink-0 self-stretch rounded-full bg-primary",
            isPlaying && "animate-pulse"
          )}
          aria-hidden
        />
      )}
      {track.thumbnailUrl ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={track.thumbnailUrl}
          alt=""
          className="size-12 rounded-md object-cover shadow-sm ring-1 ring-border/40"
        />
      ) : (
        <div className="size-12 rounded-md bg-muted" />
      )}

      <div className="min-w-0 flex-1">
        <p className={cn("truncate font-medium", isActive && "text-primary")}>{track.title}</p>
        <p className="truncate text-sm text-muted-foreground">
          {track.artist} · {formatDuration(track.duration)}
        </p>
      </div>

      <div className="flex gap-1">
        {onFindAlternative && (
          <Button variant="ghost" size="sm" onClick={() => onFindAlternative(track)}>
            Alternative
          </Button>
        )}
        <Button variant="outline" size="sm" onClick={() => onPlay(track)}>
          Play
        </Button>
        <Button variant="ghost" size="sm" onClick={() => onQueue(track)}>
          Queue
        </Button>
      </div>
    </li>
  );
}
