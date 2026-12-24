import type { GlobalConfig } from 'payload'
import { adminOnly, staffOnly } from '../lib/access'
import { defaultShop } from '../lib/shop'

export const Settings: GlobalConfig = {
  slug: 'settings',
  access: {
    read: staffOnly,
    update: adminOnly,
  },
  fields: [
    {
      name: 'storeName',
      type: 'text',
      defaultValue: defaultShop.name,
      required: true,
    },
    {
      name: 'tagline',
      type: 'text',
      defaultValue: defaultShop.tagline,
    },
    {
      name: 'whatsappNumber',
      type: 'text',
      defaultValue: defaultShop.whatsappNumber,
      required: true,
    },
    {
      name: 'defaultAdvancePercentage',
      type: 'number',
      defaultValue: 15,
      required: true,
      label: 'Default Advance Percentage for Heavy/Costly Parts (10-20%)',
    },
    {
      name: 'announcementBanner',
      type: 'text',
      defaultValue: '📦 Genuine & OEM Auto Parts Across Pakistan | Cash on Delivery & Bank Transfer',
    },
  ],
}
