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
router.get('/api/stream/:videoId', [controllers.Songs, 'stream'])
