"use client";

import { useState } from "react";
import { ErrorBanner } from "@/components/error-banner";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { ScrollArea } from "@/components/ui/scroll-area";
import { searchTracks, type Track } from "@/lib/api";
import { copy } from "@/lib/brand";
import { formatDuration } from "@/lib/format";

type Props = {
  onPlay: (track: Track) => void;
  onQueue: (track: Track) => void;
};

export function SearchPanel({ onPlay, onQueue }: Props) {
  const [query, setQuery] = useState("");
  const [results, setResults] = useState<Track[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [errorCause, setErrorCause] = useState<unknown>(null);

  async function handleSearch(event: React.FormEvent) {
    event.preventDefault();
    if (!query.trim()) return;

    setLoading(true);
    setError(null);
    setErrorCause(null);

    try {
      const { results } = await searchTracks(query.trim());
      setResults(results);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Search failed");
      setErrorCause(err);
      setResults([]);
    } finally {
      setLoading(false);
    }
  }

  return (
    <Card className="flex h-full min-h-0 flex-col">
      <CardHeader className="shrink-0 border-b border-border/60 bg-muted/30">
        <CardTitle>Scry</CardTitle>
        <CardDescription>Hunt tracks across Midgard’s wires</CardDescription>
      </CardHeader>

      <CardContent className="shrink-0 border-b border-border/60 bg-card pt-4">
        <form onSubmit={handleSearch} className="space-y-3">
          <div className="flex gap-2">
            <Input
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder={copy.searchPlaceholder}
              className="flex-1"
            />
            <Button type="submit" disabled={loading}>
              {loading ? "Searching..." : "Search"}
            </Button>
          </div>
          {error && <ErrorBanner message={error} error={errorCause} />}
        </form>
      </CardContent>

      <ScrollArea className="min-h-0 flex-1">
        <CardContent className="pt-4">
          {results.length === 0 && !loading && (
            <p className="py-8 text-center text-sm text-muted-foreground">
              {copy.searchIdle}
            </p>
          )}

          <ul className="space-y-1">
            {results.map((track) => (
              <li
                key={track.videoId}
                className="flex items-center gap-3 rounded-lg border border-transparent p-2 transition-colors hover:border-border/50 hover:bg-muted/60 hover:shadow-sm"
              >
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
            ))}
          </ul>
        </CardContent>
      </ScrollArea>
    </Card>
  );
}
