/** True while `next build` runs. The build does not serve requests, so it may run without secrets. */
export function isBuildPhase(): boolean {
  return process.env.NEXT_PHASE === 'phase-production-build'
}

/** PAYLOAD_SECRET signs the login tokens: anyone who can guess it can log in as an admin. */
export function getPayloadSecret(): string {
  const secret = process.env.PAYLOAD_SECRET || ''
  if (process.env.NODE_ENV === 'production' && !isBuildPhase() && secret.length < 32) {
    throw new Error('PAYLOAD_SECRET must be set to at least 32 characters in production.')
  }
  return secret
}

const LOCAL_DATABASE_HOSTS = ['localhost', '127.0.0.1', '[::1]', 'postgres']

/**
 * The seed creates staff accounts with a password that is public in this repository. It stops in
 * production, and also when a laptop points at a hosted database, where NODE_ENV is not "production".
 */
export function assertSeedAllowed(): void {
  if (process.env.NODE_ENV === 'production' || process.env.VERCEL) {
    throw new Error('The seed script creates demo accounts and must not run in production.')
  }
  const uri = process.env.DATABASE_URI
  if (uri && !LOCAL_DATABASE_HOSTS.includes(new URL(uri).hostname)) {
    throw new Error('The seed script only runs against a local database. DATABASE_URI points to another host.')
  }
}
