"use client";

import { Button } from "@/components/ui/button";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Separator } from "@/components/ui/separator";
import { TrackRow } from "@/components/track-row";
import { addToPlaylist, getPlaylist, type PlaylistDetail, type Track } from "@/lib/api";

type Props = {
  playlist: PlaylistDetail;
  currentTrack: Track | null;
  onPlay: (track: Track) => void;
  onQueue: (track: Track) => void;
  onUpdate: (playlist: PlaylistDetail) => void;
};

export function PlaylistView({
  playlist,
  currentTrack,
  onPlay,
  onQueue,
  onUpdate,
}: Props) {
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

  return (
    <div className="flex h-full min-h-0 flex-col">
      <div className="flex shrink-0 items-center justify-between gap-3 border-b border-border/60 px-1 pb-4">
        <div className="min-w-0">
          <h2 className="truncate font-heading text-lg font-semibold">{playlist.name}</h2>
          <p className="text-sm text-muted-foreground">
            {playlist.songs.length} {playlist.songs.length === 1 ? "track" : "tracks"}
          </p>
        </div>
        {currentTrack && (
          <Button type="button" variant="outline" size="sm" onClick={saveCurrentTrack}>
            Add current track
          </Button>
        )}
      </div>

      <ScrollArea className="min-h-0 flex-1 pt-4">
        {playlist.songs.length === 0 ? (
          <p className="py-12 text-center text-sm text-muted-foreground">
            This playlist is empty.
          </p>
        ) : (
          <ul className="space-y-1">
            {playlist.songs.map((track) => (
              <TrackRow key={track.videoId} track={track} onPlay={onPlay} onQueue={onQueue} />
            ))}
          </ul>
        )}
      </ScrollArea>
      <Separator className="mt-4" />
    </div>
  );
}
