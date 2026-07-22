"use client";

import { ListMusic, Plus } from "lucide-react";
import { SpotifyTag } from "@/components/SpotifyTag";
import { useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { ScrollArea } from "@/components/ui/scroll-area";
import { SpotifyPanel } from "@/components/SpotifyPanel";
import {
  createPlaylist,
  getPlaylist,
  listPlaylists,
  type PlaylistDetail,
  type PlaylistSummary,
  type SpotifyImportResult,
} from "@/lib/api";
import { cn } from "@/lib/utils";

type Props = {
  activePlaylistId: number | null;
  refreshKey?: number;
  onSelectPlaylist: (playlist: PlaylistDetail) => void;
  onClearSelection: () => void;
  onSpotifyImported?: (playlist: PlaylistDetail, result: SpotifyImportResult) => void;
};

export function PlaylistSidebar({
  activePlaylistId,
  refreshKey = 0,
  onSelectPlaylist,
  onClearSelection,
  onSpotifyImported,
}: Props) {
  const [playlists, setPlaylists] = useState<PlaylistSummary[]>([]);
  const [name, setName] = useState("");
  const [creating, setCreating] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function refresh() {
    const items = await listPlaylists();
    setPlaylists(items);
  }

  useEffect(() => {
    refresh().catch((err) =>
      setError(err instanceof Error ? err.message : "Failed to load playlists")
    );
  }, [refreshKey]);

  async function handleCreate(event: React.FormEvent) {
    event.preventDefault();
    if (!name.trim()) return;

    try {
      const playlist = await createPlaylist(name.trim());
      setName("");
      setCreating(false);
      await refresh();
      const detail = await getPlaylist(playlist.id);
      onSelectPlaylist(detail);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to create playlist");
    }
  }

  async function openPlaylist(id: number) {
    try {
      const playlist = await getPlaylist(id);
      onSelectPlaylist(playlist);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load playlist");
    }
  }

  return (
    <aside className="flex w-64 shrink-0 flex-col border-r border-border/60 bg-card/40 shadow-sm backdrop-blur-xl dark:border-sky-950/35 dark:bg-card/35">
      <div className="border-b border-border/60 px-4 py-3 dark:border-sky-950/35">
        <div className="flex items-center gap-2">
          <ListMusic className="size-4 text-primary/80" />
          <h2 className="font-heading text-sm font-semibold tracking-wide">Hoards</h2>
        </div>
        {creating ? (
          <form onSubmit={handleCreate} className="mt-3 space-y-2">
            <Input
              value={name}
              onChange={(event) => setName(event.target.value)}
              placeholder="Name your hoard…"
              autoFocus
            />
            <div className="flex gap-2">
              <Button type="submit" size="sm" className="flex-1">
                Create
              </Button>
              <Button
                type="button"
                variant="ghost"
                size="sm"
                onClick={() => {
                  setCreating(false);
                  setName("");
                }}
              >
                Cancel
              </Button>
            </div>
          </form>
        ) : (
          <Button
            type="button"
            variant="outline"
            size="sm"
            className="mt-3 w-full"
            onClick={() => setCreating(true)}
          >
            <Plus />
            New playlist
          </Button>
        )}
        {error && <p className="mt-2 text-xs text-destructive">{error}</p>}
      </div>

      <SpotifyPanel
        onImported={(playlist, result) => {
          void refresh();
          onSpotifyImported?.(playlist, result);
          onSelectPlaylist(playlist);
        }}
        onError={setError}
      />

      <ScrollArea className="min-h-0 flex-1">
        <ul className="space-y-0.5 p-2">
          {playlists.map((playlist) => (
            <li key={playlist.id}>
              <Button
                type="button"
                variant="ghost"
                className={cn(
                  "h-auto w-full justify-start gap-2 px-3 py-2 text-sm",
                  activePlaylistId === playlist.id && "bg-muted font-medium"
                )}
                onClick={() => openPlaylist(playlist.id)}
              >
                <span className="min-w-0 flex-1 truncate text-left">{playlist.name}</span>
                {playlist.spotifyPlaylistId && <SpotifyTag className="shrink-0 scale-90" />}
              </Button>
            </li>
          ))}
          {playlists.length === 0 && (
            <li className="px-3 py-6 text-center text-xs text-muted-foreground">
              No playlists yet
            </li>
          )}
        </ul>
      </ScrollArea>

      {activePlaylistId !== null && (
        <div className="border-t border-border/60 p-2">
          <Button
            type="button"
            variant="ghost"
            size="sm"
            className="w-full"
            onClick={onClearSelection}
          >
            Show search results
          </Button>
        </div>
      )}
    </aside>
  );
}
