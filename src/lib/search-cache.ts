import type { Track } from "@/lib/api";

const STORAGE_KEY = "music-search-cache";
const TTL_MS = 15 * 60 * 1000;
const MAX_ENTRIES = 50;

type CacheEntry = {
  results: Track[];
  at: number;
};

type CacheStore = Record<string, CacheEntry>;

function normalizeKey(query: string) {
  return query.trim().toLowerCase();
}

function readStore(): CacheStore {
  if (typeof window === "undefined") {
    return {};
  }

  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw) as CacheStore;
    return parsed && typeof parsed === "object" ? parsed : {};
  } catch {
    return {};
  }
}

function writeStore(store: CacheStore) {
  if (typeof window === "undefined") {
    return;
  }

  localStorage.setItem(STORAGE_KEY, JSON.stringify(store));
}

function pruneStore(store: CacheStore): CacheStore {
  const now = Date.now();
  const fresh: CacheStore = {};

  for (const [key, entry] of Object.entries(store)) {
    if (now - entry.at <= TTL_MS && Array.isArray(entry.results)) {
      fresh[key] = entry;
    }
  }

  const keys = Object.keys(fresh);
  if (keys.length <= MAX_ENTRIES) {
    return fresh;
  }

  const trimmed: CacheStore = {};
  keys
    .sort((a, b) => fresh[b].at - fresh[a].at)
    .slice(0, MAX_ENTRIES)
    .forEach((key) => {
      trimmed[key] = fresh[key];
    });

  return trimmed;
}

export function getSearchCache(query: string): Track[] | null {
  const key = normalizeKey(query);
  const store = pruneStore(readStore());
  const entry = store[key];

  if (!entry) {
    writeStore(store);
    return null;
  }

  entry.at = Date.now();
  store[key] = entry;
  writeStore(store);
  return entry.results;
}

export function setSearchCache(query: string, results: Track[]) {
  const key = normalizeKey(query);
  const store = pruneStore(readStore());

  store[key] = {
    results,
    at: Date.now(),
  };

  writeStore(pruneStore(store));
}
