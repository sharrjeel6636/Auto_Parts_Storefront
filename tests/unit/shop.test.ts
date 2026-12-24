import { readdirSync, readFileSync } from 'node:fs'
import path from 'node:path'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

const findGlobal = vi.fn()
const getPayload = vi.fn()

vi.mock('payload', () => ({ getPayload }))
vi.mock('../../src/payload.config', () => ({ default: {} }))
// React only exports cache() in its server build.
vi.mock('react', () => ({ cache: <T>(fn: T): T => fn }))

const defaults = {
  name: 'H.M TRADERS',
  tagline: 'Genuine Auto Parts Pakistan',
  whatsappNumber: '+923001234567',
  city: '',
}

beforeEach(() => {
  vi.resetModules()
  vi.clearAllMocks()
  getPayload.mockResolvedValue({ findGlobal })
  vi.stubEnv('DATABASE_URI', 'postgres://test')
  vi.stubEnv('NEXT_PUBLIC_SHOP_NAME', '')
  vi.stubEnv('NEXT_PUBLIC_WHATSAPP_NUMBER', '')
  vi.stubEnv('NEXT_PUBLIC_SHOP_CITY', '')
})

afterEach(() => {
  vi.unstubAllEnvs()
  vi.restoreAllMocks()
})

async function loadShop() {
  const { getShop } = await import('../../src/lib/settings')
  return getShop()
}

describe('Shop info', () => {
  it('uses the Settings global first', async () => {
    vi.stubEnv('NEXT_PUBLIC_SHOP_NAME', 'Env Shop')
    findGlobal.mockResolvedValue({ storeName: 'CMS Shop', tagline: 'CMS tagline', whatsappNumber: '+921111111111', city: 'CMS City' })
    expect(await loadShop()).toEqual({ name: 'CMS Shop', tagline: 'CMS tagline', whatsappNumber: '+921111111111', city: 'CMS City' })
    expect(findGlobal).toHaveBeenCalledWith({ slug: 'settings' })
  })

  it('fills empty settings from the environment variables', async () => {
    vi.stubEnv('NEXT_PUBLIC_SHOP_NAME', 'Env Shop')
    vi.stubEnv('NEXT_PUBLIC_WHATSAPP_NUMBER', '+922222222222')
    vi.stubEnv('NEXT_PUBLIC_SHOP_CITY', 'Env City')
    findGlobal.mockResolvedValue({ storeName: ' ', whatsappNumber: null })
    expect(await loadShop()).toEqual({ name: 'Env Shop', tagline: defaults.tagline, whatsappNumber: '+922222222222', city: 'Env City' })
  })

  it('uses the defaults when the settings cannot be read', async () => {
    vi.spyOn(console, 'error').mockImplementation(() => {})
    getPayload.mockRejectedValue(new Error('no database'))
    expect(await loadShop()).toEqual(defaults)
  })

  it('does not start Payload without a database', async () => {
    vi.stubEnv('DATABASE_URI', '')
    expect(await loadShop()).toEqual(defaults)
    expect(getPayload).not.toHaveBeenCalled()
  })

  it('is not hard-coded in pages or components', () => {
    const files = ['src/app', 'src/components'].flatMap((dir) =>
      readdirSync(dir, { recursive: true, encoding: 'utf8' })
        .filter((file) => /\.tsx?$/.test(file))
        .map((file) => path.join(dir, file))
    )
    expect(files.length).toBeGreaterThan(0)
    expect(files.filter((file) => /h\.m\.? traders/i.test(readFileSync(file, 'utf8')))).toEqual([])
  })
})
