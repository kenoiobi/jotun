"use client";

import { AlertCircle, CheckCircle2, Music2 } from "lucide-react";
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
import type { SpotifySyncResult } from "@/lib/api";

type Props = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  playlistName: string;
  result: SpotifySyncResult | null;
  error: string | null;
};

function Stat({ label, value }: { label: string; value: number }) {
  return (
    <div className="rounded-md border border-border/60 bg-muted/30 px-3 py-2">
      <p className="text-xs text-muted-foreground">{label}</p>
      <p className="text-lg font-semibold tabular-nums">{value}</p>
    </div>
  );
}

export function SpotifySyncModal({ open, onOpenChange, playlistName, result, error }: Props) {
  const hasUnmatched = Boolean(result?.unmatched.length);
  const metadataRefreshed = result?.metadataRefreshed ?? 0;
  const countsMismatch = Boolean(
    result &&
      result.spotifyTrackCount > 0 &&
      result.spotifyTrackCount !== result.localTrackCount
  );

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="flex max-h-[min(85vh,640px)] flex-col gap-0 overflow-hidden p-0 sm:max-w-lg">
        <DialogHeader className="shrink-0 border-b border-border/60 px-4 py-4">
          <DialogTitle className="flex items-center gap-2">
            <Music2 className="size-4 text-[#1db954]" />
            Spotify sync
          </DialogTitle>
          <DialogDescription>
            {error
              ? `Sync failed for “${playlistName}”.`
              : result?.unchanged
                ? `“${playlistName}” is already up to date with Spotify.`
                : result?.catchUp
                  ? `Caught up “${playlistName}” with missing Spotify tracks.`
                  : `Finished syncing “${playlistName}” with Spotify.`}
          </DialogDescription>
        </DialogHeader>

        <ScrollArea className="min-h-0 flex-1 px-4 py-4">
          {error ? (
            <div className="flex gap-2 rounded-md border border-destructive/30 bg-destructive/5 p-3 text-sm text-destructive">
              <AlertCircle className="mt-0.5 size-4 shrink-0" />
              <p>{error}</p>
            </div>
          ) : result ? (
            <div className="space-y-4 pb-2">
              <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
                <Stat label="Spotify tracks" value={result.spotifyTrackCount} />
                <Stat label="Local tracks" value={result.localTrackCount} />
                <Stat label="Added" value={result.added} />
                <Stat label="Removed" value={result.removed} />
                <Stat label="Skipped" value={result.skipped} />
                {metadataRefreshed > 0 && (
                  <Stat label="Names updated" value={metadataRefreshed} />
                )}
              </div>

              {result.catchUp && result.added > 0 && (
                <div className="flex items-start gap-2 rounded-md border border-border/60 bg-muted/30 p-3 text-sm">
                  <CheckCircle2 className="mt-0.5 size-4 shrink-0 text-[#1db954]" />
                  <p className="text-muted-foreground">
                    Spotify hadn&apos;t changed, but {result.added} missing track
                    {result.added === 1 ? " was" : "s were"} found and added.
                  </p>
                </div>
              )}

              {countsMismatch && (
                <div className="flex items-start gap-2 rounded-md border border-amber-500/30 bg-amber-500/5 p-3 text-sm">
                  <AlertCircle className="mt-0.5 size-4 shrink-0 text-amber-600 dark:text-amber-500" />
                  <p className="text-muted-foreground">
                    Spotify has {result.spotifyTrackCount} tracks but this playlist has{" "}
                    {result.localTrackCount}.
                    {result.skipped > 0 || hasUnmatched
                      ? " Some tracks could not be matched on YouTube — see below."
                      : " Run sync again if this still looks wrong."}
                  </p>
                </div>
              )}

              {result.unchanged && metadataRefreshed === 0 && !countsMismatch && (
                <div className="flex items-start gap-2 rounded-md border border-border/60 bg-muted/30 p-3 text-sm">
                  <CheckCircle2 className="mt-0.5 size-4 shrink-0 text-[#1db954]" />
                  <p className="text-muted-foreground">
                    No new tracks on Spotify. Playlist order and content already match.
                  </p>
                </div>
              )}

              {metadataRefreshed > 0 && (
                <div className="flex items-start gap-2 rounded-md border border-border/60 bg-muted/30 p-3 text-sm">
                  <CheckCircle2 className="mt-0.5 size-4 shrink-0 text-[#1db954]" />
                  <p className="text-muted-foreground">
                    Updated Spotify artist/title metadata for {metadataRefreshed} existing track
                    {metadataRefreshed === 1 ? "" : "s"}.
                  </p>
                </div>
              )}

              {hasUnmatched && (
                <div className="space-y-2">
                  <div className="flex items-center gap-2 text-sm font-medium text-destructive">
                    <AlertCircle className="size-4" />
                    Could not match {result.unmatched.length} track
                    {result.unmatched.length === 1 ? "" : "s"}
                  </div>
                  <ul className="space-y-2">
                    {result.unmatched.map((track) => (
                      <li
                        key={track.spotifyId}
                        className="rounded-md border border-destructive/20 bg-destructive/5 p-2 text-xs"
                      >
                        <p className="font-medium">
                          {track.artist} — {track.title}
                        </p>
                        <p className="mt-1 font-mono text-muted-foreground">Search: {track.query}</p>
                      </li>
                    ))}
                  </ul>
                </div>
              )}

              {!hasUnmatched && !error && !result.unchanged && result.skipped === 0 && (
                <div className="flex items-start gap-2 rounded-md border border-border/60 bg-muted/30 p-3 text-sm">
                  <CheckCircle2 className="mt-0.5 size-4 shrink-0 text-[#1db954]" />
                  <p className="text-muted-foreground">All Spotify tracks were synced successfully.</p>
                </div>
              )}
            </div>
          ) : null}
        </ScrollArea>

        <DialogFooter className="shrink-0 border-t border-border/60 bg-muted/30 px-4 py-3">
          <Button type="button" onClick={() => onOpenChange(false)}>
            Done
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
