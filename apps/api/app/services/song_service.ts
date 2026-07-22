import Song from '#models/song'
import CacheService from '#services/cache_service'
import YtDlpService from '#services/yt_dlp_service'

export default class SongService {
  #ytDlp = new YtDlpService()
  #cache = new CacheService()

  async findOrCreate(videoId: string) {
    let song = await Song.findBy('invidiousVideoId', videoId)

    if (song) {
      return song
    }

    const video = await this.#ytDlp.getVideo(videoId)
    song = await Song.create(this.#ytDlp.toSongMetadata(video))
    return song
  }

  async prepare(videoId: string) {
    const song = await this.findOrCreate(videoId)
    const cached = await this.#cache.ensureCached(song)
    return cached
  }
}
