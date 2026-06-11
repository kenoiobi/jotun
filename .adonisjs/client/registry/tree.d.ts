/* eslint-disable prettier/prettier */
import type { routes } from './index.ts'

export interface ApiDefinition {
  health: {
    show: typeof routes['health.show']
  }
  search: {
    index: typeof routes['search.index']
    alternatives: typeof routes['search.alternatives']
  }
  songs: {
    show: typeof routes['songs.show']
    prepare: typeof routes['songs.prepare']
    showVolume: typeof routes['songs.show_volume']
    updateVolume: typeof routes['songs.update_volume']
    stream: typeof routes['songs.stream']
  }
  eq: {
    show: typeof routes['eq.show']
    update: typeof routes['eq.update']
    showPreferredTier: typeof routes['eq.show_preferred_tier']
    updatePreferredTier: typeof routes['eq.update_preferred_tier']
  }
  playlists: {
    index: typeof routes['playlists.index']
    store: typeof routes['playlists.store']
    show: typeof routes['playlists.show']
    update: typeof routes['playlists.update']
    destroy: typeof routes['playlists.destroy']
    addSong: typeof routes['playlists.add_song']
    removeSong: typeof routes['playlists.remove_song']
    replaceSong: typeof routes['playlists.replace_song']
    refreshSpotifyMetadata: typeof routes['playlists.refresh_spotify_metadata']
    syncSpotify: typeof routes['playlists.sync_spotify']
    linkSpotify: typeof routes['playlists.link_spotify']
  }
  spotify: {
    status: typeof routes['spotify.status']
    login: typeof routes['spotify.login']
    callback: typeof routes['spotify.callback']
    disconnect: typeof routes['spotify.disconnect']
    playlists: typeof routes['spotify.playlists']
    previewPlaylist: typeof routes['spotify.preview_playlist']
    importPlaylist: typeof routes['spotify.import_playlist']
  }
}
