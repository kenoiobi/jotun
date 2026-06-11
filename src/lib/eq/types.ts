export type EqTier = "beginner" | "advanced";

export const EQ_TIER_MODE: Record<EqTier, number> = {
  beginner: 8,
  advanced: 7,
};

export const EQ_GAIN_MIN = -24;
export const EQ_GAIN_MAX = 24;
export const EQ_ZERO_SNAP_DB = 1.5;
export const DEFAULT_BAND_Q = 1.41;

export function snapEqGain(gain: number, threshold = EQ_ZERO_SNAP_DB) {
  return Math.abs(gain) <= threshold ? 0 : gain;
}

export type EqBandState = {
  freq: number;
  freqLo: number;
  freqHi: number;
  gain: number;
};
