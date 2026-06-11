"use client";

import { Loader2, Music2, Pause, Play, RefreshCw } from "lucide-react";
import { useCallback, useEffect, useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  getPlaylist,
  prepareTrack,
  refreshSpotifySongMetadata,
  replacePlaylistSong,
  searchAlternatives,
  streamUrl,
  type PlaylistDetail,
  type Track,
} from "@/lib/api";
import { formatDuration } from "@/lib/format";
import { cn } from "@/lib/utils";

type SearchOverride = {
  artist: string;
  title: string;
  spotifyTrackId: string | null;
};

type Props = {
  playlistId: number;
  track: Track | null;
  spotifyLinked: boolean;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onReplaced: (
    playlist: PlaylistDetail,
    replacement: { oldVideoId: string; newTrack: Track }
  ) => void;
  onTrackUpdated: (track: Track) => void;
  onError: (message: string) => void;
};

function CandidateRow({
  candidate,
  selected,
  previewing,
  previewLoading,
  onSelect,
  onPreview,
  onStopPreview,
}: {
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
        name="alternative-candidate"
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

export function AlternativeModal({
  playlistId,
  track,
  spotifyLinked,
  open,
  onOpenChange,
  onReplaced,
  onTrackUpdated,
  onError,
}: Props) {
  const [phase, setPhase] = useState<"loading" | "ready" | "saving">("loading");
  const [metadataRefreshing, setMetadataRefreshing] = useState(false);
  const [query, setQuery] = useState("");
  const [source, setSource] = useState<"youtube_music" | "youtube" | null>(null);
  const [candidates, setCandidates] = useState<Track[]>([]);
  const [selectedVideoId, setSelectedVideoId] = useState<string | null>(null);
  const [previewingVideoId, setPreviewingVideoId] = useState<string | null>(null);
  const [previewLoadingId, setPreviewLoadingId] = useState<string | null>(null);
  const previewAudioRef = useRef<HTMLAudioElement | null>(null);
  const loadIdRef = useRef(0);
  const onErrorRef = useRef(onError);
  const onOpenChangeRef = useRef(onOpenChange);
  onErrorRef.current = onError;
  onOpenChangeRef.current = onOpenChange;

  const trackVideoId = track?.videoId ?? null;
  const spotifyTrackId = track?.spotifyTrackId ?? null;
  const searchArtist = track?.spotifyArtist?.trim() || track?.artist || "";
  const searchTitle = track?.spotifyTitle?.trim() || track?.title || "";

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

  const usingYoutubeMetadata = Boolean(
    track &&
      spotifyLinked &&
      (!track.spotifyTitle?.trim() ||
        (searchArtist === track.artist && searchTitle === track.title))
  );

  const performSearch = useCallback(
    async (refresh: boolean, override?: SearchOverride) => {
      if (!trackVideoId) return;

      const artist = override?.artist ?? searchArtist;
      const title = override?.title ?? searchTitle;
      const resolvedSpotifyTrackId =
        override !== undefined ? override.spotifyTrackId : spotifyTrackId;

      const loadId = ++loadIdRef.current;
      setPhase("loading");
      setCandidates([]);
      setSelectedVideoId(null);
      setQuery("");
      setSource(null);
      stopPreview();

      try {
        const result = await searchAlternatives({
          artist,
          title,
          spotifyTrackId: resolvedSpotifyTrackId,
          excludeVideoId: trackVideoId,
          refresh,
        });
        if (loadId !== loadIdRef.current) return;
        setQuery(result.query);
        setSource(result.source);
        setCandidates(result.candidates);
        setSelectedVideoId(result.candidates[0]?.videoId ?? null);
        setPhase("ready");
      } catch (err) {
        if (loadId !== loadIdRef.current) return;
        onErrorRef.current(
          err instanceof Error ? err.message : "Failed to find alternatives"
        );
        if (!refresh) {
          onOpenChangeRef.current(false);
        } else {
          setPhase("ready");
        }
      }
    },
    [trackVideoId, spotifyTrackId, searchArtist, searchTitle, stopPreview]
  );

  async function handleUpdateFromSpotify() {
    if (!trackVideoId) return;

    setMetadataRefreshing(true);
    try {
      const result = await refreshSpotifySongMetadata(playlistId, trackVideoId);
      onTrackUpdated(result.song);
      await performSearch(true, {
        artist: result.spotifyArtist,
        title: result.spotifyTitle,
        spotifyTrackId: result.song.spotifyTrackId ?? null,
      });
    } catch (err) {
      onError(err instanceof Error ? err.message : "Failed to update from Spotify");
    } finally {
      setMetadataRefreshing(false);
    }
  }

  useEffect(() => {
    if (!open) {
      loadIdRef.current += 1;
      stopPreview();
      return;
    }
    if (!trackVideoId) return;

    void performSearch(false);
  }, [open, trackVideoId, spotifyTrackId, searchArtist, searchTitle, performSearch, stopPreview]);

  async function handleReplace() {
    if (!track || !selectedVideoId) return;

    setPhase("saving");
    stopPreview();

    try {
      const newTrack = await replacePlaylistSong(playlistId, track.videoId, selectedVideoId);
      const playlist = await getPlaylist(playlistId);
      onReplaced(playlist, { oldVideoId: track.videoId, newTrack });
      onOpenChange(false);
    } catch (err) {
      onError(err instanceof Error ? err.message : "Failed to replace track");
      setPhase("ready");
    }
  }

  const sourceLabel =
    source === "youtube_music"
      ? "YouTube Music results"
      : source === "youtube"
        ? "YouTube results"
        : "No alternatives found";

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="flex h-[min(85vh,640px)] max-h-[min(85vh,640px)] flex-col gap-0 overflow-hidden p-0 sm:max-w-xl">
        <DialogHeader className="shrink-0 border-b border-border/60 px-4 py-4">
          <DialogTitle>Find alternative</DialogTitle>
          <DialogDescription>
            {track ? (
              <>
                Replace{" "}
                <span className="font-medium text-foreground">
                  {searchTitle || track.title}
                </span>{" "}
                with a higher-quality match. Preview candidates, then save your pick.
              </>
            ) : (
              "Loading…"
            )}
          </DialogDescription>
        </DialogHeader>

        <div className="min-h-0 flex-1 overflow-y-auto px-4 py-3">
          {phase === "loading" && (
            <div className="flex items-center justify-center gap-2 py-16 text-sm text-muted-foreground">
              <Loader2 className="size-4 animate-spin" />
              Searching for alternatives…
            </div>
          )}

          {phase !== "loading" && track && (
            <div className="space-y-3 pb-2">
              <div className="rounded-md bg-muted/50 p-3 text-xs">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <p className="text-muted-foreground">Normalized search</p>
                  <div className="flex flex-wrap gap-1.5">
                    {spotifyLinked && (
                      <Button
                        type="button"
                        size="xs"
                        variant="outline"
                        disabled={phase !== "ready" || metadataRefreshing}
                        onClick={() => void handleUpdateFromSpotify()}
                      >
                        {metadataRefreshing ? (
                          <Loader2 className="size-3 animate-spin" />
                        ) : (
                          <Music2 className="size-3 text-[#1db954]" />
                        )}
                        Update from Spotify
                      </Button>
                    )}
                    <Button
                      type="button"
                      size="xs"
                      variant="outline"
                      disabled={phase !== "ready" || metadataRefreshing}
                      onClick={() => void performSearch(true)}
                    >
                      <RefreshCw className="size-3" />
                      Search again
                    </Button>
                  </div>
                </div>
                <p className="mt-1 font-mono text-foreground">
                  {query || `${searchArtist} ${searchTitle}`}
                </p>
                {usingYoutubeMetadata && (
                  <p className="mt-2 text-amber-600 dark:text-amber-500">
                    Search is using the YouTube video title. Use Update from Spotify for the
                    original track name.
                  </p>
                )}
                {!usingYoutubeMetadata &&
                  spotifyTrackId &&
                  (searchTitle !== track.title || searchArtist !== track.artist) && (
                    <p className="mt-2 text-muted-foreground">
                      Using Spotify metadata — current video is “{track.title}” by {track.artist}
                    </p>
                  )}
                <p className="mt-2 text-muted-foreground">{sourceLabel}</p>
              </div>

              <div className="rounded-md border border-dashed border-border/60 p-2">
                <p className="text-xs font-medium text-muted-foreground">Current track</p>
                <p className="truncate text-sm font-medium">{track.title}</p>
                <p className="truncate text-xs text-muted-foreground">
                  {track.artist} · {formatDuration(track.duration)}
                </p>
              </div>

              {candidates.length === 0 ? (
                <p className="py-8 text-center text-sm text-muted-foreground">
                  No alternatives found for this track.
                </p>
              ) : (
                <div className="space-y-1.5">
                  {candidates.map((candidate) => (
                    <CandidateRow
                      key={candidate.videoId}
                      candidate={candidate}
                      selected={selectedVideoId === candidate.videoId}
                      previewing={previewingVideoId === candidate.videoId}
                      previewLoading={previewLoadingId === candidate.videoId}
                      onSelect={() => setSelectedVideoId(candidate.videoId)}
                      onPreview={() => void startPreview(candidate.videoId)}
                      onStopPreview={stopPreview}
                    />
                  ))}
                </div>
              )}
            </div>
          )}
        </div>

        <DialogFooter className="shrink-0 border-t border-border/60 bg-muted/30 px-4 py-3">
          <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
            Cancel
          </Button>
          <Button
            type="button"
            disabled={phase !== "ready" || !selectedVideoId}
            onClick={() => void handleReplace()}
          >
            {phase === "saving" ? (
              <>
                <Loader2 className="size-4 animate-spin" />
                Replacing…
              </>
            ) : (
              "Replace with selected"
            )}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
