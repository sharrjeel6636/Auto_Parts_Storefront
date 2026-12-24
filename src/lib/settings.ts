import { cache } from 'react'
import { defaultShop, resolveShop, ShopInfo } from './shop'

/**
 * Reads the shop name, tagline, WhatsApp number and city from the Settings global.
 * Server only: client components use useShop() instead.
 */
export const getShop = cache(async (): Promise<ShopInfo> => {
  // Without a database (for example during a Docker build) there are no settings to read.
  if (!process.env.DATABASE_URI) return defaultShop

  try {
    const [{ getPayload }, { default: config }] = await Promise.all([
      import('payload'),
      import('../payload.config'),
    ])
    const payload = await getPayload({ config })
    return resolveShop(await payload.findGlobal({ slug: 'settings' }))
  } catch (error) {
    console.error('Could not read shop settings, using defaults:', error)
    return defaultShop
  }
})
