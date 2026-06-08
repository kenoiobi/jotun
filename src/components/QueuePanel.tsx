"use client";

import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { ScrollArea } from "@/components/ui/scroll-area";
import { formatDuration } from "@/lib/format";
import type { Track } from "@/lib/api";
import { cn } from "@/lib/utils";

type Props = {
  queue: Track[];
  currentIndex: number;
  onSelect: (index: number) => void;
  onRemove: (index: number) => void;
};

export function QueuePanel({ queue, currentIndex, onSelect, onRemove }: Props) {
  return (
    <Card className="flex h-full min-h-0 flex-col">
      <CardHeader className="shrink-0 border-b border-border/60 bg-muted/30">
        <CardTitle>Queue</CardTitle>
        <CardDescription>
          {queue.length === 0 ? "Nothing queued" : `${queue.length} tracks`}
        </CardDescription>
      </CardHeader>

      <ScrollArea className="min-h-0 flex-1">
        <CardContent className="pt-4">
          {queue.length === 0 ? (
            <p className="py-8 text-center text-sm text-muted-foreground">
              Queue is empty.
            </p>
          ) : (
            <ul className="space-y-1">
              {queue.map((track, index) => (
                <li
                  key={`${track.videoId}-${index}`}
                  className={cn(
                    "flex items-center gap-2 rounded-lg p-2",
                    index === currentIndex
                      ? "border border-border/50 bg-muted shadow-sm"
                      : "border border-transparent hover:border-border/50 hover:bg-muted/60 hover:shadow-sm"
                  )}
                >
                  <button
                    type="button"
                    onClick={() => onSelect(index)}
                    className="min-w-0 flex-1 text-left"
                  >
                    <p className="truncate font-medium">{track.title}</p>
                    <p className="truncate text-sm text-muted-foreground">
                      {track.artist} · {formatDuration(track.duration)}
                    </p>
                  </button>
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    onClick={() => onRemove(index)}
                  >
                    Remove
                  </Button>
                </li>
              ))}
            </ul>
          )}
        </CardContent>
      </ScrollArea>
    </Card>
  );
}
