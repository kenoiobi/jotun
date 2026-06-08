"use client";

import { useEffect, useState } from "react";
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
import { Separator } from "@/components/ui/separator";
import {
  addToPlaylist,
  createPlaylist,
  getPlaylist,
  listPlaylists,
  type PlaylistDetail,
  type PlaylistSummary,
  type Track,
} from "@/lib/api";
import { formatDuration } from "@/lib/format";
import { cn } from "@/lib/utils";

type Props = {
  currentTrack: Track | null;
};

export function PlaylistPanel({ currentTrack }: Props) {
  const [playlists, setPlaylists] = useState<PlaylistSummary[]>([]);
  const [active, setActive] = useState<PlaylistDetail | null>(null);
  const [name, setName] = useState("");
  const [error, setError] = useState<string | null>(null);

  async function refresh() {
    const items = await listPlaylists();
    setPlaylists(items);
  }

  useEffect(() => {
    refresh().catch((err) =>
      setError(err instanceof Error ? err.message : "Failed to load playlists")
    );
  }, []);

  async function handleCreate(event: React.FormEvent) {
    event.preventDefault();
    if (!name.trim()) return;

    try {
      await createPlaylist(name.trim());
      setName("");
      await refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to create playlist");
    }
  }

  async function openPlaylist(id: number) {
    try {
      const playlist = await getPlaylist(id);
      setActive(playlist);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load playlist");
    }
  }

  async function saveCurrentTrack() {
    if (!currentTrack || !active) return;

    try {
      await addToPlaylist(active.id, currentTrack.videoId);
      const playlist = await getPlaylist(active.id);
      setActive(playlist);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to add track");
    }
  }

  return (
    <Card className="flex h-full min-h-0 flex-col">
      <CardHeader className="shrink-0 border-b border-border/60 bg-muted/30">
        <CardTitle>Playlists</CardTitle>
        <CardDescription>Save and organize tracks</CardDescription>
        <form onSubmit={handleCreate} className="flex gap-2 pt-2">
          <Input
            value={name}
            onChange={(event) => setName(event.target.value)}
            placeholder="New playlist"
            className="flex-1"
          />
          <Button type="submit" variant="secondary">
            Create
          </Button>
        </form>
        {error && <p className="text-sm text-destructive">{error}</p>}
      </CardHeader>

      <div className="grid min-h-0 flex-1 grid-rows-[auto_1fr]">
        <ScrollArea className="max-h-40 shrink-0 border-b border-border/60 bg-muted/20">
          <CardContent className="pt-4">
            <ul className="space-y-1">
              {playlists.map((playlist) => (
                <li key={playlist.id}>
                  <Button
                    type="button"
                    variant="ghost"
                    className={cn(
                      "h-auto w-full justify-start px-2 py-2",
                      active?.id === playlist.id && "bg-muted"
                    )}
                    onClick={() => openPlaylist(playlist.id)}
                  >
                    {playlist.name}
                  </Button>
                </li>
              ))}
            </ul>
          </CardContent>
        </ScrollArea>

        <ScrollArea className="min-h-0 flex-1">
          <CardContent className="pt-4">
            {active ? (
              <div className="space-y-4">
                <div className="flex items-center justify-between gap-2">
                  <h3 className="truncate font-medium">{active.name}</h3>
                  {currentTrack && (
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={saveCurrentTrack}
                    >
                      Add current
                    </Button>
                  )}
                </div>
                <Separator />
                <ul className="space-y-3">
                  {active.songs.map((song) => (
                    <li key={song.videoId}>
                      <p className="truncate font-medium">{song.title}</p>
                      <p className="truncate text-sm text-muted-foreground">
                        {song.artist} · {formatDuration(song.duration)}
                      </p>
                    </li>
                  ))}
                </ul>
              </div>
            ) : (
              <p className="py-8 text-center text-sm text-muted-foreground">
                Select a playlist.
              </p>
            )}
          </CardContent>
        </ScrollArea>
      </div>
    </Card>
  );
}
