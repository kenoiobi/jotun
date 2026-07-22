export const DEFAULT_VOLUME = 0.5;

export function resolveVolume(volume: number | null | undefined) {
  return volume ?? DEFAULT_VOLUME;
}

export function clampVolume(value: number) {
  return Math.min(1, Math.max(0, value));
}

export function formatVolumePercent(volume: number) {
  return `${(volume * 100).toFixed(1)}%`;
}
