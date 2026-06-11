import { getSearchCache, setSearchCache } from "@/lib/search-cache";

const API_URL = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:3333";

import type { EqTier } from "@/lib/eq/types";

export type Track = {
  id?: number;
  videoId: string;
  title: string;
  artist: string;
  duration: number;
  thumbnailUrl: string | null;
  cached?: boolean;
  streamUrl?: string;
  preferredEqTier?: EqTier | null;
  volume?: number | null;
};

export type PlaylistSummary = {
  id: number;
  name: string;
  createdAt: string;
};

export type PlaylistDetail = PlaylistSummary & {
  songs: Track[];
};

export class ApiError extends Error {
  readonly details?: string;

  constructor(message: string, body?: Record<string, unknown>) {
    super(message);
    this.name = "ApiError";

    if (typeof body?.details === "string" && body.details.trim()) {
      this.details = body.details;
    }
  }
}

async function fetchWithTimeout(path: string, init?: RequestInit, timeoutMs = 30_000) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);

  try {
    return await fetch(`${API_URL}${path}`, {
      ...init,
      signal: controller.signal,
      headers: {
        "Content-Type": "application/json",
        ...init?.headers,
      },
    });
  } finally {
    clearTimeout(timer);
  }
}

async function api<T>(path: string, init?: RequestInit, timeoutMs = 30_000): Promise<T> {
  const response = await fetchWithTimeout(path, init, timeoutMs);

  if (!response.ok) {
    const body = (await response.json().catch(() => ({}))) as Record<string, unknown>;
    throw new ApiError(
      String(body.message ?? body.error ?? `Request failed (${response.status})`),
      body
    );
  }

  if (response.status === 204) {
    return undefined as T;
  }

  return response.json() as Promise<T>;
}

export function streamUrl(videoId: string) {
  return `${API_URL}/stream/${videoId}`;
}

export type SearchTracksResponse = {
  results: Track[];
  cached: boolean;
};

export async function searchTracks(query: string): Promise<SearchTracksResponse> {
  const local = getSearchCache(query);
  if (local) {
    return { results: local, cached: true };
  }

  const data = await api<{ results: Track[]; cached?: boolean }>(
    `/search?q=${encodeURIComponent(query)}`
  );

  setSearchCache(query, data.results);
  return { results: data.results, cached: data.cached ?? false };
}

export type EqTier = "beginner" | "advanced";

export type EqProfile = {
  tier: EqTier;
  gains: number[];
  isDefault: boolean;
  updatedAt: string;
};

export async function prepareTrack(videoId: string) {
  const data = await api<{ song: Track; streamUrl: string }>(`/songs/${videoId}/prepare`, {
    method: "POST",
  });
  return data;
}

export async function fetchEqProfile(videoId: string, tier: EqTier): Promise<number[] | null> {
  const response = await fetchWithTimeout(
    `/songs/${encodeURIComponent(videoId)}/eq?tier=${tier}`,
    undefined,
    8_000
  );

  if (response.status === 404) {
    return null;
  }

  if (!response.ok) {
    const body = (await response.json().catch(() => ({}))) as Record<string, unknown>;
    throw new ApiError(
      String(body.message ?? body.error ?? `Request failed (${response.status})`),
      body
    );
  }

  const data = (await response.json()) as { profile: EqProfile };
  return data.profile.gains;
}

export async function saveEqProfile(videoId: string, tier: EqTier, gains: number[]) {
  await api<{ profile: EqProfile }>(`/songs/${encodeURIComponent(videoId)}/eq`, {
    method: "PUT",
    body: JSON.stringify({ tier, gains }),
  });
}

export async function listPlaylists() {
  const data = await api<{ playlists: PlaylistSummary[] }>("/playlists");
  return data.playlists;
}

export async function createPlaylist(name: string) {
  const data = await api<{ playlist: PlaylistSummary }>("/playlists", {
    method: "POST",
    body: JSON.stringify({ name }),
  });
  return data.playlist;
}

export async function getPlaylist(id: number) {
  const data = await api<{ playlist: PlaylistDetail }>(`/playlists/${id}`);
  return data.playlist;
}

export async function addToPlaylist(playlistId: number, videoId: string) {
  await api(`/playlists/${playlistId}/songs`, {
    method: "POST",
    body: JSON.stringify({ videoId }),
  });
}

export async function fetchSongPreferredTier(videoId: string): Promise<EqTier> {
  const data = await api<{ tier: EqTier }>(
    `/songs/${encodeURIComponent(videoId)}/eq/preferred-tier`,
    undefined,
    8_000
  );
  return data.tier;
}

export async function saveSongPreferredTier(videoId: string, tier: EqTier) {
  await api<{ tier: EqTier }>(`/songs/${encodeURIComponent(videoId)}/eq/preferred-tier`, {
    method: "PATCH",
    body: JSON.stringify({ tier }),
  });
}

export async function fetchSongVolume(videoId: string): Promise<number> {
  const data = await api<{ volume: number }>(
    `/songs/${encodeURIComponent(videoId)}/volume`,
    undefined,
    8_000
  );
  return data.volume;
}

export async function saveSongVolume(videoId: string, volume: number) {
  await api<{ volume: number }>(`/songs/${encodeURIComponent(videoId)}/volume`, {
    method: "PATCH",
    body: JSON.stringify({ volume }),
  });
}

export async function listPlaylists() {
  const data = await api<{ playlists: PlaylistSummary[] }>("/playlists");
  return data.playlists;
}

export async function createPlaylist(name: string) {
  const data = await api<{ playlist: PlaylistSummary }>("/playlists", {
    method: "POST",
    body: JSON.stringify({ name }),
  });
  return data.playlist;
}

export async function getPlaylist(id: number) {
  const data = await api<{ playlist: PlaylistDetail }>(`/playlists/${id}`);
  return data.playlist;
}

export async function addToPlaylist(playlistId: number, videoId: string) {
  await api(`/playlists/${playlistId}/songs`, {
    method: "POST",
    body: JSON.stringify({ videoId }),
  });
}

export async function deletePlaylist(id: number) {
  await api(`/playlists/${id}`, { method: "DELETE" });
}

export type SpotifySyncResult = {
  unchanged: boolean;
  catchUp: boolean;
  playlist: PlaylistSummary;
  spotifyTrackCount: number;
  localTrackCount: number;
  added: number;
  removed: number;
  skipped: number;
  unmatched: SpotifyImportUnmatched[];
  metadataRefreshed?: number;
};

export type SpotifyMetadataRefreshResult = {
  song: Track;
  method: "track_id" | "playlist_position" | "playlist_match";
  spotifyTitle: string;
  spotifyArtist: string;
};

export async function syncSpotifyPlaylist(playlistId: number) {
  return api<SpotifySyncResult>(
    `/playlists/${playlistId}/spotify/sync`,
    { method: "POST" },
    600_000
  );
}

export async function linkSpotifyPlaylist(playlistId: number, spotifyPlaylistId: string) {
  const data = await api<{
    playlist: PlaylistSummary;
    matched: number;
    spotifyTrackCount: number;
  }>(`/playlists/${playlistId}/spotify/link`, {
    method: "POST",
    body: JSON.stringify({ spotifyPlaylistId }),
  });
  return data;
}

export async function refreshSpotifySongMetadata(playlistId: number, videoId: string) {
  return api<SpotifyMetadataRefreshResult>(
    `/playlists/${playlistId}/songs/${encodeURIComponent(videoId)}/spotify/refresh`,
    { method: "POST" }
  );
}

export async function replacePlaylistSong(
  playlistId: number,
  videoId: string,
  newVideoId: string
) {
  const data = await api<{ song: Track }>(
    `/playlists/${playlistId}/songs/${encodeURIComponent(videoId)}`,
    {
      method: "PUT",
      body: JSON.stringify({ newVideoId }),
    }
  );
  return data.song;
}

export type AlternativeSearchResult = {
  query: string;
  source: "youtube_music" | "youtube" | null;
  candidates: Track[];
};

export type AlternativeSearchOptions = {
  artist: string;
  title: string;
  spotifyTrackId?: string | null;
  excludeVideoId?: string;
  refresh?: boolean;
};

export async function searchAlternatives({
  artist,
  title,
  spotifyTrackId,
  excludeVideoId,
  refresh,
}: AlternativeSearchOptions) {
  const params = new URLSearchParams({
    artist,
    title,
  });
  if (spotifyTrackId) {
    params.set("spotifyTrackId", spotifyTrackId);
  }
  if (excludeVideoId) {
    params.set("exclude", excludeVideoId);
  }
  if (refresh) {
    params.set("refresh", "1");
  }
  return api<AlternativeSearchResult>(`/search/alternatives?${params.toString()}`, undefined, 120_000);
}

export type SpotifyStatus = {
  connected: boolean;
  displayName: string | null;
  hasClientId: boolean;
  hasClientSecret: boolean;
};

export type SpotifyPlaylistSummary = {
  id: string;
  name: string;
  trackCount: number;
  imageUrl: string | null;
};

export type SpotifyImportUnmatched = {
  spotifyId: string;
  title: string;
  artist: string;
  query: string;
};

export type SpotifyImportMatchStatus = "matched_music" | "matched_youtube" | "unmatched";

export type SpotifyImportPreviewTrack = {
  spotifyId: string;
  title: string;
  artist: string;
  durationMs: number;
  query: string;
  status: SpotifyImportMatchStatus;
  source: "youtube_music" | "youtube" | null;
  match: Track | null;
  candidates: Track[];
};

export type SpotifyImportPreview = {
  playlistName: string;
  tracks: SpotifyImportPreviewTrack[];
};

export type SpotifyImportSelection = {
  spotifyId: string;
  videoId: string;
};

export type SpotifyImportResult = {
  playlist: PlaylistSummary;
  imported: number;
  skipped: number;
  unmatched: SpotifyImportUnmatched[];
};

export async function getSpotifyStatus() {
  return api<SpotifyStatus>("/spotify/status");
}

export function getSpotifyLoginUrl() {
  const returnTo = typeof window !== "undefined" ? window.location.origin : "http://127.0.0.1:3000";
  return `${apiUrl()}/spotify/login?returnTo=${encodeURIComponent(returnTo)}`;
}

export async function disconnectSpotify() {
  await api("/spotify/token", { method: "DELETE" });
}

export async function getSpotifyPlaylists() {
  const data = await api<{ playlists: SpotifyPlaylistSummary[] }>("/spotify/playlists");
  return data.playlists;
}

export async function previewSpotifyPlaylist(spotifyPlaylistId: string) {
  return api<SpotifyImportPreview>(
    `/spotify/playlists/${encodeURIComponent(spotifyPlaylistId)}/preview`,
    { method: "POST" },
    600_000
  );
}

export async function importSpotifyPlaylist(
  spotifyPlaylistId: string,
  selections: SpotifyImportSelection[]
) {
  return api<SpotifyImportResult>(
    `/spotify/playlists/${encodeURIComponent(spotifyPlaylistId)}/import`,
    {
      method: "POST",
      body: JSON.stringify({ selections }),
    },
    600_000
  );
}
