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
    service: 'music-api',
    docs: '/api/health',
  }
})

router.get('/api/health', [controllers.Health, 'show'])
router.get('/api/search', [controllers.Search, 'index'])

router.get('/api/songs/:videoId', [controllers.Songs, 'show'])
router.post('/api/songs/:videoId/prepare', [controllers.Songs, 'prepare'])
router.get('/api/songs/:videoId/eq', [controllers.Eq, 'show'])
router.put('/api/songs/:videoId/eq', [controllers.Eq, 'update'])
router.get('/api/stream/:videoId', [controllers.Songs, 'stream'])

router.get('/api/playlists', [controllers.Playlists, 'index'])
router.post('/api/playlists', [controllers.Playlists, 'store'])
router.get('/api/playlists/:id', [controllers.Playlists, 'show'])
router.put('/api/playlists/:id', [controllers.Playlists, 'update'])
router.delete('/api/playlists/:id', [controllers.Playlists, 'destroy'])
router.post('/api/playlists/:id/songs', [controllers.Playlists, 'addSong'])
router.delete('/api/playlists/:id/songs/:videoId', [controllers.Playlists, 'removeSong'])
