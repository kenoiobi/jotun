import type { Track } from "@/lib/api";

const STORAGE_KEY = "music-player-session";
const MAX_QUEUE_SIZE = 100;

export type PlayerSession = {
  queue: Track[];
  currentIndex: number;
  videoId: string | null;
  currentTime: number;
  wasPlaying: boolean;
};

const EMPTY_SESSION: PlayerSession = {
  queue: [],
  currentIndex: -1,
  videoId: null,
  currentTime: 0,
  wasPlaying: false,
};

function isTrack(value: unknown): value is Track {
  if (typeof value !== "object" || value === null) return false;
  const track = value as Track;
  return (
    typeof track.videoId === "string" &&
    typeof track.title === "string" &&
    typeof track.artist === "string" &&
    typeof track.duration === "number"
  );
}

function normalizeSession(raw: unknown): PlayerSession | null {
  if (typeof raw !== "object" || raw === null) return null;

  const data = raw as Partial<PlayerSession>;
  const queue = Array.isArray(data.queue) ? data.queue.filter(isTrack).slice(0, MAX_QUEUE_SIZE) : [];
  const currentIndex =
    typeof data.currentIndex === "number"
      ? Math.min(Math.max(-1, data.currentIndex), Math.max(queue.length - 1, -1))
      : -1;

  if (queue.length === 0 || currentIndex < 0) {
    return null;
  }

  const current = queue[currentIndex];
  const savedVideoId = typeof data.videoId === "string" ? data.videoId : null;
  const videoId = savedVideoId === current?.videoId ? savedVideoId : current?.videoId ?? null;

  return {
    queue,
    currentIndex,
    videoId,
    currentTime:
      typeof data.currentTime === "number" && Number.isFinite(data.currentTime)
        ? Math.max(0, data.currentTime)
        : 0,
    wasPlaying: data.wasPlaying === true,
  };
}

export function loadPlayerSession(): PlayerSession | null {
  if (typeof window === "undefined") return null;

  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return null;
    return normalizeSession(JSON.parse(raw));
  } catch {
    return null;
  }
}

export function savePlayerSession(session: PlayerSession) {
  if (typeof window === "undefined") return;

  try {
    localStorage.setItem(
      STORAGE_KEY,
      JSON.stringify({
        queue: session.queue.slice(0, MAX_QUEUE_SIZE),
        currentIndex: session.currentIndex,
        videoId: session.videoId,
        currentTime: session.currentTime,
        wasPlaying: session.wasPlaying,
      })
    );
  } catch {
    // ignore quota errors
  }
}

export function patchPlayerSession(patch: Partial<PlayerSession>) {
  const current = loadPlayerSession() ?? EMPTY_SESSION;
  savePlayerSession({ ...current, ...patch });
}

export function clearPlayerSession() {
  if (typeof window === "undefined") return;
  localStorage.removeItem(STORAGE_KEY);
}
