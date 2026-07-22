export default class YtDlpError extends Error {
  readonly stderr: string

  constructor(message: string, stderr = '') {
    super(message)
    this.name = 'YtDlpError'
    this.stderr = stderr
  }
}

export function ytDlpErrorBody(error: unknown, fallbackError: string) {
  if (error instanceof YtDlpError) {
    return {
      error: fallbackError,
      message: error.message,
      details: error.stderr.trim() || undefined,
    }
  }

  return {
    error: fallbackError,
    message: error instanceof Error ? error.message : 'Unknown error',
  }
}
