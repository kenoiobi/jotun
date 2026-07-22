/* eslint-disable prettier/prettier */
import type { AdonisEndpoint } from '@tuyau/core/types'
import type { Registry } from './schema.d.ts'
import type { ApiDefinition } from './tree.d.ts'

const placeholder: any = {}

const routes = {
  'health.show': {
    methods: ["GET","HEAD"],
    pattern: '/health',
    tokens: [{"old":"/health","type":0,"val":"health","end":""}],
    types: placeholder as Registry['health.show']['types'],
  },
  'search.index': {
    methods: ["GET","HEAD"],
    pattern: '/search',
    tokens: [{"old":"/search","type":0,"val":"search","end":""}],
    types: placeholder as Registry['search.index']['types'],
  },
  'search.alternatives': {
    methods: ["GET","HEAD"],
    pattern: '/search/alternatives',
    tokens: [{"old":"/search/alternatives","type":0,"val":"search","end":""},{"old":"/search/alternatives","type":0,"val":"alternatives","end":""}],
    types: placeholder as Registry['search.alternatives']['types'],
  },
  'songs.show': {
    methods: ["GET","HEAD"],
    pattern: '/songs/:videoId',
    tokens: [{"old":"/songs/:videoId","type":0,"val":"songs","end":""},{"old":"/songs/:videoId","type":1,"val":"videoId","end":""}],
    types: placeholder as Registry['songs.show']['types'],
  },
  'songs.prepare': {
    methods: ["POST"],
    pattern: '/songs/:videoId/prepare',
    tokens: [{"old":"/songs/:videoId/prepare","type":0,"val":"songs","end":""},{"old":"/songs/:videoId/prepare","type":1,"val":"videoId","end":""},{"old":"/songs/:videoId/prepare","type":0,"val":"prepare","end":""}],
    types: placeholder as Registry['songs.prepare']['types'],
  },
  'songs.show_volume': {
    methods: ["GET","HEAD"],
    pattern: '/songs/:videoId/volume',
    tokens: [{"old":"/songs/:videoId/volume","type":0,"val":"songs","end":""},{"old":"/songs/:videoId/volume","type":1,"val":"videoId","end":""},{"old":"/songs/:videoId/volume","type":0,"val":"volume","end":""}],
    types: placeholder as Registry['songs.show_volume']['types'],
  },
  'songs.update_volume': {
    methods: ["PATCH"],
    pattern: '/songs/:videoId/volume',
    tokens: [{"old":"/songs/:videoId/volume","type":0,"val":"songs","end":""},{"old":"/songs/:videoId/volume","type":1,"val":"videoId","end":""},{"old":"/songs/:videoId/volume","type":0,"val":"volume","end":""}],
    types: placeholder as Registry['songs.update_volume']['types'],
  },
  'eq.show': {
    methods: ["GET","HEAD"],
    pattern: '/songs/:videoId/eq',
    tokens: [{"old":"/songs/:videoId/eq","type":0,"val":"songs","end":""},{"old":"/songs/:videoId/eq","type":1,"val":"videoId","end":""},{"old":"/songs/:videoId/eq","type":0,"val":"eq","end":""}],
    types: placeholder as Registry['eq.show']['types'],
  },
  'eq.update': {
    methods: ["PUT"],
    pattern: '/songs/:videoId/eq',
    tokens: [{"old":"/songs/:videoId/eq","type":0,"val":"songs","end":""},{"old":"/songs/:videoId/eq","type":1,"val":"videoId","end":""},{"old":"/songs/:videoId/eq","type":0,"val":"eq","end":""}],
    types: placeholder as Registry['eq.update']['types'],
  },
  'eq.show_preferred_tier': {
    methods: ["GET","HEAD"],
    pattern: '/songs/:videoId/eq/preferred-tier',
    tokens: [{"old":"/songs/:videoId/eq/preferred-tier","type":0,"val":"songs","end":""},{"old":"/songs/:videoId/eq/preferred-tier","type":1,"val":"videoId","end":""},{"old":"/songs/:videoId/eq/preferred-tier","type":0,"val":"eq","end":""},{"old":"/songs/:videoId/eq/preferred-tier","type":0,"val":"preferred-tier","end":""}],
    types: placeholder as Registry['eq.show_preferred_tier']['types'],
  },
  'eq.update_preferred_tier': {
    methods: ["PATCH"],
    pattern: '/songs/:videoId/eq/preferred-tier',
    tokens: [{"old":"/songs/:videoId/eq/preferred-tier","type":0,"val":"songs","end":""},{"old":"/songs/:videoId/eq/preferred-tier","type":1,"val":"videoId","end":""},{"old":"/songs/:videoId/eq/preferred-tier","type":0,"val":"eq","end":""},{"old":"/songs/:videoId/eq/preferred-tier","type":0,"val":"preferred-tier","end":""}],
    types: placeholder as Registry['eq.update_preferred_tier']['types'],
  },
  'songs.stream': {
    methods: ["GET","HEAD"],
    pattern: '/stream/:videoId',
    tokens: [{"old":"/stream/:videoId","type":0,"val":"stream","end":""},{"old":"/stream/:videoId","type":1,"val":"videoId","end":""}],
    types: placeholder as Registry['songs.stream']['types'],
  },
  'playlists.index': {
    methods: ["GET","HEAD"],
    pattern: '/playlists',
    tokens: [{"old":"/playlists","type":0,"val":"playlists","end":""}],
    types: placeholder as Registry['playlists.index']['types'],
  },
  'playlists.store': {
    methods: ["POST"],
    pattern: '/playlists',
    tokens: [{"old":"/playlists","type":0,"val":"playlists","end":""}],
    types: placeholder as Registry['playlists.store']['types'],
  },
  'playlists.show': {
    methods: ["GET","HEAD"],
    pattern: '/playlists/:id',
    tokens: [{"old":"/playlists/:id","type":0,"val":"playlists","end":""},{"old":"/playlists/:id","type":1,"val":"id","end":""}],
    types: placeholder as Registry['playlists.show']['types'],
  },
  'playlists.update': {
    methods: ["PUT"],
    pattern: '/playlists/:id',
    tokens: [{"old":"/playlists/:id","type":0,"val":"playlists","end":""},{"old":"/playlists/:id","type":1,"val":"id","end":""}],
    types: placeholder as Registry['playlists.update']['types'],
  },
  'playlists.destroy': {
    methods: ["DELETE"],
    pattern: '/playlists/:id',
    tokens: [{"old":"/playlists/:id","type":0,"val":"playlists","end":""},{"old":"/playlists/:id","type":1,"val":"id","end":""}],
    types: placeholder as Registry['playlists.destroy']['types'],
  },
  'playlists.add_song': {
    methods: ["POST"],
    pattern: '/playlists/:id/songs',
    tokens: [{"old":"/playlists/:id/songs","type":0,"val":"playlists","end":""},{"old":"/playlists/:id/songs","type":1,"val":"id","end":""},{"old":"/playlists/:id/songs","type":0,"val":"songs","end":""}],
    types: placeholder as Registry['playlists.add_song']['types'],
  },
  'playlists.remove_song': {
    methods: ["DELETE"],
    pattern: '/playlists/:id/songs/:videoId',
    tokens: [{"old":"/playlists/:id/songs/:videoId","type":0,"val":"playlists","end":""},{"old":"/playlists/:id/songs/:videoId","type":1,"val":"id","end":""},{"old":"/playlists/:id/songs/:videoId","type":0,"val":"songs","end":""},{"old":"/playlists/:id/songs/:videoId","type":1,"val":"videoId","end":""}],
    types: placeholder as Registry['playlists.remove_song']['types'],
  },
  'playlists.replace_song': {
    methods: ["PUT"],
    pattern: '/playlists/:id/songs/:videoId',
    tokens: [{"old":"/playlists/:id/songs/:videoId","type":0,"val":"playlists","end":""},{"old":"/playlists/:id/songs/:videoId","type":1,"val":"id","end":""},{"old":"/playlists/:id/songs/:videoId","type":0,"val":"songs","end":""},{"old":"/playlists/:id/songs/:videoId","type":1,"val":"videoId","end":""}],
    types: placeholder as Registry['playlists.replace_song']['types'],
  },
  'playlists.refresh_spotify_metadata': {
    methods: ["POST"],
    pattern: '/playlists/:id/songs/:videoId/spotify/refresh',
    tokens: [{"old":"/playlists/:id/songs/:videoId/spotify/refresh","type":0,"val":"playlists","end":""},{"old":"/playlists/:id/songs/:videoId/spotify/refresh","type":1,"val":"id","end":""},{"old":"/playlists/:id/songs/:videoId/spotify/refresh","type":0,"val":"songs","end":""},{"old":"/playlists/:id/songs/:videoId/spotify/refresh","type":1,"val":"videoId","end":""},{"old":"/playlists/:id/songs/:videoId/spotify/refresh","type":0,"val":"spotify","end":""},{"old":"/playlists/:id/songs/:videoId/spotify/refresh","type":0,"val":"refresh","end":""}],
    types: placeholder as Registry['playlists.refresh_spotify_metadata']['types'],
  },
  'playlists.sync_spotify': {
    methods: ["POST"],
    pattern: '/playlists/:id/spotify/sync',
    tokens: [{"old":"/playlists/:id/spotify/sync","type":0,"val":"playlists","end":""},{"old":"/playlists/:id/spotify/sync","type":1,"val":"id","end":""},{"old":"/playlists/:id/spotify/sync","type":0,"val":"spotify","end":""},{"old":"/playlists/:id/spotify/sync","type":0,"val":"sync","end":""}],
    types: placeholder as Registry['playlists.sync_spotify']['types'],
  },
  'playlists.link_spotify': {
    methods: ["POST"],
    pattern: '/playlists/:id/spotify/link',
    tokens: [{"old":"/playlists/:id/spotify/link","type":0,"val":"playlists","end":""},{"old":"/playlists/:id/spotify/link","type":1,"val":"id","end":""},{"old":"/playlists/:id/spotify/link","type":0,"val":"spotify","end":""},{"old":"/playlists/:id/spotify/link","type":0,"val":"link","end":""}],
    types: placeholder as Registry['playlists.link_spotify']['types'],
  },
  'spotify.status': {
    methods: ["GET","HEAD"],
    pattern: '/spotify/status',
    tokens: [{"old":"/spotify/status","type":0,"val":"spotify","end":""},{"old":"/spotify/status","type":0,"val":"status","end":""}],
    types: placeholder as Registry['spotify.status']['types'],
  },
  'spotify.login': {
    methods: ["GET","HEAD"],
    pattern: '/spotify/login',
    tokens: [{"old":"/spotify/login","type":0,"val":"spotify","end":""},{"old":"/spotify/login","type":0,"val":"login","end":""}],
    types: placeholder as Registry['spotify.login']['types'],
  },
  'spotify.callback': {
    methods: ["GET","HEAD"],
    pattern: '/spotify/callback',
    tokens: [{"old":"/spotify/callback","type":0,"val":"spotify","end":""},{"old":"/spotify/callback","type":0,"val":"callback","end":""}],
    types: placeholder as Registry['spotify.callback']['types'],
  },
  'spotify.disconnect': {
    methods: ["DELETE"],
    pattern: '/spotify/token',
    tokens: [{"old":"/spotify/token","type":0,"val":"spotify","end":""},{"old":"/spotify/token","type":0,"val":"token","end":""}],
    types: placeholder as Registry['spotify.disconnect']['types'],
  },
  'spotify.playlists': {
    methods: ["GET","HEAD"],
    pattern: '/spotify/playlists',
    tokens: [{"old":"/spotify/playlists","type":0,"val":"spotify","end":""},{"old":"/spotify/playlists","type":0,"val":"playlists","end":""}],
    types: placeholder as Registry['spotify.playlists']['types'],
  },
  'spotify.preview_playlist': {
    methods: ["POST"],
    pattern: '/spotify/playlists/:playlistId/preview',
    tokens: [{"old":"/spotify/playlists/:playlistId/preview","type":0,"val":"spotify","end":""},{"old":"/spotify/playlists/:playlistId/preview","type":0,"val":"playlists","end":""},{"old":"/spotify/playlists/:playlistId/preview","type":1,"val":"playlistId","end":""},{"old":"/spotify/playlists/:playlistId/preview","type":0,"val":"preview","end":""}],
    types: placeholder as Registry['spotify.preview_playlist']['types'],
  },
  'spotify.import_playlist': {
    methods: ["POST"],
    pattern: '/spotify/playlists/:playlistId/import',
    tokens: [{"old":"/spotify/playlists/:playlistId/import","type":0,"val":"spotify","end":""},{"old":"/spotify/playlists/:playlistId/import","type":0,"val":"playlists","end":""},{"old":"/spotify/playlists/:playlistId/import","type":1,"val":"playlistId","end":""},{"old":"/spotify/playlists/:playlistId/import","type":0,"val":"import","end":""}],
    types: placeholder as Registry['spotify.import_playlist']['types'],
  },
} as const satisfies Record<string, AdonisEndpoint>

export { routes }

export const registry = {
  routes,
  $tree: {} as ApiDefinition,
}

declare module '@tuyau/core/types' {
  export interface UserRegistry {
    routes: typeof routes
    $tree: ApiDefinition
  }
}
