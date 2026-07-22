import Playlist from '#models/playlist'
import PlaylistSong from '#models/playlist_song'
import Song from '#models/song'
import SongService from '#services/song_service'
import SpotifyService, { type SpotifyPlaylistTrack } from '#services/spotify_service'
import TrackMatcherService, { type SpotifyTrackMatchStatus } from '#services/track_matcher_service'
import {
  serializePlaylistSongFromPivot,
  serializePlaylistSummary,
} from '#utils/playlist_serializer'
import { normalizeSearchQuery } from '#utils/search_query'
import type { SearchResult } from '#services/yt_dlp_service'

export type SpotifyImportUnmatched = {
  spotifyId: string
  title: string
  artist: string
  query: string
}

export type SpotifyImportPreviewTrack = {
  spotifyId: string
  title: string
  artist: string
  durationMs: number
  query: string
  status: SpotifyTrackMatchStatus
  source: 'youtube_music' | 'youtube' | null
  match: SearchResult | null
  candidates: SearchResult[]
}

export type SpotifyImportPreview = {
  playlistName: string
  tracks: SpotifyImportPreviewTrack[]
}

export type SpotifyImportSelection = {
  spotifyId: string
  videoId: string
}

export type SpotifyPlaylistRef = {
  id: number
  name: string
  createdAt: string
  spotifyPlaylistId: string | null
}

export type SpotifyImportResult = {
  playlist: SpotifyPlaylistRef
  imported: number
  skipped: number
  unmatched: SpotifyImportUnmatched[]
}

export type SpotifySyncResult = {
  unchanged: boolean
  catchUp: boolean
  playlist: SpotifyPlaylistRef
  spotifyTrackCount: number
  localTrackCount: number
  added: number
  removed: number
  skipped: number
  unmatched: SpotifyImportUnmatched[]
  metadataRefreshed?: number
}

export type SpotifyMetadataRefreshMethod = 'track_id' | 'playlist_position' | 'playlist_match'

export type SpotifyMetadataRefreshResult = {
  song: ReturnType<typeof serializePlaylistSongFromPivot>
  method: SpotifyMetadataRefreshMethod
  spotifyTitle: string
  spotifyArtist: string
}

export default class SpotifyImportService {
  #spotify = new SpotifyService()
  #matcher = new TrackMatcherService()
  #songs = new SongService()

  async previewPlaylist(spotifyPlaylistId: string): Promise<SpotifyImportPreview> {
    const [playlistName, tracks] = await Promise.all([
      this.#spotify.getPlaylistName(spotifyPlaylistId),
      this.#spotify.listPlaylistTracks(spotifyPlaylistId),
    ])

    const previewTracks: SpotifyImportPreviewTrack[] = []

    for (const track of tracks) {
      const result = await this.#matcher.matchSpotifyTrack(
        track.artist,
        track.title,
        track.durationMs
      )

      previewTracks.push({
        spotifyId: track.spotifyId,
        title: track.title,
        artist: track.artist,
        durationMs: track.durationMs,
        query: result.query,
        status: result.status,
        source: result.source,
        match: result.match,
        candidates: result.candidates,
      })

      await this.#pauseBetweenMatches()
    }

    return {
      playlistName,
      tracks: previewTracks,
    }
  }

  async importPlaylist(
    spotifyPlaylistId: string,
    selections: SpotifyImportSelection[]
  ): Promise<SpotifyImportResult> {
    const [playlistInfo, spotifyTracks] = await Promise.all([
      this.#spotify.getPlaylistInfo(spotifyPlaylistId),
      this.#spotify.listPlaylistTracks(spotifyPlaylistId),
    ])

    const spotifyById = new Map(spotifyTracks.map((track) => [track.spotifyId, track]))
    const playlist = await Playlist.create({
      name: playlistInfo.name,
      spotifyPlaylistId,
      spotifySnapshotId: playlistInfo.snapshotId,
    })

    const unmatched: SpotifyImportUnmatched[] = []
    let imported = 0
    let position = 0

    for (const selection of selections) {
      const spotifyTrack = spotifyById.get(selection.spotifyId)
      if (!spotifyTrack) continue

      const video = await this.#songs.findOrCreate(selection.videoId)
      const existing = await playlist.related('songs').query().where('songs.id', video.id).first()
      if (!existing) {
        await playlist.related('songs').attach({
          [video.id]: {
            position,
            spotify_track_id: selection.spotifyId,
            spotify_title: spotifyTrack.title,
            spotify_artist: spotifyTrack.artist,
          },
        })
        position += 1
      } else {
        const pivot = await PlaylistSong.query()
          .where('playlist_id', playlist.id)
          .where('song_id', video.id)
          .first()
        if (pivot) {
          pivot.spotifyTrackId = selection.spotifyId
          pivot.spotifyTitle = spotifyTrack.title
          pivot.spotifyArtist = spotifyTrack.artist
          pivot.position = position
          await pivot.save()
          position += 1
        }
      }
      imported += 1
    }

    const selectedIds = new Set(selections.map((selection) => selection.spotifyId))
    for (const track of spotifyTracks) {
      if (selectedIds.has(track.spotifyId)) continue

      unmatched.push({
        spotifyId: track.spotifyId,
        title: track.title,
        artist: track.artist,
        query: `${track.artist} ${track.title}`.replace(/\s+/g, ' ').trim(),
      })
    }

    await playlist.load('songs')

    return {
      playlist: {
        ...serializePlaylistSummary(playlist),
        spotifyPlaylistId,
      },
      imported,
      skipped: unmatched.length,
      unmatched,
    }
  }

  async linkLocalPlaylist(localPlaylistId: number, spotifyPlaylistId: string) {
    const playlist = await Playlist.find(localPlaylistId)
    if (!playlist) {
      throw new Error('Playlist not found')
    }

    if (playlist.spotifyPlaylistId) {
      throw new Error('This playlist is already linked to Spotify')
    }

    const [playlistInfo, spotifyTracks] = await Promise.all([
      this.#spotify.getPlaylistInfo(spotifyPlaylistId),
      this.#spotify.listPlaylistTracks(spotifyPlaylistId),
    ])

    playlist.spotifyPlaylistId = spotifyPlaylistId
    playlist.spotifySnapshotId = playlistInfo.snapshotId
    await playlist.save()

    const spotifyByKey = new Map<string, (typeof spotifyTracks)[number]>()
    for (const track of spotifyTracks) {
      const key = this.#trackMatchKey(track.artist, track.title)
      if (!spotifyByKey.has(key)) {
        spotifyByKey.set(key, track)
      }
    }

    const pivots = await PlaylistSong.query().where('playlist_id', playlist.id).preload('song')
    let matched = 0

    for (const pivot of pivots) {
      const song = pivot.song
      if (!song) continue

      const spotifyTrack = spotifyByKey.get(this.#trackMatchKey(song.artist, song.title))
      if (!spotifyTrack) continue

      pivot.spotifyTrackId = spotifyTrack.spotifyId
      pivot.spotifyTitle = spotifyTrack.title
      pivot.spotifyArtist = spotifyTrack.artist
      await pivot.save()
      matched += 1
    }

    await playlist.load('songs')

    return {
      playlist: serializePlaylistSummary(playlist),
      matched,
      spotifyTrackCount: spotifyTracks.length,
    }
  }

  async syncLocalPlaylist(localPlaylistId: number): Promise<SpotifySyncResult> {
    const playlist = await Playlist.find(localPlaylistId)
    if (!playlist) {
      throw new Error('Playlist not found')
    }

    if (!playlist.spotifyPlaylistId) {
      throw new Error('This playlist is not linked to Spotify')
    }

    const playlistInfo = await this.#spotify.getPlaylistInfo(playlist.spotifyPlaylistId)
    const snapshotUnchanged = Boolean(
      playlistInfo.snapshotId &&
        playlist.spotifySnapshotId &&
        playlistInfo.snapshotId === playlist.spotifySnapshotId
    )

    let metadataRefreshed = 0
    if (snapshotUnchanged) {
      metadataRefreshed = await this.#backfillPlaylistSpotifyMetadata(playlist)
    }

    const spotifyTracks = await this.#spotify.listPlaylistTracks(playlist.spotifyPlaylistId)

    if (snapshotUnchanged && !(await this.#playlistDrifted(playlist, spotifyTracks))) {
      const localCount = await PlaylistSong.query()
        .where('playlist_id', playlist.id)
        .count('* as total')

      return {
        unchanged: true,
        catchUp: false,
        playlist: serializePlaylistSummary(playlist),
        spotifyTrackCount: spotifyTracks.length,
        localTrackCount: Number(localCount[0].$extras.total),
        added: 0,
        removed: 0,
        skipped: 0,
        unmatched: [],
        metadataRefreshed,
      }
    }

    const catchUp = snapshotUnchanged
    const pivots = await PlaylistSong.query().where('playlist_id', playlist.id)
    const pivotBySpotifyId = new Map<string, PlaylistSong>()

    for (const pivot of pivots) {
      if (pivot.spotifyTrackId) {
        pivotBySpotifyId.set(pivot.spotifyTrackId, pivot)
      }
    }

    const newSpotifyIds = new Set(spotifyTracks.map((track) => track.spotifyId))
    let removed = 0

    for (const pivot of pivots) {
      if (!pivot.spotifyTrackId || newSpotifyIds.has(pivot.spotifyTrackId)) {
        continue
      }

      await playlist.related('songs').detach([pivot.songId])
      pivotBySpotifyId.delete(pivot.spotifyTrackId)
      removed += 1
    }

    let added = 0
    let skipped = 0
    const unmatched: SpotifyImportUnmatched[] = []
    let position = 0

    for (const spotifyTrack of spotifyTracks) {
      const existingPivot = pivotBySpotifyId.get(spotifyTrack.spotifyId)

      if (existingPivot) {
        existingPivot.position = position
        existingPivot.spotifyTitle = spotifyTrack.title
        existingPivot.spotifyArtist = spotifyTrack.artist
        await existingPivot.save()
        position += 1
        continue
      }

      const { match, query } = await this.#matcher.matchSpotifyTrack(
        spotifyTrack.artist,
        spotifyTrack.title,
        spotifyTrack.durationMs
      )

      if (!match) {
        skipped += 1
        unmatched.push({
          spotifyId: spotifyTrack.spotifyId,
          title: spotifyTrack.title,
          artist: spotifyTrack.artist,
          query,
        })
        await this.#pauseBetweenMatches()
        continue
      }

      const video = await this.#songs.findOrCreate(match.videoId)
      const duplicate = await playlist.related('songs').query().where('songs.id', video.id).first()

      if (!duplicate) {
        await playlist.related('songs').attach({
          [video.id]: {
            position,
            spotify_track_id: spotifyTrack.spotifyId,
            spotify_title: spotifyTrack.title,
            spotify_artist: spotifyTrack.artist,
          },
        })
        added += 1
        position += 1
      } else {
        const pivot = await PlaylistSong.query()
          .where('playlist_id', playlist.id)
          .where('song_id', video.id)
          .first()

        if (pivot) {
          pivot.spotifyTrackId = spotifyTrack.spotifyId
          pivot.spotifyTitle = spotifyTrack.title
          pivot.spotifyArtist = spotifyTrack.artist
          pivot.position = position
          await pivot.save()
          position += 1
        }
      }

      await this.#pauseBetweenMatches()
    }

    const manualPivots = await PlaylistSong.query()
      .where('playlist_id', playlist.id)
      .whereNull('spotify_track_id')
      .orderBy('position', 'asc')

    for (const pivot of manualPivots) {
      pivot.position = position
      await pivot.save()
      position += 1
    }

    playlist.name = playlistInfo.name
    playlist.spotifySnapshotId = playlistInfo.snapshotId
    await playlist.save()
    await playlist.load('songs')

    return {
      unchanged: false,
      catchUp,
      playlist: serializePlaylistSummary(playlist),
      spotifyTrackCount: spotifyTracks.length,
      localTrackCount: playlist.songs.length,
      added,
      removed,
      skipped,
      unmatched,
      metadataRefreshed,
    }
  }

  async #playlistDrifted(playlist: Playlist, spotifyTracks: SpotifyPlaylistTrack[]) {
    const pivots = await PlaylistSong.query().where('playlist_id', playlist.id)
    const pivotBySpotifyId = new Map<string, PlaylistSong>()

    for (const pivot of pivots) {
      if (pivot.spotifyTrackId) {
        pivotBySpotifyId.set(pivot.spotifyTrackId, pivot)
      }
    }

    const spotifyIds = new Set(spotifyTracks.map((track) => track.spotifyId))

    if (spotifyTracks.some((track) => !pivotBySpotifyId.has(track.spotifyId))) {
      return true
    }

    if (pivots.some((pivot) => pivot.spotifyTrackId && !spotifyIds.has(pivot.spotifyTrackId))) {
      return true
    }

    return false
  }

  async refreshPlaylistSongSpotifyMetadata(
    playlistId: number,
    videoId: string
  ): Promise<SpotifyMetadataRefreshResult> {
    const playlist = await Playlist.find(playlistId)
    if (!playlist) {
      throw new Error('Playlist not found')
    }

    const song = await Song.findBy('invidiousVideoId', videoId)
    if (!song) {
      throw new Error('Song not found')
    }

    const pivot = await PlaylistSong.query()
      .where('playlist_id', playlist.id)
      .where('song_id', song.id)
      .first()

    if (!pivot) {
      throw new Error('Song not found in playlist')
    }

    let method: SpotifyMetadataRefreshMethod | null = null
    let spotifyTrack: SpotifyPlaylistTrack | null = null

    if (pivot.spotifyTrackId) {
      try {
        spotifyTrack = await this.#spotify.getTrack(pivot.spotifyTrackId)
        method = 'track_id'
      } catch {
        spotifyTrack = null
      }
    }

    if (!spotifyTrack && playlist.spotifyPlaylistId) {
      const spotifyTracks = await this.#spotify.listPlaylistTracks(playlist.spotifyPlaylistId)
      const pivots = await PlaylistSong.query()
        .where('playlist_id', playlist.id)
        .orderBy('position', 'asc')

      const pivotIndex = pivots.findIndex((entry) => entry.songId === song.id)
      if (pivotIndex >= 0 && pivotIndex < spotifyTracks.length) {
        spotifyTrack = spotifyTracks[pivotIndex]
        method = 'playlist_position'
      } else {
        const usedIds = new Set(
          pivots.map((entry) => entry.spotifyTrackId).filter((id): id is string => Boolean(id))
        )
        spotifyTrack = this.#findSpotifyTrackForSong(song, spotifyTracks, usedIds)
        if (spotifyTrack) {
          method = 'playlist_match'
        }
      }
    }

    if (!spotifyTrack || !method) {
      throw new Error(
        'Could not resolve Spotify metadata for this track. Link the playlist to Spotify or run Sync first.'
      )
    }

    pivot.spotifyTrackId = spotifyTrack.spotifyId
    pivot.spotifyTitle = spotifyTrack.title
    pivot.spotifyArtist = spotifyTrack.artist
    await pivot.save()

    return {
      song: serializePlaylistSongFromPivot(song, pivot),
      method,
      spotifyTitle: spotifyTrack.title,
      spotifyArtist: spotifyTrack.artist,
    }
  }

  async #backfillPlaylistSpotifyMetadata(playlist: Playlist) {
    if (!playlist.spotifyPlaylistId) {
      return 0
    }

    const spotifyTracks = await this.#spotify.listPlaylistTracks(playlist.spotifyPlaylistId)
    const pivots = await PlaylistSong.query()
      .where('playlist_id', playlist.id)
      .orderBy('position', 'asc')
      .preload('song')

    let updated = 0

    for (const [index, pivot] of pivots.entries()) {
      if (pivot.spotifyTitle && pivot.spotifyArtist) {
        continue
      }

      let spotifyTrack: SpotifyPlaylistTrack | null = null

      if (pivot.spotifyTrackId) {
        try {
          spotifyTrack = await this.#spotify.getTrack(pivot.spotifyTrackId)
        } catch {
          spotifyTrack = null
        }
      }

      if (!spotifyTrack && index < spotifyTracks.length) {
        spotifyTrack = spotifyTracks[index]
      }

      if (!spotifyTrack && pivot.song) {
        const usedIds = new Set(
          pivots.map((entry) => entry.spotifyTrackId).filter((id): id is string => Boolean(id))
        )
        spotifyTrack = this.#findSpotifyTrackForSong(pivot.song, spotifyTracks, usedIds)
      }

      if (!spotifyTrack) {
        continue
      }

      pivot.spotifyTrackId = spotifyTrack.spotifyId
      pivot.spotifyTitle = spotifyTrack.title
      pivot.spotifyArtist = spotifyTrack.artist
      await pivot.save()
      updated += 1
    }

    return updated
  }

  #findSpotifyTrackForSong(
    song: Song,
    spotifyTracks: SpotifyPlaylistTrack[],
    usedIds: Set<string>
  ) {
    const youtubeKey = this.#trackMatchKey(song.artist, song.title)

    for (const track of spotifyTracks) {
      if (usedIds.has(track.spotifyId)) continue
      if (this.#trackMatchKey(track.artist, track.title) === youtubeKey) {
        return track
      }
    }

    const youtubeTitle = song.title.toLowerCase()
    const youtubeArtist = song.artist.toLowerCase()

    for (const track of spotifyTracks) {
      if (usedIds.has(track.spotifyId)) continue

      const spotifyTitle = track.title.toLowerCase()
      const spotifyArtist = track.artist.toLowerCase()

      if (youtubeTitle.includes(spotifyTitle) || spotifyTitle.includes(youtubeTitle)) {
        return track
      }

      if (youtubeArtist.includes(spotifyArtist) || spotifyArtist.includes(youtubeArtist)) {
        return track
      }
    }

    return null
  }

  #trackMatchKey(artist: string, title: string) {
    return normalizeSearchQuery(artist, title).toLowerCase()
  }

  async #pauseBetweenMatches() {
    await new Promise((resolve) => setTimeout(resolve, 150))
  }
}
