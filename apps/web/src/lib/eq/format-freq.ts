export function formatBandFreq(freq: number) {
  if (freq >= 1000) {
    const khz = freq / 1000;
    return khz >= 10 ? `${Math.round(khz)}k` : `${khz.toFixed(khz < 2 ? 2 : 1)}k`;
  }

  return `${Math.round(freq)}`;
}
