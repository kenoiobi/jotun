import type { HttpContext } from '@adonisjs/core/http'
import EqProfile, { type EqTier } from '#models/eq_profile'
import Song from '#models/song'
import vine from '@vinejs/vine'

const EQ_TIERS = ['beginner', 'advanced'] as const

const saveEqValidator = vine.compile(
  vine.object({
    tier: vine.enum(EQ_TIERS),
    gains: vine
      .array(vine.number().min(-24).max(24))
      .minLength(1)
      .maxLength(20),
  })
)

const preferredTierValidator = vine.compile(
  vine.object({
    tier: vine.enum(EQ_TIERS),
  })
)

function parseTier(value: unknown): EqTier | null {
  return value === 'beginner' || value === 'advanced' ? value : null
}

export default class EqController {
  async show({ params, request, response }: HttpContext) {
    const tier = parseTier(request.qs().tier)
    if (!tier) {
      return response.badRequest({ error: 'Query param tier must be beginner or advanced' })
    }

    const song = await Song.findBy('invidiousVideoId', params.videoId)
    if (!song) {
      return response.notFound({ error: 'Song not found' })
    }

    const profile = await EqProfile.query()
      .where('song_id', song.id)
      .where('tier', tier)
      .first()

    if (!profile) {
      return response.notFound({ error: 'EQ profile not found' })
    }

    return response.ok({ profile: profile.serializeForClient() })
  }

  async update({ params, request, response }: HttpContext) {
    const song = await Song.findBy('invidiousVideoId', params.videoId)
    if (!song) {
      return response.notFound({ error: 'Song not found' })
    }

    const payload = await request.validateUsing(saveEqValidator)

    const profile = await EqProfile.updateOrCreate(
      { songId: song.id, tier: payload.tier },
      {
        bandsJson: { gains: payload.gains },
        isDefault: true,
      }
    )

    if (song.preferredEqTier !== payload.tier) {
      song.preferredEqTier = payload.tier
      await song.save()
    }

    return response.ok({ profile: profile.serializeForClient() })
  }

  async showPreferredTier({ params, response }: HttpContext) {
    const song = await Song.findBy('invidiousVideoId', params.videoId)
    if (!song) {
      return response.notFound({ error: 'Song not found' })
    }

    return response.ok({ tier: song.preferredEqTier ?? 'beginner' })
  }

  async updatePreferredTier({ params, request, response }: HttpContext) {
    const song = await Song.findBy('invidiousVideoId', params.videoId)
    if (!song) {
      return response.notFound({ error: 'Song not found' })
    }

    const payload = await request.validateUsing(preferredTierValidator)
    song.preferredEqTier = payload.tier
    await song.save()

    return response.ok({ tier: song.preferredEqTier })
  }
}
