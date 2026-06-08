"use client";

import { ListOrdered } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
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

export function QueueDialog({ queue, currentIndex, onSelect, onRemove }: Props) {
  return (
    <Dialog>
      <DialogTrigger render={<Button variant="outline" size="sm" className="gap-1.5" />}>
        <ListOrdered className="size-3.5" />
        Queue
        {queue.length > 0 && (
          <span className="rounded-full bg-muted px-1.5 text-[10px] font-medium tabular-nums">
            {queue.length}
          </span>
        )}
      </DialogTrigger>

      <DialogContent className="flex max-h-[80vh] flex-col overflow-hidden sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Queue</DialogTitle>
          <DialogDescription>
            {queue.length === 0 ? "Nothing queued" : `${queue.length} tracks`}
          </DialogDescription>
        </DialogHeader>

        <ScrollArea className="min-h-0 flex-1 pr-2">
          {queue.length === 0 ? (
            <p className="py-8 text-center text-sm text-muted-foreground">Queue is empty.</p>
          ) : (
            <ul className="space-y-1">
              {queue.map((track, index) => (
                <li
                  key={`${track.videoId}-${index}`}
                  className={cn(
                    "flex items-center gap-2 rounded-lg p-2",
                    index === currentIndex
                      ? "border border-border/50 bg-muted shadow-sm"
                      : "border border-transparent hover:border-border/50 hover:bg-muted/60"
                  )}
                >
                  <button
                    type="button"
                    onClick={() => onSelect(index)}
                    className="min-w-0 flex-1 text-left"
                  >
                    <p className="truncate text-sm font-medium">{track.title}</p>
                    <p className="truncate text-xs text-muted-foreground">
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
        </ScrollArea>
      </DialogContent>
    </Dialog>
  );
}
