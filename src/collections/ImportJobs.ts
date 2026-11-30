import type { CollectionConfig } from 'payload'

export const ImportJobs: CollectionConfig = {
  slug: 'import_jobs',
  admin: {
    useAsTitle: 'file',
    defaultColumns: ['file', 'rows_imported', 'rows_failed'],
  },
  access: {
    read: () => true,
  },
  fields: [
    {
      name: 'file',
      type: 'text',
      required: true,
    },
    {
      name: 'rows_imported',
      type: 'number',
      defaultValue: 0,
    },
    {
      name: 'rows_failed',
      type: 'number',
      defaultValue: 0,
    },
    {
      name: 'error_report',
      type: 'textarea',
    },
  ],
}
