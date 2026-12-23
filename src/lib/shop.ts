export interface ShopInfo {
  name: string
  tagline: string
  whatsappNumber: string
  /** Empty until it is filled in under Settings. */
  city: string
}

/** Used when the Settings global has no value or cannot be read. Safe to import in client code. */
export const defaultShop: ShopInfo = {
  name: process.env.NEXT_PUBLIC_SHOP_NAME || 'H.M TRADERS',
  tagline: 'Genuine Auto Parts Pakistan',
  whatsappNumber: process.env.NEXT_PUBLIC_WHATSAPP_NUMBER || '+923001234567',
  city: process.env.NEXT_PUBLIC_SHOP_CITY || '',
}

function textOr(value: unknown, fallback: string): string {
  return typeof value === 'string' && value.trim() !== '' ? value : fallback
}

/** Maps the Settings global to shop info, filling each empty field from the defaults. */
export function resolveShop(settings: {
  storeName?: unknown
  tagline?: unknown
  whatsappNumber?: unknown
  city?: unknown
}): ShopInfo {
  return {
    name: textOr(settings.storeName, defaultShop.name),
    tagline: textOr(settings.tagline, defaultShop.tagline),
    whatsappNumber: textOr(settings.whatsappNumber, defaultShop.whatsappNumber),
    city: textOr(settings.city, defaultShop.city),
  }
}
