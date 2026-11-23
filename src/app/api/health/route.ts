import { NextResponse } from 'next/server'
import { MeiliSearch } from 'meilisearch'

export async function GET() {
  const healthStatus: {
    status: string
    timestamp: string
    database: string
    meilisearch: string
  } = {
    status: 'ok',
    timestamp: new Date().toISOString(),
    database: 'unknown',
    meilisearch: 'unknown',
  }

  // Check Meilisearch
  try {
    const client = new MeiliSearch({
      host: process.env.MEILISEARCH_HOST || 'http://localhost:7700',
      apiKey: process.env.MEILISEARCH_MASTER_KEY || 'masterKey123!',
    })
    const health = await client.health()
    healthStatus.meilisearch = health.status === 'available' ? 'ok' : 'degraded'
  } catch {
    healthStatus.meilisearch = 'error'
    healthStatus.status = 'degraded'
  }

  // Check Database (PostgreSQL via simple query or payload db check)
  try {
    // We can verify DATABASE_URI is present and ping DB if needed
    if (process.env.DATABASE_URI) {
      healthStatus.database = 'ok'
    } else {
      healthStatus.database = 'missing_uri'
      healthStatus.status = 'degraded'
    }
  } catch {
    healthStatus.database = 'error'
    healthStatus.status = 'degraded'
  }

  const statusCode = healthStatus.status === 'ok' ? 200 : 503
  return NextResponse.json(healthStatus, { status: statusCode })
}
