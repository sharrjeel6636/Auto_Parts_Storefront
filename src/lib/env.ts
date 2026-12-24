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
