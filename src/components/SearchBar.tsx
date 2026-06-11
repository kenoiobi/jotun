"use client";

import { Clock, Loader2, Search, X } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { searchTracks, type Track } from "@/lib/api";
import { copy } from "@/lib/brand";
import { getSearchCache } from "@/lib/search-cache";
import { cn } from "@/lib/utils";

type Props = {
  className?: string;
  onResults: (results: Track[], query: string) => void;
  onSearching: (loading: boolean) => void;
  onError: (message: string | null, cause?: unknown) => void;
  history: string[];
  onHistoryAdd: (query: string) => void;
  onHistoryRemove: (query: string) => void;
  onHistoryClear: () => void;
};

export function SearchBar({
  className,
  onResults,
  onSearching,
  onError,
  history,
  onHistoryAdd,
  onHistoryRemove,
  onHistoryClear,
}: Props) {
  const [query, setQuery] = useState("");
  const [loading, setLoading] = useState(false);
  const [open, setOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (!containerRef.current?.contains(event.target as Node)) {
        setOpen(false);
      }
    }
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  async function runSearch(searchQuery: string) {
    const trimmed = searchQuery.trim();
    if (!trimmed) return;

    setQuery(trimmed);
    setOpen(false);
    onError(null);

    const localCached = getSearchCache(trimmed);
    if (localCached) {
      onHistoryAdd(trimmed);
      onResults(localCached, trimmed);
      return;
    }

    setLoading(true);
    onSearching(true);

    try {
      const { results } = await searchTracks(trimmed);
      onHistoryAdd(trimmed);
      onResults(results, trimmed);
    } catch (err) {
      const message = err instanceof Error ? err.message : "Search failed";
      onError(message, err);
      onResults([], trimmed);
    } finally {
      setLoading(false);
      onSearching(false);
    }
  }

  function handleSubmit(event: React.FormEvent) {
    event.preventDefault();
    runSearch(query);
  }

  return (
    <div ref={containerRef} className={cn("relative w-full min-w-0", className)}>
      <form
        onSubmit={handleSubmit}
        className="flex overflow-hidden rounded-lg border border-input bg-background/55 shadow-sm backdrop-blur-md transition-colors focus-within:border-ring focus-within:ring-3 focus-within:ring-ring/50"
      >
        <Input
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          onFocus={() => setOpen(true)}
          placeholder={copy.searchPlaceholder}
          className="min-w-0 flex-1 rounded-none border-0 bg-transparent shadow-none focus-visible:ring-0 dark:bg-transparent"
        />
        <Button
          type="submit"
          variant="ghost"
          size="icon"
          disabled={loading}
          aria-label="Search"
          className="size-8 shrink-0 rounded-none border-l border-input hover:bg-muted"
        >
          {loading ? <Loader2 className="animate-spin" /> : <Search />}
        </Button>
      </form>

      {open && history.length > 0 && (
        <div className="absolute top-full right-0 left-0 z-50 mt-2 overflow-hidden rounded-xl border border-border/60 bg-popover text-popover-foreground shadow-lg">
          <div className="flex items-center justify-between border-b border-border/60 px-3 py-2">
            <p className="text-xs font-medium text-muted-foreground">Recent searches</p>
            <Button type="button" variant="ghost" size="xs" onClick={onHistoryClear}>
              Clear
            </Button>
          </div>
          <ul className="max-h-56 overflow-y-auto py-1">
            {history.map((item) => (
              <li key={item}>
                <div className="flex items-center gap-1 px-1">
                  <button
                    type="button"
                    onClick={() => runSearch(item)}
                    className="flex min-w-0 flex-1 items-center gap-2 rounded-lg px-2 py-1.5 text-left text-sm hover:bg-muted"
                  >
                    <Clock className="size-3.5 shrink-0 text-muted-foreground" />
                    <span className="truncate">{item}</span>
                  </button>
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon-xs"
                    aria-label={`Remove ${item} from history`}
                    onClick={() => onHistoryRemove(item)}
                  >
                    <X />
                  </Button>
                </div>
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}
