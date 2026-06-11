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

