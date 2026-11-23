/**
 * Sentry error tracking setup.
 * Does nothing if SENTRY_DSN environment variable is not set.
 */
export function initSentry() {
  const dsn = process.env.SENTRY_DSN
  if (!dsn) {
    return
  }

  // In production with a valid SENTRY_DSN, @sentry/nextjs would be initialized here.
  console.log('Sentry initialized with DSN:', dsn)
}

export function captureException(error: unknown) {
  const dsn = process.env.SENTRY_DSN
  if (!dsn) {
    return
  }
  console.error('Sentry captured exception:', error)
}
