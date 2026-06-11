import { createReadStream, existsSync, statSync } from 'node:fs'
import { extname } from 'node:path'
import type { HttpContext } from '@adonisjs/core/http'
import Song from '#models/song'
import SongService from '#services/song_service'
import { ytDlpErrorBody } from '#exceptions/yt_dlp_error'
import env from '#start/env'
import vine from '@vinejs/vine'

const DEFAULT_VOLUME = 0.5

const volumeValidator = vine.compile(
  vine.object({
    volume: vine.number().min(0).max(1),
  })
)

const mimeByExtension: Record<string, string> = {
  '.webm': 'audio/webm',
  '.m4a': 'audio/mp4',
  '.ogg': 'audio/ogg',
  '.opus': 'audio/opus',
}

export default class SongsController {
  #songs = new SongService()

  async show({ params, response }: HttpContext) {
    const song = await Song.findBy('invidiousVideoId', params.videoId)
    if (!song) {
      return response.notFound({ error: 'Song not found' })
    }

    return response.ok({
      song: song.serializeForClient(),
      streamUrl: this.#streamUrl(song.invidiousVideoId),
    })
  }

  async prepare({ params, response }: HttpContext) {
    try {
      const song = await this.#songs.prepare(params.videoId)
      return response.ok({
        song: song.serializeForClient(),
        streamUrl: this.#streamUrl(song.invidiousVideoId),
      })
    } catch (error) {
      return response.badRequest(ytDlpErrorBody(error, 'Prepare failed'))
    }
  }

  async showVolume({ params, response }: HttpContext) {
    const song = await Song.findBy('invidiousVideoId', params.videoId)
    if (!song) {
      return response.notFound({ error: 'Song not found' })
    }

    return response.ok({ volume: song.volume ?? DEFAULT_VOLUME })
  }

  async updateVolume({ params, request, response }: HttpContext) {
    const song = await Song.findBy('invidiousVideoId', params.videoId)
    if (!song) {
      return response.notFound({ error: 'Song not found' })
    }

    const payload = await request.validateUsing(volumeValidator)
    song.volume = payload.volume
    await song.save()

    return response.ok({ volume: song.volume })
  }

  async stream({ params, request, response }: HttpContext) {
    const song = await Song.findBy('invidiousVideoId', params.videoId)
    if (!song?.cachedPath || !existsSync(song.cachedPath)) {
      return response.notFound({ error: 'Audio not cached' })
    }

    const stat = statSync(song.cachedPath)
    const mimeType = mimeByExtension[extname(song.cachedPath).toLowerCase()] ?? 'application/octet-stream'
    const range = request.header('range')

    if (range) {
      const [startStr, endStr] = range.replace(/bytes=/, '').split('-')
      const start = Number.parseInt(startStr, 10)
      const end = endStr ? Number.parseInt(endStr, 10) : stat.size - 1
      const chunkSize = end - start + 1

      response.status(206)
      response.header('Content-Range', `bytes ${start}-${end}/${stat.size}`)
      response.header('Accept-Ranges', 'bytes')
      response.header('Content-Length', String(chunkSize))
      response.type(mimeType)
      return response.stream(createReadStream(song.cachedPath, { start, end }))
    }

    response.header('Content-Length', String(stat.size))
    response.header('Accept-Ranges', 'bytes')
    response.type(mimeType)
    return response.stream(createReadStream(song.cachedPath))
  }

  #streamUrl(videoId: string) {
    const base = env.get('APP_URL').replace(/\/$/, '')
    return `${base}/stream/${videoId}`
  }
}
