/* eslint-disable prettier/prettier */
/// <reference path="../manifest.d.ts" />

import type { ExtractBody, ExtractErrorResponse, ExtractQuery, ExtractQueryForGet, ExtractResponse } from '@tuyau/core/types'
import type { InferInput, SimpleError } from '@vinejs/vine/types'

export type ParamValue = string | number | bigint | boolean

export interface Registry {
  'health.show': {
    methods: ["GET","HEAD"]
    pattern: '/health'
    types: {
      body: {}
      paramsTuple: []
      params: {}
      query: {}
      response: ExtractResponse<Awaited<ReturnType<import('#controllers/health_controller').default['show']>>>
      errorResponse: ExtractErrorResponse<Awaited<ReturnType<import('#controllers/health_controller').default['show']>>>
    }
  }
  'search.index': {
    methods: ["GET","HEAD"]
    pattern: '/search'
    types: {
      body: {}
      paramsTuple: []
      params: {}
      query: {}
      response: ExtractResponse<Awaited<ReturnType<import('#controllers/search_controller').default['index']>>>
      errorResponse: ExtractErrorResponse<Awaited<ReturnType<import('#controllers/search_controller').default['index']>>>
    }
  }
  'search.alternatives': {
    methods: ["GET","HEAD"]
    pattern: '/search/alternatives'
    types: {
      body: {}
      paramsTuple: []
      params: {}
      query: {}
      response: ExtractResponse<Awaited<ReturnType<import('#controllers/search_controller').default['alternatives']>>>
      errorResponse: ExtractErrorResponse<Awaited<ReturnType<import('#controllers/search_controller').default['alternatives']>>>
    }
  }
  'songs.show': {
    methods: ["GET","HEAD"]
    pattern: '/songs/:videoId'
    types: {
      body: {}
      paramsTuple: [ParamValue]
      params: { videoId: ParamValue }
      query: {}
      response: ExtractResponse<Awaited<ReturnType<import('#controllers/songs_controller').default['show']>>>
      errorResponse: ExtractErrorResponse<Awaited<ReturnType<import('#controllers/songs_controller').default['show']>>>
    }
  }
  'songs.prepare': {
    methods: ["POST"]
    pattern: '/songs/:videoId/prepare'
    types: {
      body: {}
      paramsTuple: [ParamValue]
      params: { videoId: ParamValue }
      query: {}
      response: ExtractResponse<Awaited<ReturnType<import('#controllers/songs_controller').default['prepare']>>>
      errorResponse: ExtractErrorResponse<Awaited<ReturnType<import('#controllers/songs_controller').default['prepare']>>>
    }
  }
  'songs.show_volume': {
    methods: ["GET","HEAD"]
    pattern: '/songs/:videoId/volume'
    types: {
      body: {}
      paramsTuple: [ParamValue]
      params: { videoId: ParamValue }
      query: {}
      response: ExtractResponse<Awaited<ReturnType<import('#controllers/songs_controller').default['showVolume']>>>
      errorResponse: ExtractErrorResponse<Awaited<ReturnType<import('#controllers/songs_controller').default['showVolume']>>>
    }
  }
  'songs.update_volume': {
    methods: ["PATCH"]
    pattern: '/songs/:videoId/volume'
    types: {
      body: {}
      paramsTuple: [ParamValue]
      params: { videoId: ParamValue }
      query: {}
      response: ExtractResponse<Awaited<ReturnType<import('#controllers/songs_controller').default['updateVolume']>>>
      errorResponse: ExtractErrorResponse<Awaited<ReturnType<import('#controllers/songs_controller').default['updateVolume']>>>
    }
  }
  'eq.show': {
    methods: ["GET","HEAD"]
    pattern: '/songs/:videoId/eq'
    types: {
      body: {}
      paramsTuple: [ParamValue]
      params: { videoId: ParamValue }
      query: {}
      response: ExtractResponse<Awaited<ReturnType<import('#controllers/eq_controller').default['show']>>>
      errorResponse: ExtractErrorResponse<Awaited<ReturnType<import('#controllers/eq_controller').default['show']>>>
    }
  }
  'eq.update': {
    methods: ["PUT"]
    pattern: '/songs/:videoId/eq'
    types: {
      body: {}
      paramsTuple: [ParamValue]
      params: { videoId: ParamValue }
      query: {}
      response: ExtractResponse<Awaited<ReturnType<import('#controllers/eq_controller').default['update']>>>
      errorResponse: ExtractErrorResponse<Awaited<ReturnType<import('#controllers/eq_controller').default['update']>>>
    }
  }
  'eq.show_preferred_tier': {
    methods: ["GET","HEAD"]
    pattern: '/songs/:videoId/eq/preferred-tier'
    types: {
      body: {}
      paramsTuple: [ParamValue]
      params: { videoId: ParamValue }
      query: {}
      response: ExtractResponse<Awaited<ReturnType<import('#controllers/eq_controller').default['showPreferredTier']>>>
      errorResponse: ExtractErrorResponse<Awaited<ReturnType<import('#controllers/eq_controller').default['showPreferredTier']>>>
    }
  }
  'eq.update_preferred_tier': {
    methods: ["PATCH"]
    pattern: '/songs/:videoId/eq/preferred-tier'
    types: {
      body: {}
      paramsTuple: [ParamValue]
      params: { videoId: ParamValue }
      query: {}
      response: ExtractResponse<Awaited<ReturnType<import('#controllers/eq_controller').default['updatePreferredTier']>>>
      errorResponse: ExtractErrorResponse<Awaited<ReturnType<import('#controllers/eq_controller').default['updatePreferredTier']>>>
    }
  }
  'songs.stream': {
    methods: ["GET","HEAD"]
    pattern: '/stream/:videoId'
    types: {
      body: {}
      paramsTuple: [ParamValue]
      params: { videoId: ParamValue }
      query: {}
      response: ExtractResponse<Awaited<ReturnType<import('#controllers/songs_controller').default['stream']>>>
      errorResponse: ExtractErrorResponse<Awaited<ReturnType<import('#controllers/songs_controller').default['stream']>>>
    }
  }
  'playlists.index': {
    methods: ["GET","HEAD"]
    pattern: '/playlists'
    types: {
      body: {}
      paramsTuple: []
      params: {}
      query: {}
      response: ExtractResponse<Awaited<ReturnType<import('#controllers/playlists_controller').default['index']>>>
      errorResponse: ExtractErrorResponse<Awaited<ReturnType<import('#controllers/playlists_controller').default['index']>>>
    }
  }
  'playlists.store': {
    methods: ["POST"]
    pattern: '/playlists'
    types: {
      body: {}
      paramsTuple: []
      params: {}
      query: {}
      response: ExtractResponse<Awaited<ReturnType<import('#controllers/playlists_controller').default['store']>>>
      errorResponse: ExtractErrorResponse<Awaited<ReturnType<import('#controllers/playlists_controller').default['store']>>>
    }
  }
  'playlists.show': {
    methods: ["GET","HEAD"]
    pattern: '/playlists/:id'
    types: {
      body: {}
      paramsTuple: [ParamValue]
      params: { id: ParamValue }
      query: {}
      response: ExtractResponse<Awaited<ReturnType<import('#controllers/playlists_controller').default['show']>>>
      errorResponse: ExtractErrorResponse<Awaited<ReturnType<import('#controllers/playlists_controller').default['show']>>>
    }
  }
  'playlists.update': {
    methods: ["PUT"]
    pattern: '/playlists/:id'
    types: {
      body: {}
      paramsTuple: [ParamValue]
      params: { id: ParamValue }
      query: {}
      response: ExtractResponse<Awaited<ReturnType<import('#controllers/playlists_controller').default['update']>>>
      errorResponse: ExtractErrorResponse<Awaited<ReturnType<import('#controllers/playlists_controller').default['update']>>>
    }
  }
  'playlists.destroy': {
    methods: ["DELETE"]
    pattern: '/playlists/:id'
    types: {
      body: {}
      paramsTuple: [ParamValue]
      params: { id: ParamValue }
      query: {}
      response: ExtractResponse<Awaited<ReturnType<import('#controllers/playlists_controller').default['destroy']>>>
      errorResponse: ExtractErrorResponse<Awaited<ReturnType<import('#controllers/playlists_controller').default['destroy']>>>
    }
  }
  'playlists.add_song': {
    methods: ["POST"]
    pattern: '/playlists/:id/songs'
    types: {
      body: {}
      paramsTuple: [ParamValue]
      params: { id: ParamValue }
      query: {}
      response: ExtractResponse<Awaited<ReturnType<import('#controllers/playlists_controller').default['addSong']>>>
      errorResponse: ExtractErrorResponse<Awaited<ReturnType<import('#controllers/playlists_controller').default['addSong']>>>
    }
  }
  'playlists.remove_song': {
    methods: ["DELETE"]
    pattern: '/playlists/:id/songs/:videoId'
    types: {
      body: {}
      paramsTuple: [ParamValue, ParamValue]
      params: { id: ParamValue; videoId: ParamValue }
      query: {}
      response: ExtractResponse<Awaited<ReturnType<import('#controllers/playlists_controller').default['removeSong']>>>
      errorResponse: ExtractErrorResponse<Awaited<ReturnType<import('#controllers/playlists_controller').default['removeSong']>>>
    }
  }
  'playlists.replace_song': {
    methods: ["PUT"]
    pattern: '/playlists/:id/songs/:videoId'
    types: {
      body: {}
      paramsTuple: [ParamValue, ParamValue]
      params: { id: ParamValue; videoId: ParamValue }
      query: {}
      response: ExtractResponse<Awaited<ReturnType<import('#controllers/playlists_controller').default['replaceSong']>>>
      errorResponse: ExtractErrorResponse<Awaited<ReturnType<import('#controllers/playlists_controller').default['replaceSong']>>>
    }
  }
  'playlists.refresh_spotify_metadata': {
    methods: ["POST"]
    pattern: '/playlists/:id/songs/:videoId/spotify/refresh'
    types: {
      body: {}
      paramsTuple: [ParamValue, ParamValue]
      params: { id: ParamValue; videoId: ParamValue }
      query: {}
      response: ExtractResponse<Awaited<ReturnType<import('#controllers/playlists_controller').default['refreshSpotifyMetadata']>>>
      errorResponse: ExtractErrorResponse<Awaited<ReturnType<import('#controllers/playlists_controller').default['refreshSpotifyMetadata']>>>
    }
  }
  'playlists.sync_spotify': {
    methods: ["POST"]
    pattern: '/playlists/:id/spotify/sync'
    types: {
      body: {}
      paramsTuple: [ParamValue]
      params: { id: ParamValue }
      query: {}
      response: ExtractResponse<Awaited<ReturnType<import('#controllers/playlists_controller').default['syncSpotify']>>>
      errorResponse: ExtractErrorResponse<Awaited<ReturnType<import('#controllers/playlists_controller').default['syncSpotify']>>>
    }
  }
  'playlists.link_spotify': {
    methods: ["POST"]
    pattern: '/playlists/:id/spotify/link'
    types: {
      body: {}
      paramsTuple: [ParamValue]
      params: { id: ParamValue }
      query: {}
      response: ExtractResponse<Awaited<ReturnType<import('#controllers/playlists_controller').default['linkSpotify']>>>
      errorResponse: ExtractErrorResponse<Awaited<ReturnType<import('#controllers/playlists_controller').default['linkSpotify']>>>
    }
  }
  'spotify.status': {
    methods: ["GET","HEAD"]
    pattern: '/spotify/status'
    types: {
      body: {}
      paramsTuple: []
      params: {}
      query: {}
      response: ExtractResponse<Awaited<ReturnType<import('#controllers/spotify_controller').default['status']>>>
      errorResponse: ExtractErrorResponse<Awaited<ReturnType<import('#controllers/spotify_controller').default['status']>>>
    }
  }
  'spotify.login': {
    methods: ["GET","HEAD"]
    pattern: '/spotify/login'
    types: {
      body: {}
      paramsTuple: []
      params: {}
      query: {}
      response: ExtractResponse<Awaited<ReturnType<import('#controllers/spotify_controller').default['login']>>>
      errorResponse: ExtractErrorResponse<Awaited<ReturnType<import('#controllers/spotify_controller').default['login']>>>
    }
  }
  'spotify.callback': {
    methods: ["GET","HEAD"]
    pattern: '/spotify/callback'
    types: {
      body: {}
      paramsTuple: []
      params: {}
      query: {}
      response: ExtractResponse<Awaited<ReturnType<import('#controllers/spotify_controller').default['callback']>>>
      errorResponse: ExtractErrorResponse<Awaited<ReturnType<import('#controllers/spotify_controller').default['callback']>>>
    }
  }
  'spotify.disconnect': {
    methods: ["DELETE"]
    pattern: '/spotify/token'
    types: {
      body: {}
      paramsTuple: []
      params: {}
      query: {}
      response: ExtractResponse<Awaited<ReturnType<import('#controllers/spotify_controller').default['disconnect']>>>
      errorResponse: ExtractErrorResponse<Awaited<ReturnType<import('#controllers/spotify_controller').default['disconnect']>>>
    }
  }
  'spotify.playlists': {
    methods: ["GET","HEAD"]
    pattern: '/spotify/playlists'
    types: {
      body: {}
      paramsTuple: []
      params: {}
      query: {}
      response: ExtractResponse<Awaited<ReturnType<import('#controllers/spotify_controller').default['playlists']>>>
      errorResponse: ExtractErrorResponse<Awaited<ReturnType<import('#controllers/spotify_controller').default['playlists']>>>
    }
  }
  'spotify.preview_playlist': {
    methods: ["POST"]
    pattern: '/spotify/playlists/:playlistId/preview'
    types: {
      body: {}
      paramsTuple: [ParamValue]
      params: { playlistId: ParamValue }
      query: {}
      response: ExtractResponse<Awaited<ReturnType<import('#controllers/spotify_controller').default['previewPlaylist']>>>
      errorResponse: ExtractErrorResponse<Awaited<ReturnType<import('#controllers/spotify_controller').default['previewPlaylist']>>>
    }
  }
  'spotify.import_playlist': {
    methods: ["POST"]
    pattern: '/spotify/playlists/:playlistId/import'
    types: {
      body: {}
      paramsTuple: [ParamValue]
      params: { playlistId: ParamValue }
      query: {}
      response: ExtractResponse<Awaited<ReturnType<import('#controllers/spotify_controller').default['importPlaylist']>>>
      errorResponse: ExtractErrorResponse<Awaited<ReturnType<import('#controllers/spotify_controller').default['importPlaylist']>>>
    }
  }
}
