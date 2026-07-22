import env from '#start/env'
import { defineConfig, services } from '@adonisjs/ally'
import type { InferSocialProviders } from '@adonisjs/ally/types'

const appUrl = env.get('APP_URL').replace(/\/$/, '')

const allyConfig = defineConfig({
  spotify: services.spotify({
    clientId: env.get('SPOTIFY_CLIENT_ID', ''),
    clientSecret: env.get('SPOTIFY_CLIENT_SECRET', ''),
    callbackUrl: `${appUrl}/spotify/callback`,
    scopes: ['playlist-read-private', 'playlist-read-collaborative'],
    showDialog: false,
  }),
})

export default allyConfig

declare module '@adonisjs/ally/types' {
  interface SocialProviders extends InferSocialProviders<typeof allyConfig> {}
}
