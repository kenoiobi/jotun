"use client";

import { CheckCircle2, CircleAlert, Loader2, Pause, Play, Search } from "lucide-react";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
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
import {
  getPlaylist,
  importSpotifyPlaylist,
  prepareTrack,
  previewSpotifyPlaylist,
  streamUrl,
  type PlaylistDetail,
  type SpotifyImportPreview,
  type SpotifyImportPreviewTrack,
  type SpotifyImportResult,
  type SpotifyPlaylistSummary,
  type Track,
} from "@/lib/api";
import { formatDuration } from "@/lib/format";
import { cn } from "@/lib/utils";

type TrackSelection = {
  included: boolean;
  videoId: string | null;
};

type Props = {
  playlist: SpotifyPlaylistSummary | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onImported: (playlist: PlaylistDetail, result: SpotifyImportResult) => void;
  onError: (message: string) => void;
};

function statusLabel(track: SpotifyImportPreviewTrack) {
  if (track.status === "matched_music") return "Matched on YouTube Music";
  if (track.status === "matched_youtube") return "Found on YouTube — pick a match";
  return "No match found";
}

function statusIcon(track: SpotifyImportPreviewTrack) {
  if (track.status === "unmatched") {
    return <CircleAlert className="size-4 shrink-0 text-destructive" />;
  }
  if (track.status === "matched_youtube") {
    return <Search className="size-4 shrink-0 text-amber-500" />;
  }
  return <CheckCircle2 className="size-4 shrink-0 text-[#1db954]" />;
}

function initialSelection(track: SpotifyImportPreviewTrack): TrackSelection {
  if (track.status === "matched_music" && track.match) {
    return { included: true, videoId: track.match.videoId };
  }

  return { included: false, videoId: null };
}

function CandidateRow({
  groupName,
  candidate,
  selected,
  previewing,
  previewLoading,
  onSelect,
  onPreview,
  onStopPreview,
}: {
  groupName: string;
  candidate: Track;
  selected: boolean;
  previewing: boolean;
  previewLoading: boolean;
  onSelect: () => void;
  onPreview: () => void;
  onStopPreview: () => void;
}) {
  return (
    <label
      className={cn(
        "flex cursor-pointer items-center gap-2 rounded-md border p-2 transition-colors",
        selected ? "border-primary/50 bg-primary/5" : "border-border/60 hover:bg-muted/50"
      )}
    >
      <input
        type="radio"
        name={groupName}
        checked={selected}
        onChange={onSelect}
        className="size-3.5 shrink-0 accent-primary"
      />
      {candidate.thumbnailUrl ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={candidate.thumbnailUrl} alt="" className="size-10 rounded object-cover" />
      ) : (
        <div className="size-10 rounded bg-muted" />
      )}
      <div className="min-w-0 flex-1">
        <p className="truncate text-xs font-medium">{candidate.title}</p>
        <p className="truncate text-xs text-muted-foreground">
          {candidate.artist} · {formatDuration(candidate.duration)}
        </p>
      </div>
      <Button
        type="button"
        size="xs"
        variant={previewing ? "default" : "outline"}
        disabled={previewLoading}
        onClick={(event) => {
          event.preventDefault();
          event.stopPropagation();
          if (previewing) onStopPreview();
          else onPreview();
        }}
      >
        {previewLoading ? (
          <Loader2 className="size-3 animate-spin" />
        ) : previewing ? (
          <Pause className="size-3" />
        ) : (
          <Play className="size-3" />
        )}
        {previewLoading ? "Loading" : previewing ? "Stop" : "Preview"}
      </Button>
    </label>
  );
}

export function SpotifyImportModal({ playlist, open, onOpenChange, onImported, onError }: Props) {
  const [phase, setPhase] = useState<"loading" | "ready" | "saving">("loading");
  const [preview, setPreview] = useState<SpotifyImportPreview | null>(null);
  const [selections, setSelections] = useState<Record<string, TrackSelection>>({});
  const [previewingVideoId, setPreviewingVideoId] = useState<string | null>(null);
  const [previewLoadingId, setPreviewLoadingId] = useState<string | null>(null);
  const previewAudioRef = useRef<HTMLAudioElement | null>(null);
  const onErrorRef = useRef(onError);
  const onOpenChangeRef = useRef(onOpenChange);
  onErrorRef.current = onError;
  onOpenChangeRef.current = onOpenChange;

  const spotifyPlaylistId = playlist?.id ?? null;

  const stopPreview = useCallback(() => {
    const audio = previewAudioRef.current;
    if (audio) {
      audio.pause();
      audio.removeAttribute("src");
    }
    setPreviewingVideoId(null);
  }, []);

  const startPreview = useCallback(
    async (videoId: string) => {
      stopPreview();
      setPreviewLoadingId(videoId);

      try {
        await prepareTrack(videoId);

        const audio = previewAudioRef.current ?? new Audio();
        audio.crossOrigin = "anonymous";
        previewAudioRef.current = audio;
        audio.src = streamUrl(videoId);
        audio.currentTime = 0;

        await audio.play();
        setPreviewingVideoId(videoId);
        audio.onended = () => setPreviewingVideoId(null);
      } catch {
        onErrorRef.current("Preview playback failed — try again in a moment");
      } finally {
        setPreviewLoadingId(null);
      }
    },
    [stopPreview]
  );

  useEffect(() => {
    if (!open) {
      stopPreview();
      return;
    }
    if (!spotifyPlaylistId) return;

    let cancelled = false;
    setPhase("loading");
    setPreview(null);
    setSelections({});
    stopPreview();

    void previewSpotifyPlaylist(spotifyPlaylistId)
      .then((data) => {
        if (cancelled) return;
        const nextSelections = Object.fromEntries(
          data.tracks.map((track) => [track.spotifyId, initialSelection(track)])
        );
        setPreview(data);
        setSelections(nextSelections);
        setPhase("ready");
      })
      .catch((err) => {
        if (cancelled) return;
        onErrorRef.current(
          err instanceof Error ? err.message : "Failed to preview Spotify playlist"
        );
        onOpenChangeRef.current(false);
      });

    return () => {
      cancelled = true;
    };
  }, [open, spotifyPlaylistId, stopPreview]);

  const includedCount = useMemo(
    () =>
      Object.values(selections).filter((selection) => selection.included && selection.videoId)
        .length,
    [selections]
  );

  function setIncluded(spotifyId: string, included: boolean) {
    setSelections((prev) => ({
      ...prev,
      [spotifyId]: { ...prev[spotifyId], included },
    }));
  }

  function setVideoId(spotifyId: string, videoId: string) {
    setSelections((prev) => ({
      ...prev,
      [spotifyId]: { included: true, videoId },
    }));
  }

  async function handleImport() {
    if (!playlist || !preview) return;

    const payload = Object.entries(selections)
      .filter(([, selection]) => selection.included && selection.videoId)
      .map(([spotifyId, selection]) => ({
        spotifyId,
        videoId: selection.videoId!,
      }));

    if (payload.length === 0) {
      onError("Select at least one track to import");
      return;
    }

    setPhase("saving");
    stopPreview();

    try {
      const result = await importSpotifyPlaylist(playlist.id, payload);
      const detail = await getPlaylist(result.playlist.id);
      onImported(detail, result);
      onOpenChange(false);
    } catch (err) {
      onError(err instanceof Error ? err.message : "Spotify import failed");
      setPhase("ready");
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="flex max-h-[85vh] flex-col gap-0 overflow-hidden p-0 sm:max-w-2xl">
        <DialogHeader className="border-b border-border/60 px-4 py-4">
          <DialogTitle>Import from Spotify</DialogTitle>
          <DialogDescription>
            {playlist
              ? `Matching tracks for “${playlist.name}”. Review matches, preview YouTube results, then import.`
              : "Loading…"}
          </DialogDescription>
        </DialogHeader>

        <ScrollArea className="min-h-0 flex-1 px-4 py-3">
          {phase === "loading" && (
            <div className="flex items-center justify-center gap-2 py-16 text-sm text-muted-foreground">
              <Loader2 className="size-4 animate-spin" />
              Matching tracks on YouTube…
            </div>
          )}

          {phase !== "loading" && preview && (
            <ul className="space-y-3 pb-2">
              {preview.tracks.map((track) => {
                const selection = selections[track.spotifyId] ?? initialSelection(track);

                return (
                  <li
                    key={track.spotifyId}
                    className="rounded-lg border border-border/60 bg-card/50 p-3"
                  >
                    <div className="flex items-start gap-2">
                      <input
                        type="checkbox"
                        checked={selection.included && Boolean(selection.videoId)}
                        disabled={!selection.videoId}
                        onChange={(event) => setIncluded(track.spotifyId, event.target.checked)}
                        className="mt-1 size-4 shrink-0 accent-primary"
                      />
                      <div className="min-w-0 flex-1 space-y-2">
                        <div>
                          <p className="font-medium leading-snug">{track.title}</p>
                          <p className="text-sm text-muted-foreground">{track.artist}</p>
                        </div>

                        <div className="flex items-center gap-1.5 text-xs">
                          {statusIcon(track)}
                          <span
                            className={cn(
                              track.status === "unmatched" && "text-destructive",
                              track.status === "matched_youtube" && "text-amber-600 dark:text-amber-400"
                            )}
                          >
                            {statusLabel(track)}
                          </span>
                        </div>

                        {track.status === "matched_music" && track.match && (
                          <div className="flex items-center gap-2 rounded-md bg-muted/50 p-2">
                            {track.match.thumbnailUrl ? (
                              // eslint-disable-next-line @next/next/no-img-element
                              <img
                                src={track.match.thumbnailUrl}
                                alt=""
                                className="size-10 rounded object-cover"
                              />
                            ) : (
                              <div className="size-10 rounded bg-muted" />
                            )}
                            <div className="min-w-0 flex-1">
                              <p className="truncate text-xs font-medium">{track.match.title}</p>
                              <p className="truncate text-xs text-muted-foreground">
                                {track.match.artist} · {formatDuration(track.match.duration)}
                              </p>
                            </div>
                            <Button
                              type="button"
                              size="xs"
                              variant={
                                previewingVideoId === track.match.videoId ? "default" : "outline"
                              }
                              disabled={previewLoadingId === track.match.videoId}
                              onClick={() => {
                                if (previewingVideoId === track.match!.videoId) stopPreview();
                                else void startPreview(track.match!.videoId);
                              }}
                            >
                              {previewLoadingId === track.match.videoId ? (
                                <Loader2 className="size-3 animate-spin" />
                              ) : previewingVideoId === track.match.videoId ? (
                                <Pause className="size-3" />
                              ) : (
                                <Play className="size-3" />
                              )}
                            </Button>
                          </div>
                        )}

                        {track.status === "matched_youtube" && (
                          <div className="space-y-1.5">
                            {track.candidates.map((candidate) => (
                              <CandidateRow
                                key={candidate.videoId}
                                groupName={`spotify-candidate-${track.spotifyId}`}
                                candidate={candidate}
                                selected={selection.videoId === candidate.videoId}
                                previewing={previewingVideoId === candidate.videoId}
                                previewLoading={previewLoadingId === candidate.videoId}
                                onSelect={() => setVideoId(track.spotifyId, candidate.videoId)}
                                onPreview={() => void startPreview(candidate.videoId)}
                                onStopPreview={stopPreview}
                              />
                            ))}
                          </div>
                        )}

                        {track.status === "unmatched" && (
                          <p className="text-xs text-muted-foreground">
                            Searched: <span className="font-mono">{track.query}</span>
                          </p>
                        )}
                      </div>
                    </div>
                  </li>
                );
              })}
            </ul>
          )}
        </ScrollArea>

        <DialogFooter className="border-t border-border/60 bg-muted/30 px-4 py-3">
          <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
            Cancel
          </Button>
          <Button
            type="button"
            disabled={phase !== "ready" || includedCount === 0}
            onClick={() => void handleImport()}
          >
            {phase === "saving" ? (
              <>
                <Loader2 className="size-4 animate-spin" />
                Importing…
              </>
            ) : (
              `Import ${includedCount} track${includedCount === 1 ? "" : "s"}`
            )}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
