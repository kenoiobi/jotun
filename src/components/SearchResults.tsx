"use client";

import { ScrollArea } from "@/components/ui/scroll-area";
import { TrackRow } from "@/components/track-row";
import type { Track } from "@/lib/api";

type Props = {
  results: Track[];
  query: string | null;
  loading: boolean;
  onPlay: (track: Track) => void;
  onQueue: (track: Track) => void;
};

export function SearchResults({ results, query, loading, onPlay, onQueue }: Props) {
  return (
    <div className="flex h-full min-h-0 flex-col">
      {query && (
        <p className="mb-4 shrink-0 text-sm text-muted-foreground">
          {loading
            ? `Searching for “${query}”…`
            : `${results.length} result${results.length === 1 ? "" : "s"} for “${query}”`}
        </p>
      )}

      <ScrollArea className="min-h-0 flex-1">
        {!loading && results.length === 0 && (
          <p className="py-12 text-center text-sm text-muted-foreground">
            {query ? "No results found." : "Search for music to start playing."}
          </p>
        )}

        <ul className="space-y-1">
          {results.map((track) => (
            <TrackRow
              key={track.videoId}
              track={track}
              onPlay={onPlay}
              onQueue={onQueue}
            />
          ))}
        </ul>
      </ScrollArea>
    </div>
  );
}
