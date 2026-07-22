import '@adonisjs/core/types/http'

type ParamValue = string | number | bigint | boolean

export type ScannedRoutes = {
  ALL: {
    'health.show': { paramsTuple?: []; params?: {} }
    'search.index': { paramsTuple?: []; params?: {} }
    'search.alternatives': { paramsTuple?: []; params?: {} }
    'songs.show': { paramsTuple: [ParamValue]; params: {'videoId': ParamValue} }
    'songs.prepare': { paramsTuple: [ParamValue]; params: {'videoId': ParamValue} }
    'songs.show_volume': { paramsTuple: [ParamValue]; params: {'videoId': ParamValue} }
    'songs.update_volume': { paramsTuple: [ParamValue]; params: {'videoId': ParamValue} }
    'eq.show': { paramsTuple: [ParamValue]; params: {'videoId': ParamValue} }
    'eq.update': { paramsTuple: [ParamValue]; params: {'videoId': ParamValue} }
    'eq.show_preferred_tier': { paramsTuple: [ParamValue]; params: {'videoId': ParamValue} }
    'eq.update_preferred_tier': { paramsTuple: [ParamValue]; params: {'videoId': ParamValue} }
    'songs.stream': { paramsTuple: [ParamValue]; params: {'videoId': ParamValue} }
    'playlists.index': { paramsTuple?: []; params?: {} }
    'playlists.store': { paramsTuple?: []; params?: {} }
    'playlists.show': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'playlists.update': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'playlists.destroy': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'playlists.add_song': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'playlists.remove_song': { paramsTuple: [ParamValue,ParamValue]; params: {'id': ParamValue,'videoId': ParamValue} }
    'playlists.replace_song': { paramsTuple: [ParamValue,ParamValue]; params: {'id': ParamValue,'videoId': ParamValue} }
    'playlists.refresh_spotify_metadata': { paramsTuple: [ParamValue,ParamValue]; params: {'id': ParamValue,'videoId': ParamValue} }
    'playlists.sync_spotify': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'playlists.link_spotify': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'spotify.status': { paramsTuple?: []; params?: {} }
    'spotify.login': { paramsTuple?: []; params?: {} }
    'spotify.callback': { paramsTuple?: []; params?: {} }
    'spotify.disconnect': { paramsTuple?: []; params?: {} }
    'spotify.playlists': { paramsTuple?: []; params?: {} }
    'spotify.preview_playlist': { paramsTuple: [ParamValue]; params: {'playlistId': ParamValue} }
    'spotify.import_playlist': { paramsTuple: [ParamValue]; params: {'playlistId': ParamValue} }
  }
  GET: {
    'health.show': { paramsTuple?: []; params?: {} }
    'search.index': { paramsTuple?: []; params?: {} }
    'search.alternatives': { paramsTuple?: []; params?: {} }
    'songs.show': { paramsTuple: [ParamValue]; params: {'videoId': ParamValue} }
    'songs.show_volume': { paramsTuple: [ParamValue]; params: {'videoId': ParamValue} }
    'eq.show': { paramsTuple: [ParamValue]; params: {'videoId': ParamValue} }
    'eq.show_preferred_tier': { paramsTuple: [ParamValue]; params: {'videoId': ParamValue} }
    'songs.stream': { paramsTuple: [ParamValue]; params: {'videoId': ParamValue} }
    'playlists.index': { paramsTuple?: []; params?: {} }
    'playlists.show': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'spotify.status': { paramsTuple?: []; params?: {} }
    'spotify.login': { paramsTuple?: []; params?: {} }
    'spotify.callback': { paramsTuple?: []; params?: {} }
    'spotify.playlists': { paramsTuple?: []; params?: {} }
  }
  HEAD: {
    'health.show': { paramsTuple?: []; params?: {} }
    'search.index': { paramsTuple?: []; params?: {} }
    'search.alternatives': { paramsTuple?: []; params?: {} }
    'songs.show': { paramsTuple: [ParamValue]; params: {'videoId': ParamValue} }
    'songs.show_volume': { paramsTuple: [ParamValue]; params: {'videoId': ParamValue} }
    'eq.show': { paramsTuple: [ParamValue]; params: {'videoId': ParamValue} }
    'eq.show_preferred_tier': { paramsTuple: [ParamValue]; params: {'videoId': ParamValue} }
    'songs.stream': { paramsTuple: [ParamValue]; params: {'videoId': ParamValue} }
    'playlists.index': { paramsTuple?: []; params?: {} }
    'playlists.show': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'spotify.status': { paramsTuple?: []; params?: {} }
    'spotify.login': { paramsTuple?: []; params?: {} }
    'spotify.callback': { paramsTuple?: []; params?: {} }
    'spotify.playlists': { paramsTuple?: []; params?: {} }
  }
  POST: {
    'songs.prepare': { paramsTuple: [ParamValue]; params: {'videoId': ParamValue} }
    'playlists.store': { paramsTuple?: []; params?: {} }
    'playlists.add_song': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'playlists.refresh_spotify_metadata': { paramsTuple: [ParamValue,ParamValue]; params: {'id': ParamValue,'videoId': ParamValue} }
    'playlists.sync_spotify': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'playlists.link_spotify': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'spotify.preview_playlist': { paramsTuple: [ParamValue]; params: {'playlistId': ParamValue} }
    'spotify.import_playlist': { paramsTuple: [ParamValue]; params: {'playlistId': ParamValue} }
  }
  PATCH: {
    'songs.update_volume': { paramsTuple: [ParamValue]; params: {'videoId': ParamValue} }
    'eq.update_preferred_tier': { paramsTuple: [ParamValue]; params: {'videoId': ParamValue} }
  }
  PUT: {
    'eq.update': { paramsTuple: [ParamValue]; params: {'videoId': ParamValue} }
    'playlists.update': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'playlists.replace_song': { paramsTuple: [ParamValue,ParamValue]; params: {'id': ParamValue,'videoId': ParamValue} }
  }
  DELETE: {
    'playlists.destroy': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'playlists.remove_song': { paramsTuple: [ParamValue,ParamValue]; params: {'id': ParamValue,'videoId': ParamValue} }
    'spotify.disconnect': { paramsTuple?: []; params?: {} }
  }
}
declare module '@adonisjs/core/types/http' {
  export interface RoutesList extends ScannedRoutes {}
}