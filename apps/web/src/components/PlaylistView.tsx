"use client";

import { Link2, Loader2, RefreshCw, Shuffle, Trash2 } from "lucide-react";
import { useEffect, useState } from "react";
import { LinkSpotifyDialog } from "@/components/LinkSpotifyDialog";
import { SpotifySyncModal } from "@/components/SpotifySyncModal";
import { SpotifyTag } from "@/components/SpotifyTag";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Separator } from "@/components/ui/separator";
import { TrackRow } from "@/components/track-row";
import {
  addToPlaylist,
  deletePlaylist,
  getPlaylist,
  getSpotifyStatus,
  syncSpotifyPlaylist,
  type PlaylistDetail,
  type SpotifySyncResult,
  type Track,
} from "@/lib/api";

function noopError(_message: string) {}

type Props = {
  playlist: PlaylistDetail;
  currentTrack: Track | null;
  onPlay: (track: Track) => void;
  onQueue: (track: Track) => void;
  onShuffle: (tracks: Track[]) => void;
  onFindAlternative: (track: Track) => void;
  onUpdate: (playlist: PlaylistDetail) => void;
  onDeleted: () => void;
  onError?: (message: string) => void;
  isPlaying?: boolean;
};

export function PlaylistView({
  playlist,
  currentTrack,
  onPlay,
  onQueue,
  onShuffle,
  onFindAlternative,
  onUpdate,
  onDeleted,
  onError,
  isPlaying = false,
}: Props) {
  const [deleteOpen, setDeleteOpen] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [syncing, setSyncing] = useState(false);
  const [syncModalOpen, setSyncModalOpen] = useState(false);
  const [syncResult, setSyncResult] = useState<SpotifySyncResult | null>(null);
  const [syncError, setSyncError] = useState<string | null>(null);
  const [linkOpen, setLinkOpen] = useState(false);
  const [spotifyConnected, setSpotifyConnected] = useState(false);

  const isSpotifyPlaylist = Boolean(playlist.spotifyPlaylistId);

  useEffect(() => {
    void getSpotifyStatus()
      .then((status) => setSpotifyConnected(status.connected))
      .catch(() => setSpotifyConnected(false));
  }, []);

  async function saveCurrentTrack() {
    if (!currentTrack) return;

    try {
      await addToPlaylist(playlist.id, currentTrack.videoId);
      const updated = await getPlaylist(playlist.id);
      onUpdate(updated);
    } catch {
      // ignore — sidebar handles errors on create
    }
  }

  async function handleSync() {
    setSyncing(true);
    setSyncError(null);
    setSyncResult(null);
    try {
      const result = await syncSpotifyPlaylist(playlist.id);
      const updated = await getPlaylist(result.playlist.id);
      onUpdate(updated);
      setSyncResult(result);
      setSyncModalOpen(true);
    } catch (err) {
      const message = err instanceof Error ? err.message : "Spotify sync failed";
      setSyncError(message);
      setSyncModalOpen(true);
    } finally {
      setSyncing(false);
    }
  }

  async function handleDelete() {
    setDeleting(true);
    try {
      await deletePlaylist(playlist.id);
      setDeleteOpen(false);
      onDeleted();
    } catch (err) {
      onError?.(err instanceof Error ? err.message : "Failed to delete playlist");
    } finally {
      setDeleting(false);
    }
  }

  return (
    <>
      <div className="flex h-full min-h-0 flex-col">
        <div className="flex shrink-0 items-center justify-between gap-3 border-b border-border/60 px-1 pb-4">
          <div className="min-w-0">
            <div className="flex min-w-0 flex-wrap items-center gap-2">
              <h2 className="truncate font-heading text-lg font-semibold">{playlist.name}</h2>
              {isSpotifyPlaylist && <SpotifyTag />}
            </div>
            <p className="text-sm text-muted-foreground">
              {playlist.songs.length} {playlist.songs.length === 1 ? "track" : "tracks"}
            </p>
          </div>
          <div className="flex shrink-0 flex-wrap items-center justify-end gap-2">
            {spotifyConnected && !isSpotifyPlaylist && (
              <Button type="button" variant="outline" size="sm" onClick={() => setLinkOpen(true)}>
                <Link2 className="size-4" />
                Link Spotify
              </Button>
            )}
            {isSpotifyPlaylist && (
              <Button
                type="button"
                variant="outline"
                size="sm"
                disabled={syncing}
                onClick={() => void handleSync()}
              >
                {syncing ? (
                  <Loader2 className="size-4 animate-spin" />
                ) : (
                  <RefreshCw className="size-4" />
                )}
                Sync
              </Button>
            )}
            <Button
              type="button"
              variant="outline"
              size="sm"
              disabled={playlist.songs.length === 0}
              onClick={() => onShuffle(playlist.songs)}
            >
              <Shuffle className="size-4" />
              Shuffle
            </Button>
            {currentTrack && (
              <Button type="button" variant="outline" size="sm" onClick={saveCurrentTrack}>
                Add current track
              </Button>
            )}
            <Button
              type="button"
              variant="outline"
              size="sm"
              className="text-destructive hover:text-destructive"
              onClick={() => setDeleteOpen(true)}
            >
              <Trash2 className="size-4" />
              Delete
            </Button>
          </div>
        </div>

        <ScrollArea className="min-h-0 flex-1 pt-4">
          {playlist.songs.length === 0 ? (
            <p className="py-12 text-center text-sm text-muted-foreground">
              This playlist is empty.
            </p>
          ) : (
            <ul className="space-y-1">
              {playlist.songs.map((track, index) => (
                <TrackRow
                  key={track.videoId}
                  position={index + 1}
                  track={track}
                  isActive={currentTrack?.videoId === track.videoId}
                  isPlaying={isPlaying && currentTrack?.videoId === track.videoId}
                  onPlay={onPlay}
                  onQueue={onQueue}
                  onFindAlternative={onFindAlternative}
                />
              ))}
            </ul>
          )}
        </ScrollArea>
        <Separator className="mt-4" />
      </div>

      <SpotifySyncModal
        open={syncModalOpen}
        onOpenChange={setSyncModalOpen}
        playlistName={playlist.name}
        result={syncResult}
        error={syncError}
      />

      <LinkSpotifyDialog
        playlistId={playlist.id}
        playlistName={playlist.name}
        open={linkOpen}
        onOpenChange={setLinkOpen}
        onLinked={async () => {
          const updated = await getPlaylist(playlist.id);
          onUpdate(updated);
        }}
        onError={onError ?? noopError}
      />

      <Dialog open={deleteOpen} onOpenChange={setDeleteOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Delete playlist?</DialogTitle>
            <DialogDescription>
              Delete “{playlist.name}”? This removes the playlist only — cached songs stay in the
              library. This cannot be undone.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => setDeleteOpen(false)}>
              Cancel
            </Button>
            <Button
              type="button"
              variant="destructive"
              disabled={deleting}
              onClick={() => void handleDelete()}
            >
              {deleting ? (
                <>
                  <Loader2 className="size-4 animate-spin" />
                  Deleting…
                </>
              ) : (
                "Delete playlist"
              )}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}
