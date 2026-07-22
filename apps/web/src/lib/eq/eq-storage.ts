import {
  fetchEqProfile,
  fetchSongPreferredTier,
  saveEqProfile as saveEqProfileApi,
  saveSongPreferredTier,
  type EqTier,
} from "@/lib/api";

const BYPASS_KEY = "music-eq-bypass";

function profileKey(videoId: string, tier: EqTier) {
  return `music-eq-${videoId}-${tier}`;
}

function songTierKey(videoId: string) {
  return `music-eq-tier-${videoId}`;
}

function parseTier(value: unknown): EqTier {
  return value === "advanced" ? "advanced" : "beginner";
}

export function loadBypass(): boolean {
  if (typeof window === "undefined") return false;
  return localStorage.getItem(BYPASS_KEY) === "true";
}

export function saveBypass(enabled: boolean) {
  localStorage.setItem(BYPASS_KEY, String(enabled));
}

function loadSongTierLocal(videoId: string): EqTier {
  if (typeof window === "undefined") return "beginner";
  return parseTier(localStorage.getItem(songTierKey(videoId)));
}

function saveSongTierLocal(videoId: string, tier: EqTier) {
  localStorage.setItem(songTierKey(videoId), tier);
}

export async function loadSongTier(
  videoId: string,
  hinted?: EqTier | null
): Promise<EqTier> {
  if (hinted === "beginner" || hinted === "advanced") {
    saveSongTierLocal(videoId, hinted);
    return hinted;
  }

  try {
    const tier = await fetchSongPreferredTier(videoId);
    saveSongTierLocal(videoId, tier);
    return tier;
  } catch {
    return loadSongTierLocal(videoId);
  }
}

export function saveSongTier(videoId: string, tier: EqTier) {
  saveSongTierLocal(videoId, tier);

  void saveSongPreferredTier(videoId, tier).catch(() => {
    // local cache updated; retry on next tier change
  });
}

function loadEqProfileLocal(videoId: string, tier: EqTier): number[] | null {
  if (typeof window === "undefined") return null;

  try {
    const raw = localStorage.getItem(profileKey(videoId, tier));
    if (!raw) return null;
    const parsed = JSON.parse(raw) as unknown;
    if (!Array.isArray(parsed)) return null;
    return parsed.filter((value) => typeof value === "number");
  } catch {
    return null;
  }
}

function saveEqProfileLocal(videoId: string, tier: EqTier, gains: number[]) {
  localStorage.setItem(profileKey(videoId, tier), JSON.stringify(gains));
}

export async function loadEqProfile(videoId: string, tier: EqTier): Promise<number[] | null> {
  try {
    const gains = await fetchEqProfile(videoId, tier);
    if (gains) {
      saveEqProfileLocal(videoId, tier, gains);
      return gains;
    }
  } catch {
    // fall through to local cache
  }

  return loadEqProfileLocal(videoId, tier);
}

export async function saveEqProfile(videoId: string, tier: EqTier, gains: number[]) {
  saveEqProfileLocal(videoId, tier, gains);
  saveSongTierLocal(videoId, tier);

  try {
    await saveEqProfileApi(videoId, tier, gains);
  } catch {
    // local cache already updated; retry on next tweak
  }
}
