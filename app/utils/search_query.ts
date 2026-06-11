function cleanTitle(title: string) {
  return title
    .replace(/\([^)]*\)/g, ' ')
    .replace(/\[[^\]]*\]/g, ' ')
    .replace(/\s*[-|–—]\s*(official|lyric|audio|video|mv|hd|4k|remaster|visualizer).*$/gi, ' ')
    .replace(
      /\b(official\s*(music\s*)?video|lyrics?|audio only|hd|4k|8k|remaster(ed)?(\s*\d{4})?|visualizer|topic)\b/gi,
      ' '
    )
    .replace(/\s+/g, ' ')
    .trim()
}

function cleanArtist(artist: string) {
  return artist
    .replace(/\s+(feat\.?|ft\.?|featuring)\s+.*/i, '')
    .replace(/\s*,\s*(feat\.?|ft\.?|featuring)\s+.*/i, '')
    .replace(/\s+/g, ' ')
    .trim()
}

export function normalizeSearchQuery(artist: string, title: string) {
  const parts = [cleanArtist(artist), cleanTitle(title)].filter(Boolean)
  return parts.join(' ').replace(/\s+/g, ' ').trim()
}
