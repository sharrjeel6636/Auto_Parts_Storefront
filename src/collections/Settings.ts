import type { GlobalConfig } from 'payload'

export const Settings: GlobalConfig = {
  slug: 'settings',
  access: {
    read: () => true,
  },
  fields: [
    {
      name: 'storeName',
      type: 'text',
      defaultValue: 'H.M TRADERS',
      required: true,
    },
    {
      name: 'whatsappNumber',
      type: 'text',
      defaultValue: '+923001234567',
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
