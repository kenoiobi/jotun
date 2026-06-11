"use client";

import Link from "next/link";
import { useCallback, useEffect, useRef, useState } from "react";
import { JotunMark } from "@/components/JotunMark";
import { APP_NAME, APP_TAGLINE } from "@/lib/brand";
import { useAudioPlayer } from "@/hooks/useAudioPlayer";
import { useQueue } from "@/hooks/useQueue";
import { useSearchHistory } from "@/hooks/useSearchHistory";
import { ErrorToastProvider, useErrorToast } from "@/components/error-toast";
import { AlternativeModal } from "@/components/AlternativeModal";
import { PlayerBar } from "@/components/PlayerBar";
import { PlaylistSidebar } from "@/components/PlaylistSidebar";
import { PlaylistView } from "@/components/PlaylistView";
import { SearchBar } from "@/components/SearchBar";
import { EqPanel } from "@/components/EqPanel";
import { SearchResults } from "@/components/SearchResults";
import { ThemeToggle } from "@/components/theme-toggle";
import type { PlaylistDetail, Track } from "@/lib/api";

function AppShellContent() {
  const queue = useQueue();
  const player = useAudioPlayer(queue.next);
  const searchHistory = useSearchHistory();
  const { showError } = useErrorToast();
  const lastPlayerErrorRef = useRef<string | null>(null);
  const restoreStartedRef = useRef<string | null>(null);

  const [searchResults, setSearchResults] = useState<Track[]>([]);
  const [searchQuery, setSearchQuery] = useState<string | null>(null);
  const [searchLoading, setSearchLoading] = useState(false);
  const [activePlaylist, setActivePlaylist] = useState<PlaylistDetail | null>(null);
  const [playlistRefreshKey, setPlaylistRefreshKey] = useState(0);
  const [eqPanelOpen, setEqPanelOpen] = useState(false);
  const [alternativeTrack, setAlternativeTrack] = useState<Track | null>(null);
  const [alternativeOpen, setAlternativeOpen] = useState(false);

  const canFindAlternativeInPlaylist = Boolean(
    activePlaylist &&
      player.track &&
      activePlaylist.songs.some((song) => song.videoId === player.track!.videoId)
  );

  const openFindAlternative = useCallback(
    (track: Track) => {
      player.pause();
      setAlternativeTrack(track);
      setAlternativeOpen(true);
    },
    [player]
  );

  const handlePlaylistReplaced = useCallback(
    (playlist: PlaylistDetail, replacement: { oldVideoId: string; newTrack: Track }) => {
      setActivePlaylist(playlist);
      queue.replaceTrack(replacement.oldVideoId, replacement.newTrack);

      if (player.track?.videoId !== replacement.oldVideoId) return;

      const wasPlaying = player.isPlaying;
      restoreStartedRef.current = replacement.newTrack.videoId;
      void player.loadTrack(replacement.newTrack, {
        autoplay: wasPlaying,
        startTime: 0,
      });
    },
    [player, queue]
  );

  const handleShufflePlaylist = useCallback(
    (tracks: Track[]) => {
      player.primeAudioContext();
      const first = queue.playAllShuffled(tracks);
      if (!first) return;

      restoreStartedRef.current = first.videoId;
      void player.loadTrack(first, { autoplay: true, startTime: 0 });
    },
    [player, queue]
  );

  const handlePlay = useCallback(
    (track: Track) => {
      player.primeAudioContext();
      queue.playNow(track);

      if (player.track?.videoId === track.videoId && !player.isLoading) {
        if (!player.isPlaying) {
          void player.toggle();
        }
        restoreStartedRef.current = track.videoId;
        return;
      }

      restoreStartedRef.current = track.videoId;
      void player.loadTrack(track, { autoplay: true, startTime: 0 });
    },
    [queue, player]
  );

  useEffect(() => {
    if (!player.audioReady) {
      restoreStartedRef.current = null;
    }
  }, [player.audioReady]);

  useEffect(() => {
    if (!queue.hydrated || !player.audioReady) return;

    const current = queue.current;
    if (!current) {
      restoreStartedRef.current = null;
      return;
    }

    if (player.isLoading && restoreStartedRef.current === current.videoId) return;
    if (player.track?.videoId === current.videoId && !player.isLoading) return;

    restoreStartedRef.current = current.videoId;
    const restore = queue.takeRestorePlayback(current.videoId);

    void player.loadTrack(current, {
      autoplay: restore?.wasPlaying ?? true,
      startTime: restore?.currentTime ?? 0,
    });
  }, [
    queue.hydrated,
    queue.current,
    queue.takeRestorePlayback,
    player.audioReady,
    player.track?.videoId,
    player.isLoading,
    player.loadTrack,
  ]);

  useEffect(() => {
    if (player.isLoading) return;

    const currentVideoId = queue.current?.videoId ?? null;
    if (!restoreStartedRef.current) return;

    if (player.error || player.track?.videoId !== currentVideoId) {
      restoreStartedRef.current = null;
    }
  }, [player.isLoading, player.error, player.track?.videoId, queue.current?.videoId]);

  useEffect(() => {
    function onKeyDown(event: KeyboardEvent) {
      if (event.code !== "Space") return;

      const target = event.target as HTMLElement | null;
      if (target?.closest("input, textarea, select, [contenteditable='true']")) {
        return;
      }

      event.preventDefault();
      player.primeAudioContext();
      void player.toggle();
    }

    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [player.toggle]);

  useEffect(() => {
    if (!player.error) {
      lastPlayerErrorRef.current = null;
      return;
    }
    if (player.error === lastPlayerErrorRef.current) return;
    lastPlayerErrorRef.current = player.error;
    showError(player.error, player.errorCause);
  }, [player.error, player.errorCause, showError]);

  function handleSearchResults(results: Track[], query: string) {
    setSearchResults(results);
    setSearchQuery(query);
    setActivePlaylist(null);
    setEqPanelOpen(false);
  }

  function handleSelectPlaylist(playlist: PlaylistDetail) {
    setActivePlaylist(playlist);
    setEqPanelOpen(false);
  }

  return (
    <div className="flex min-h-0 flex-1 flex-col bg-transparent">
      <header className="sticky top-0 z-20 grid h-14 shrink-0 grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-x-3 border-b border-border/60 bg-card/55 px-4 shadow-sm backdrop-blur-xl supports-[backdrop-filter]:bg-card/45 sm:gap-x-6 sm:px-6 dark:border-sky-950/40 dark:bg-card/45 dark:shadow-[0_1px_0_0_oklch(0.72_0.06_220_/_8%)]">
        <div className="flex min-w-0 items-center gap-2.5">
          <JotunMark className="size-8" />
          <div className="hidden min-w-0 sm:block">
            <h1 className="truncate font-heading text-lg font-semibold tracking-[0.14em] uppercase">
              {APP_NAME}
            </h1>
            <p className="truncate text-[10px] tracking-wide text-muted-foreground">{APP_TAGLINE}</p>
          </div>
        </div>

        <div className="flex min-w-0 justify-center px-1 sm:px-4">
          <SearchBar
            className="w-full max-w-xl"
            onResults={handleSearchResults}
            onSearching={setSearchLoading}
            onError={(message, cause) => {
              if (message) showError(message, cause);
            }}
            history={searchHistory.history}
            onHistoryAdd={searchHistory.add}
            onHistoryRemove={searchHistory.remove}
            onHistoryClear={searchHistory.clear}
          />
        </div>

        <div className="flex shrink-0 items-center justify-end gap-2">
          <Link
            href="/credits"
            className="rounded-md px-2 py-1 text-xs text-muted-foreground transition-colors hover:text-foreground"
          >
            Credits
          </Link>
          <ThemeToggle />
        </div>
      </header>

      <div className="flex min-h-0 flex-1">
        <PlaylistSidebar
          activePlaylistId={activePlaylist?.id ?? null}
          refreshKey={playlistRefreshKey}
          onSelectPlaylist={handleSelectPlaylist}
          onClearSelection={() => setActivePlaylist(null)}
          onSpotifyImported={(playlist, result) => {
            setPlaylistRefreshKey((key) => key + 1);
            handleSelectPlaylist(playlist);
            if (result.skipped > 0) {
              showError(`Imported ${result.imported} tracks. ${result.skipped} were not included.`);
            }
          }}
        />

        <main className="min-h-0 flex-1 overflow-hidden p-4 sm:p-6">
          {eqPanelOpen ? (
            <EqPanel
              track={player.track}
              isPlaying={player.isPlaying}
              eq={player.eq}
              volume={player.volume}
              onVolumeChange={player.setVolume}
            />
          ) : activePlaylist ? (
            <PlaylistView
              playlist={activePlaylist}
              currentTrack={player.track}
              isPlaying={player.isPlaying}
              onPlay={handlePlay}
              onQueue={queue.addNext}
              onShuffle={handleShufflePlaylist}
              onFindAlternative={openFindAlternative}
              onUpdate={setActivePlaylist}
              onDeleted={() => {
                setActivePlaylist(null);
                setPlaylistRefreshKey((key) => key + 1);
              }}
              onError={showError}
            />
          ) : (
            <SearchResults
              results={searchResults}
              query={searchQuery}
              loading={searchLoading}
              onPlay={handlePlay}
              onQueue={queue.addNext}
            />
          )}
        </main>
      </div>

      <PlayerBar
        track={player.track}
        isPlaying={player.isPlaying}
        isLoading={player.isLoading}
        currentTime={player.currentTime}
        duration={player.duration}
        queue={queue.queue}
        currentIndex={queue.currentIndex}
        onToggle={player.toggle}
        onSeek={player.seek}
        onSkip={player.skipBy}
        onNext={queue.next}
        onPrevious={queue.previous}
        onQueueSelect={queue.setCurrentIndex}
        onQueueRemove={queue.removeAt}
        eqPanelOpen={eqPanelOpen}
        onToggleEqPanel={() => setEqPanelOpen((open) => !open)}
        showFindAlternative={canFindAlternativeInPlaylist}
        onFindAlternative={() => {
          if (!player.track) return;
          const playlistTrack = activePlaylist?.songs.find(
            (song) => song.videoId === player.track!.videoId
          );
          openFindAlternative(playlistTrack ?? player.track);
        }}
      />

      {activePlaylist && (
        <AlternativeModal
          playlistId={activePlaylist.id}
          track={alternativeTrack}
          spotifyLinked={Boolean(activePlaylist.spotifyPlaylistId)}
          open={alternativeOpen}
          onOpenChange={setAlternativeOpen}
          onReplaced={handlePlaylistReplaced}
          onTrackUpdated={(updated) => {
            setAlternativeTrack(updated);
            setActivePlaylist((playlist) =>
              playlist
                ? {
                    ...playlist,
                    songs: playlist.songs.map((song) =>
                      song.videoId === updated.videoId ? updated : song
                    ),
                  }
                : playlist
            );
          }}
          onError={showError}
        />
      )}
    </div>
  );
}

export function AppShell() {
  return (
    <ErrorToastProvider>
      <AppShellContent />
    </ErrorToastProvider>
  );
}
