import type Playlist from '#models/playlist'
import type PlaylistSong from '#models/playlist_song'
import type Song from '#models/song'

export function serializePlaylistSummary(playlist: Playlist) {
  return {
    id: playlist.id,
    name: playlist.name,
    createdAt: playlist.createdAt.toISO()!,
    spotifyPlaylistId: playlist.spotifyPlaylistId,
  }
}

export function serializePlaylistSong(song: Song) {
  const extras = song.$extras as Record<string, unknown>

  return {
    ...song.serializeForClient(),
    spotifyTrackId: (extras.pivot_spotify_track_id as string | null | undefined) ?? null,
    spotifyTitle: (extras.pivot_spotify_title as string | null | undefined) ?? null,
    spotifyArtist: (extras.pivot_spotify_artist as string | null | undefined) ?? null,
  }
}

export function serializePlaylistSongFromPivot(song: Song, pivot: PlaylistSong) {
  return {
    ...song.serializeForClient(),
    spotifyTrackId: pivot.spotifyTrackId,
    spotifyTitle: pivot.spotifyTitle,
    spotifyArtist: pivot.spotifyArtist,
  }
}
