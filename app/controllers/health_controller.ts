import type { HttpContext } from '@adonisjs/core/http'

export default class HealthController {
  show({ response }: HttpContext) {
    return response.ok({
      status: 'ok',
      service: 'music-api',
    })
  }
}
