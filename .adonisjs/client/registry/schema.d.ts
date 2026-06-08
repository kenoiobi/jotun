/* eslint-disable prettier/prettier */
/// <reference path="../manifest.d.ts" />

import type { ExtractBody, ExtractErrorResponse, ExtractQuery, ExtractQueryForGet, ExtractResponse } from '@tuyau/core/types'
import type { InferInput, SimpleError } from '@vinejs/vine/types'

export type ParamValue = string | number | bigint | boolean

export interface Registry {
  'health.show': {
    methods: ["GET","HEAD"]
    pattern: '/api/health'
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
    pattern: '/api/search'
    types: {
      body: {}
      paramsTuple: []
      params: {}
      query: {}
      response: ExtractResponse<Awaited<ReturnType<import('#controllers/search_controller').default['index']>>>
      errorResponse: ExtractErrorResponse<Awaited<ReturnType<import('#controllers/search_controller').default['index']>>>
    }
  }
  'songs.show': {
    methods: ["GET","HEAD"]
    pattern: '/api/songs/:videoId'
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
    pattern: '/api/songs/:videoId/prepare'
    types: {
      body: {}
      paramsTuple: [ParamValue]
      params: { videoId: ParamValue }
      query: {}
      response: ExtractResponse<Awaited<ReturnType<import('#controllers/songs_controller').default['prepare']>>>
      errorResponse: ExtractErrorResponse<Awaited<ReturnType<import('#controllers/songs_controller').default['prepare']>>>
    }
  }
  'eq.show': {
    methods: ["GET","HEAD"]
    pattern: '/api/songs/:videoId/eq'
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
    pattern: '/api/songs/:videoId/eq'
    types: {
      body: {}
      paramsTuple: [ParamValue]
      params: { videoId: ParamValue }
      query: {}
      response: ExtractResponse<Awaited<ReturnType<import('#controllers/eq_controller').default['update']>>>
      errorResponse: ExtractErrorResponse<Awaited<ReturnType<import('#controllers/eq_controller').default['update']>>>
    }
  }
  'songs.stream': {
    methods: ["GET","HEAD"]
    pattern: '/api/stream/:videoId'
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
    pattern: '/api/playlists'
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
    pattern: '/api/playlists'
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
    pattern: '/api/playlists/:id'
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
    pattern: '/api/playlists/:id'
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
    pattern: '/api/playlists/:id'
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
    pattern: '/api/playlists/:id/songs'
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
    pattern: '/api/playlists/:id/songs/:videoId'
    types: {
      body: {}
      paramsTuple: [ParamValue, ParamValue]
      params: { id: ParamValue; videoId: ParamValue }
      query: {}
      response: ExtractResponse<Awaited<ReturnType<import('#controllers/playlists_controller').default['removeSong']>>>
      errorResponse: ExtractErrorResponse<Awaited<ReturnType<import('#controllers/playlists_controller').default['removeSong']>>>
    }
  }
}
