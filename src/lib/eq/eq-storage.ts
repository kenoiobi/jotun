import { fetchEqProfile, saveEqProfile as saveEqProfileApi, type EqTier } from "@/lib/api";

const BYPASS_KEY = "music-eq-bypass";
const TIER_KEY = "music-eq-tier";

function profileKey(videoId: string, tier: EqTier) {
  return `music-eq-${videoId}-${tier}`;
}

export function loadBypass(): boolean {
  if (typeof window === "undefined") return false;
  return localStorage.getItem(BYPASS_KEY) === "true";
}

export function saveBypass(enabled: boolean) {
  localStorage.setItem(BYPASS_KEY, String(enabled));
}

export function loadTier(): EqTier {
  if (typeof window === "undefined") return "beginner";
  const value = localStorage.getItem(TIER_KEY);
  return value === "advanced" ? "advanced" : "beginner";
}

export function saveTier(tier: EqTier) {
  localStorage.setItem(TIER_KEY, tier);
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

  try {
    await saveEqProfileApi(videoId, tier, gains);
  } catch {
    // local cache already updated; retry on next tweak
  }
}
