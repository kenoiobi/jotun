"use client";

import { Button } from "@/components/ui/button";
import { formatDuration } from "@/lib/format";
import type { Track } from "@/lib/api";

type Props = {
  track: Track;
  onPlay: (track: Track) => void;
  onQueue: (track: Track) => void;
};

export function TrackRow({ track, onPlay, onQueue }: Props) {
  return (
    <li className="flex items-center gap-3 rounded-lg border border-transparent p-2 transition-colors hover:border-border/50 hover:bg-muted/60 hover:shadow-sm">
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
        <p className="truncate font-medium">{track.title}</p>
        <p className="truncate text-sm text-muted-foreground">
          {track.artist} · {formatDuration(track.duration)}
        </p>
      </div>

      <div className="flex gap-1">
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
