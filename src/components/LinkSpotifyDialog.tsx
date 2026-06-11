"use client";

import { Loader2, Music2 } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { ScrollArea } from "@/components/ui/scroll-area";
import {
  getSpotifyPlaylists,
  linkSpotifyPlaylist,
  type SpotifyPlaylistSummary,
} from "@/lib/api";

type Props = {
  playlistId: number;
  playlistName: string;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onLinked: () => void;
  onError: (message: string) => void;
};

export function LinkSpotifyDialog({
  playlistId,
  playlistName,
  open,
  onOpenChange,
  onLinked,
  onError,
}: Props) {
  const [playlists, setPlaylists] = useState<SpotifyPlaylistSummary[]>([]);
  const [loading, setLoading] = useState(false);
  const [linkingId, setLinkingId] = useState<string | null>(null);
  const onErrorRef = useRef(onError);
  const onOpenChangeRef = useRef(onOpenChange);
  onErrorRef.current = onError;
  onOpenChangeRef.current = onOpenChange;

  useEffect(() => {
    if (!open) return;

    let cancelled = false;
    setLoading(true);

    void getSpotifyPlaylists()
      .then((items) => {
        if (cancelled) return;
        setPlaylists(items);
      })
      .catch((err) => {
        if (cancelled) return;
        onErrorRef.current(
          err instanceof Error ? err.message : "Failed to load Spotify playlists"
        );
        onOpenChangeRef.current(false);
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [open]);

  async function handleLink(spotifyPlaylist: SpotifyPlaylistSummary) {
    setLinkingId(spotifyPlaylist.id);
    try {
      await linkSpotifyPlaylist(playlistId, spotifyPlaylist.id);
      onLinked();
      onOpenChange(false);
    } catch (err) {
      onError(err instanceof Error ? err.message : "Failed to link Spotify playlist");
    } finally {
      setLinkingId(null);
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="flex max-h-[min(80vh,520px)] flex-col gap-0 overflow-hidden p-0 sm:max-w-md">
        <DialogHeader className="shrink-0 border-b border-border/60 px-4 py-4">
          <DialogTitle>Link to Spotify</DialogTitle>
          <DialogDescription>
            Connect “{playlistName}” to a Spotify playlist so you can sync changes.
          </DialogDescription>
        </DialogHeader>

        <ScrollArea className="min-h-0 flex-1 px-4 py-3">
          {loading ? (
            <div className="flex items-center justify-center gap-2 py-12 text-sm text-muted-foreground">
              <Loader2 className="size-4 animate-spin" />
              Loading Spotify playlists…
            </div>
          ) : playlists.length === 0 ? (
            <p className="py-12 text-center text-sm text-muted-foreground">No Spotify playlists found.</p>
          ) : (
            <ul className="space-y-1 pb-2">
              {playlists.map((spotifyPlaylist) => (
                <li key={spotifyPlaylist.id}>
                  <Button
                    type="button"
                    variant="ghost"
                    className="h-auto w-full justify-start gap-2 px-2 py-2"
                    disabled={linkingId !== null}
                    onClick={() => void handleLink(spotifyPlaylist)}
                  >
                    <Music2 className="size-4 shrink-0 text-[#1db954]" />
                    <span className="min-w-0 flex-1 truncate text-left">{spotifyPlaylist.name}</span>
                    <span className="shrink-0 text-xs text-muted-foreground">
                      {linkingId === spotifyPlaylist.id ? (
                        <Loader2 className="size-3 animate-spin" />
                      ) : (
                        "Link"
                      )}
                    </span>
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
