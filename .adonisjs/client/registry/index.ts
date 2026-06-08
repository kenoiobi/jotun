/* eslint-disable prettier/prettier */
import type { AdonisEndpoint } from '@tuyau/core/types'
import type { Registry } from './schema.d.ts'
import type { ApiDefinition } from './tree.d.ts'

const placeholder: any = {}

const routes = {
  'health.show': {
    methods: ["GET","HEAD"],
    pattern: '/api/health',
    tokens: [{"old":"/api/health","type":0,"val":"api","end":""},{"old":"/api/health","type":0,"val":"health","end":""}],
    types: placeholder as Registry['health.show']['types'],
  },
  'search.index': {
    methods: ["GET","HEAD"],
    pattern: '/api/search',
    tokens: [{"old":"/api/search","type":0,"val":"api","end":""},{"old":"/api/search","type":0,"val":"search","end":""}],
    types: placeholder as Registry['search.index']['types'],
  },
  'songs.show': {
    methods: ["GET","HEAD"],
    pattern: '/api/songs/:videoId',
    tokens: [{"old":"/api/songs/:videoId","type":0,"val":"api","end":""},{"old":"/api/songs/:videoId","type":0,"val":"songs","end":""},{"old":"/api/songs/:videoId","type":1,"val":"videoId","end":""}],
    types: placeholder as Registry['songs.show']['types'],
  },
  'songs.prepare': {
    methods: ["POST"],
    pattern: '/api/songs/:videoId/prepare',
    tokens: [{"old":"/api/songs/:videoId/prepare","type":0,"val":"api","end":""},{"old":"/api/songs/:videoId/prepare","type":0,"val":"songs","end":""},{"old":"/api/songs/:videoId/prepare","type":1,"val":"videoId","end":""},{"old":"/api/songs/:videoId/prepare","type":0,"val":"prepare","end":""}],
    types: placeholder as Registry['songs.prepare']['types'],
  },
  'eq.show': {
    methods: ["GET","HEAD"],
    pattern: '/api/songs/:videoId/eq',
    tokens: [{"old":"/api/songs/:videoId/eq","type":0,"val":"api","end":""},{"old":"/api/songs/:videoId/eq","type":0,"val":"songs","end":""},{"old":"/api/songs/:videoId/eq","type":1,"val":"videoId","end":""},{"old":"/api/songs/:videoId/eq","type":0,"val":"eq","end":""}],
    types: placeholder as Registry['eq.show']['types'],
  },
  'eq.update': {
    methods: ["PUT"],
    pattern: '/api/songs/:videoId/eq',
    tokens: [{"old":"/api/songs/:videoId/eq","type":0,"val":"api","end":""},{"old":"/api/songs/:videoId/eq","type":0,"val":"songs","end":""},{"old":"/api/songs/:videoId/eq","type":1,"val":"videoId","end":""},{"old":"/api/songs/:videoId/eq","type":0,"val":"eq","end":""}],
    types: placeholder as Registry['eq.update']['types'],
  },
  'songs.stream': {
    methods: ["GET","HEAD"],
    pattern: '/api/stream/:videoId',
    tokens: [{"old":"/api/stream/:videoId","type":0,"val":"api","end":""},{"old":"/api/stream/:videoId","type":0,"val":"stream","end":""},{"old":"/api/stream/:videoId","type":1,"val":"videoId","end":""}],
    types: placeholder as Registry['songs.stream']['types'],
  },
  'playlists.index': {
    methods: ["GET","HEAD"],
    pattern: '/api/playlists',
    tokens: [{"old":"/api/playlists","type":0,"val":"api","end":""},{"old":"/api/playlists","type":0,"val":"playlists","end":""}],
    types: placeholder as Registry['playlists.index']['types'],
  },
  'playlists.store': {
    methods: ["POST"],
    pattern: '/api/playlists',
    tokens: [{"old":"/api/playlists","type":0,"val":"api","end":""},{"old":"/api/playlists","type":0,"val":"playlists","end":""}],
    types: placeholder as Registry['playlists.store']['types'],
  },
  'playlists.show': {
    methods: ["GET","HEAD"],
    pattern: '/api/playlists/:id',
    tokens: [{"old":"/api/playlists/:id","type":0,"val":"api","end":""},{"old":"/api/playlists/:id","type":0,"val":"playlists","end":""},{"old":"/api/playlists/:id","type":1,"val":"id","end":""}],
    types: placeholder as Registry['playlists.show']['types'],
  },
  'playlists.update': {
    methods: ["PUT"],
    pattern: '/api/playlists/:id',
    tokens: [{"old":"/api/playlists/:id","type":0,"val":"api","end":""},{"old":"/api/playlists/:id","type":0,"val":"playlists","end":""},{"old":"/api/playlists/:id","type":1,"val":"id","end":""}],
    types: placeholder as Registry['playlists.update']['types'],
  },
  'playlists.destroy': {
    methods: ["DELETE"],
    pattern: '/api/playlists/:id',
    tokens: [{"old":"/api/playlists/:id","type":0,"val":"api","end":""},{"old":"/api/playlists/:id","type":0,"val":"playlists","end":""},{"old":"/api/playlists/:id","type":1,"val":"id","end":""}],
    types: placeholder as Registry['playlists.destroy']['types'],
  },
  'playlists.add_song': {
    methods: ["POST"],
    pattern: '/api/playlists/:id/songs',
    tokens: [{"old":"/api/playlists/:id/songs","type":0,"val":"api","end":""},{"old":"/api/playlists/:id/songs","type":0,"val":"playlists","end":""},{"old":"/api/playlists/:id/songs","type":1,"val":"id","end":""},{"old":"/api/playlists/:id/songs","type":0,"val":"songs","end":""}],
    types: placeholder as Registry['playlists.add_song']['types'],
  },
  'playlists.remove_song': {
    methods: ["DELETE"],
    pattern: '/api/playlists/:id/songs/:videoId',
    tokens: [{"old":"/api/playlists/:id/songs/:videoId","type":0,"val":"api","end":""},{"old":"/api/playlists/:id/songs/:videoId","type":0,"val":"playlists","end":""},{"old":"/api/playlists/:id/songs/:videoId","type":1,"val":"id","end":""},{"old":"/api/playlists/:id/songs/:videoId","type":0,"val":"songs","end":""},{"old":"/api/playlists/:id/songs/:videoId","type":1,"val":"videoId","end":""}],
    types: placeholder as Registry['playlists.remove_song']['types'],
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
