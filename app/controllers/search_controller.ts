import type { HttpContext } from '@adonisjs/core/http'
import { ytDlpErrorBody } from '#exceptions/yt_dlp_error'
import YtDlpService from '#services/yt_dlp_service'
import vine from '@vinejs/vine'

const searchValidator = vine.compile(
  vine.object({
    q: vine.string().trim().minLength(1).maxLength(200),
  })
)

export default class SearchController {
  async index({ request, response }: HttpContext) {
    const { q } = await request.validateUsing(searchValidator)
    const ytDlp = new YtDlpService()

    try {
      const { results, cached } = await ytDlp.search(q)
      return response.ok({ results, cached })
    } catch (error) {
      return response.serviceUnavailable(ytDlpErrorBody(error, 'Search unavailable'))
    }
  }
}
