const VIDEO_ID_PATTERN = /^[\w-]{11}$/

export function parseYoutubeVideoId(input: string): string | null {
  const trimmed = input.trim()
  if (!trimmed) {
    return null
  }

  if (VIDEO_ID_PATTERN.test(trimmed)) {
    return trimmed
  }

  const candidate = trimmed.startsWith('http') ? trimmed : `https://${trimmed}`

  try {
    const url = new URL(candidate)
    const host = url.hostname.replace(/^www\./, '').replace(/^m\./, '')

    if (host === 'youtu.be') {
      const id = url.pathname.split('/').filter(Boolean)[0]
      return id && VIDEO_ID_PATTERN.test(id) ? id : null
    }

    if (host === 'youtube.com' || host === 'music.youtube.com') {
      const fromQuery = url.searchParams.get('v')
      if (fromQuery && VIDEO_ID_PATTERN.test(fromQuery)) {
        return fromQuery
      }

      const fromPath = url.pathname.match(/^\/(?:shorts|live|embed)\/([\w-]{11})/)
      if (fromPath) {
        return fromPath[1]
      }
    }
  } catch {
    return null
  }

  return null
}
