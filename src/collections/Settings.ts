import type { GlobalConfig } from 'payload'
import { defaultShop } from '../lib/shop'

export const Settings: GlobalConfig = {
  slug: 'settings',
  access: {
    read: () => true,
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
      name: 'city',
      type: 'text',
      defaultValue: defaultShop.city,
      label: 'Shop city (shown in the footer)',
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
