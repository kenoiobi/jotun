import '@adonisjs/core/types/http'

type ParamValue = string | number | bigint | boolean

export type ScannedRoutes = {
  ALL: {
    'health.show': { paramsTuple?: []; params?: {} }
    'search.index': { paramsTuple?: []; params?: {} }
    'songs.show': { paramsTuple: [ParamValue]; params: {'videoId': ParamValue} }
    'songs.prepare': { paramsTuple: [ParamValue]; params: {'videoId': ParamValue} }
    'eq.show': { paramsTuple: [ParamValue]; params: {'videoId': ParamValue} }
    'eq.update': { paramsTuple: [ParamValue]; params: {'videoId': ParamValue} }
    'songs.stream': { paramsTuple: [ParamValue]; params: {'videoId': ParamValue} }
    'playlists.index': { paramsTuple?: []; params?: {} }
    'playlists.store': { paramsTuple?: []; params?: {} }
    'playlists.show': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'playlists.update': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'playlists.destroy': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'playlists.add_song': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'playlists.remove_song': { paramsTuple: [ParamValue,ParamValue]; params: {'id': ParamValue,'videoId': ParamValue} }
  }
  GET: {
    'health.show': { paramsTuple?: []; params?: {} }
    'search.index': { paramsTuple?: []; params?: {} }
    'songs.show': { paramsTuple: [ParamValue]; params: {'videoId': ParamValue} }
    'eq.show': { paramsTuple: [ParamValue]; params: {'videoId': ParamValue} }
    'songs.stream': { paramsTuple: [ParamValue]; params: {'videoId': ParamValue} }
    'playlists.index': { paramsTuple?: []; params?: {} }
    'playlists.show': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
  }
  HEAD: {
    'health.show': { paramsTuple?: []; params?: {} }
    'search.index': { paramsTuple?: []; params?: {} }
    'songs.show': { paramsTuple: [ParamValue]; params: {'videoId': ParamValue} }
    'eq.show': { paramsTuple: [ParamValue]; params: {'videoId': ParamValue} }
    'songs.stream': { paramsTuple: [ParamValue]; params: {'videoId': ParamValue} }
    'playlists.index': { paramsTuple?: []; params?: {} }
    'playlists.show': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
  }
  POST: {
    'songs.prepare': { paramsTuple: [ParamValue]; params: {'videoId': ParamValue} }
    'playlists.store': { paramsTuple?: []; params?: {} }
    'playlists.add_song': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
  }
  PUT: {
    'eq.update': { paramsTuple: [ParamValue]; params: {'videoId': ParamValue} }
    'playlists.update': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
  }
  DELETE: {
    'playlists.destroy': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'playlists.remove_song': { paramsTuple: [ParamValue,ParamValue]; params: {'id': ParamValue,'videoId': ParamValue} }
  }
}
declare module '@adonisjs/core/types/http' {
  export interface RoutesList extends ScannedRoutes {}
}