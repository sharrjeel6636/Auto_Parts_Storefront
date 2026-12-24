import config from '@payload-config'
import { sql } from '@payloadcms/db-postgres'
import { MeiliSearch } from 'meilisearch'
import { NextResponse } from 'next/server'
import { getPayload } from 'payload'

export const dynamic = 'force-dynamic'

/** The first call after a deploy also runs pending migrations, because it starts Payload. */
async function checkDatabase(): Promise<'ok' | 'error'> {
  try {
    const payload = await getPayload({ config })
    await payload.db.drizzle.execute(sql`select 1`)
    return 'ok'
  } catch (error) {
    console.error('Health check: database query failed:', error)
    return 'error'
  }
}

async function checkMeilisearch(): Promise<'ok' | 'error' | 'not_configured'> {
  const host = process.env.MEILISEARCH_HOST
  if (!host) return 'not_configured'
  try {
    const client = new MeiliSearch({ host, apiKey: process.env.MEILISEARCH_MASTER_KEY, timeout: 3000 })
    return (await client.health()).status === 'available' ? 'ok' : 'error'
  } catch {
    return 'error'
  }
}

/** 503 only when the database is down. Search is optional, so its state is only reported. */
export async function GET() {
  const [database, meilisearch] = await Promise.all([checkDatabase(), checkMeilisearch()])
  const isUp = database === 'ok'

  return NextResponse.json(
    { status: isUp ? 'ok' : 'error', timestamp: new Date().toISOString(), database, meilisearch },
    { status: isUp ? 200 : 503 }
  )
}
