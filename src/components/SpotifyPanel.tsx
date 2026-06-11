"use client";

import { Loader2, Music2 } from "lucide-react";
import { useCallback, useEffect, useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import { SpotifyImportModal } from "@/components/SpotifyImportModal";
import {
  disconnectSpotify,
  getSpotifyLoginUrl,
  getSpotifyPlaylists,
  getSpotifyStatus,
  type PlaylistDetail,
  type SpotifyPlaylistSummary,
  type SpotifyImportResult,
} from "@/lib/api";

type Props = {
  onImported: (playlist: PlaylistDetail, result: SpotifyImportResult) => void;
  onError: (message: string) => void;
};

export function SpotifyPanel({ onImported, onError }: Props) {
  const [connected, setConnected] = useState(false);
  const [displayName, setDisplayName] = useState<string | null>(null);
  const [oauthReady, setOauthReady] = useState(false);
  const [playlists, setPlaylists] = useState<SpotifyPlaylistSummary[]>([]);
  const [loadingStatus, setLoadingStatus] = useState(true);
  const [loadingPlaylists, setLoadingPlaylists] = useState(false);
  const [importTarget, setImportTarget] = useState<SpotifyPlaylistSummary | null>(null);
  const [importOpen, setImportOpen] = useState(false);
  const onErrorRef = useRef(onError);
  onErrorRef.current = onError;

  const refreshStatus = useCallback(async () => {
    setLoadingStatus(true);
    try {
      const status = await getSpotifyStatus();
      setConnected(status.connected);
      setDisplayName(status.displayName);
      setOauthReady(status.hasClientId && status.hasClientSecret);
    } catch (err) {
      onErrorRef.current(
        err instanceof Error ? err.message : "Failed to load Spotify status"
      );
    } finally {
      setLoadingStatus(false);
    }
  }, []);

  const refreshPlaylists = useCallback(async () => {
    setLoadingPlaylists(true);
    try {
      const items = await getSpotifyPlaylists();
      setPlaylists(items);
    } catch (err) {
      onErrorRef.current(
        err instanceof Error ? err.message : "Failed to load Spotify playlists"
      );
      setPlaylists([]);
    } finally {
      setLoadingPlaylists(false);
    }
  }, []);

  useEffect(() => {
    void refreshStatus();
  }, [refreshStatus]);

  useEffect(() => {
    if (typeof window === "undefined") return;

    const params = new URLSearchParams(window.location.search);
    const error = params.get("spotify_error");
    const connectedParam = params.get("spotify");

    if (error) {
      onErrorRef.current(`Spotify connection failed: ${error.replaceAll("_", " ")}`);
    }

    if (error || connectedParam === "connected") {
      const url = new URL(window.location.href);
      url.searchParams.delete("spotify");
      url.searchParams.delete("spotify_error");
      window.history.replaceState({}, "", url.pathname + url.search + url.hash);
    }

    if (connectedParam === "connected") {
      void refreshStatus();
    }
  }, [refreshStatus]);

  useEffect(() => {
    if (connected) {
      void refreshPlaylists();
    } else {
      setPlaylists([]);
    }
  }, [connected, refreshPlaylists]);

  function handleConnect() {
    window.location.href = getSpotifyLoginUrl();
  }

  async function handleDisconnect() {
    try {
      await disconnectSpotify();
      setConnected(false);
      setDisplayName(null);
      setPlaylists([]);
    } catch (err) {
      onError(err instanceof Error ? err.message : "Failed to disconnect Spotify");
    }
  }

  function handleImport(spotifyPlaylist: SpotifyPlaylistSummary) {
    setImportTarget(spotifyPlaylist);
    setImportOpen(true);
  }

  if (loadingStatus) {
    return (
      <div className="border-b border-border/60 px-4 py-3 text-xs text-muted-foreground">
        Checking Spotify…
      </div>
    );
  }

  return (
    <>
      <div className="border-b border-border/60 px-4 py-3">
        <div className="flex items-center gap-2">
          <Music2 className="size-4 text-[#1db954]" />
          <h2 className="font-heading text-sm font-semibold">Spotify</h2>
        </div>

        {!oauthReady && (
          <p className="mt-2 text-xs text-destructive">
            Set SPOTIFY_CLIENT_ID and SPOTIFY_CLIENT_SECRET on the API server, and register callback{" "}
            <span className="font-mono">http://127.0.0.1:3333/spotify/callback</span> in the
            Spotify Developer Dashboard.
          </p>
        )}

        {connected ? (
          <div className="mt-2 space-y-2">
            <p className="text-xs text-muted-foreground">
              Connected{displayName ? ` as ${displayName}` : ""}
            </p>
            <Button type="button" variant="outline" size="sm" onClick={() => void handleDisconnect()}>
              Disconnect
            </Button>

            {loadingPlaylists ? (
              <p className="text-xs text-muted-foreground">Loading playlists…</p>
            ) : playlists.length === 0 ? (
              <p className="text-xs text-muted-foreground">No playlists found.</p>
            ) : (
              <ul className="max-h-40 space-y-1 overflow-y-auto pt-1">
                {playlists.map((playlist) => (
                  <li key={playlist.id} className="flex items-center gap-1">
                    <span className="min-w-0 flex-1 truncate text-xs">{playlist.name}</span>
                    <Button
                      type="button"
                      size="xs"
                      variant="secondary"
                      disabled={importOpen}
                      onClick={() => handleImport(playlist)}
                    >
                      {importOpen && importTarget?.id === playlist.id ? (
                        <Loader2 className="size-3 animate-spin" />
                      ) : (
                        "Import"
                      )}
                    </Button>
                  </li>
                ))}
              </ul>
            )}
          </div>
        ) : (
          <Button
            type="button"
            variant="outline"
            size="sm"
            className="mt-2 w-full"
            disabled={!oauthReady}
            onClick={handleConnect}
          >
            Connect Spotify
          </Button>
        )}
      </div>

      <SpotifyImportModal
        playlist={importTarget}
        open={importOpen}
        onOpenChange={setImportOpen}
        onImported={onImported}
        onError={onError}
      />
    </>
  );
}
