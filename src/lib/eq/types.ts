export type EqTier = "beginner" | "advanced";

export const EQ_TIER_MODE: Record<EqTier, number> = {
  beginner: 8,
  advanced: 7,
};

export const EQ_GAIN_MIN = -24;
export const EQ_GAIN_MAX = 24;
export const DEFAULT_BAND_Q = 1.41;

export type EqBandState = {
  freq: number;
  freqLo: number;
  freqHi: number;
  gain: number;
};
