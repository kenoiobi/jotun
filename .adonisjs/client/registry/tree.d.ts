/* eslint-disable prettier/prettier */
import type { routes } from './index.ts'

export interface ApiDefinition {
  health: {
    show: typeof routes['health.show']
  }
  search: {
    index: typeof routes['search.index']
  }
  songs: {
    show: typeof routes['songs.show']
    prepare: typeof routes['songs.prepare']
    stream: typeof routes['songs.stream']
  }
  eq: {
    show: typeof routes['eq.show']
    update: typeof routes['eq.update']
  }
  playlists: {
    index: typeof routes['playlists.index']
    store: typeof routes['playlists.store']
    show: typeof routes['playlists.show']
    update: typeof routes['playlists.update']
    destroy: typeof routes['playlists.destroy']
    addSong: typeof routes['playlists.add_song']
    removeSong: typeof routes['playlists.remove_song']
  }
}
