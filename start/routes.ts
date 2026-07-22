/*
|--------------------------------------------------------------------------
| Routes file
|--------------------------------------------------------------------------
|
| The routes file is used for defining the HTTP routes.
|
*/

import router from '@adonisjs/core/services/router'
import { controllers } from '#generated/controllers'

router.get('/', () => {
  return {
    service: 'jotun-api',
    realm: 'Jötunheim',
    docs: '/health',
  }
})

router.get('/health', [controllers.Health, 'show'])
router.get('/search', [controllers.Search, 'index'])
router.get('/search/alternatives', [controllers.Search, 'alternatives'])

router.get('/songs/:videoId', [controllers.Songs, 'show'])
router.post('/songs/:videoId/prepare', [controllers.Songs, 'prepare'])
router.get('/songs/:videoId/volume', [controllers.Songs, 'showVolume'])
router.patch('/songs/:videoId/volume', [controllers.Songs, 'updateVolume'])
router.get('/songs/:videoId/eq', [controllers.Eq, 'show'])
router.put('/songs/:videoId/eq', [controllers.Eq, 'update'])
router.get('/songs/:videoId/eq/preferred-tier', [controllers.Eq, 'showPreferredTier'])
router.patch('/songs/:videoId/eq/preferred-tier', [controllers.Eq, 'updatePreferredTier'])
router.get('/stream/:videoId', [controllers.Songs, 'stream'])

router.get('/playlists', [controllers.Playlists, 'index'])
router.post('/playlists', [controllers.Playlists, 'store'])
router.get('/playlists/:id', [controllers.Playlists, 'show'])
router.put('/playlists/:id', [controllers.Playlists, 'update'])
router.delete('/playlists/:id', [controllers.Playlists, 'destroy'])
router.post('/playlists/:id/songs', [controllers.Playlists, 'addSong'])
router.delete('/playlists/:id/songs/:videoId', [controllers.Playlists, 'removeSong'])
router.put('/playlists/:id/songs/:videoId', [controllers.Playlists, 'replaceSong'])
router.post('/playlists/:id/songs/:videoId/spotify/refresh', [
  controllers.Playlists,
  'refreshSpotifyMetadata',
])
router.post('/playlists/:id/spotify/sync', [controllers.Playlists, 'syncSpotify'])
router.post('/playlists/:id/spotify/link', [controllers.Playlists, 'linkSpotify'])

router.get('/spotify/status', [controllers.Spotify, 'status'])
router.get('/spotify/login', [controllers.Spotify, 'login'])
router.get('/spotify/callback', [controllers.Spotify, 'callback'])
router.delete('/spotify/token', [controllers.Spotify, 'disconnect'])
router.get('/spotify/playlists', [controllers.Spotify, 'playlists'])
router.post('/spotify/playlists/:playlistId/preview', [controllers.Spotify, 'previewPlaylist'])
router.post('/spotify/playlists/:playlistId/import', [controllers.Spotify, 'importPlaylist'])
