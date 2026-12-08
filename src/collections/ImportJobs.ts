import type { CollectionConfig } from 'payload'

export const ImportJobs: CollectionConfig = {
  slug: 'import_jobs',
  admin: {
    useAsTitle: 'file',
    defaultColumns: ['file', 'fileType', 'status', 'rows_imported', 'rows_failed', 'createdBy', 'createdAt'],
    group: 'Data Management',
    components: {
      views: {
        edit: {
          root: {
            Component: '/components/ImportView#default',
          },
        },
      },
    },
  },
  access: {
    read: ({ req: { user } }) => !!user && (['admin', 'data_entry', 'checker'].includes(user.role)),
    create: ({ req: { user } }) => !!user && (['admin', 'data_entry', 'checker'].includes(user.role)),
    update: ({ req: { user } }) => !!user && (['admin', 'data_entry', 'checker'].includes(user.role)),
    delete: ({ req: { user } }) => !!user && user.role === 'admin',
  },
  fields: [
    { name: 'file', type: 'text', required: true },
    {
      name: 'fileType',
      type: 'select',
      options: [
        { label: 'Parts', value: 'parts' },
        { label: 'Fitment', value: 'fitment' },
        { label: 'Vehicles', value: 'vehicles' },
        { label: 'Categories', value: 'categories' },
        { label: 'Brands', value: 'brands' },
      ],
      required: true,
    },
    {
      name: 'status',
      type: 'select',
      options: [
        { label: 'Dry Run', value: 'dry_run' },
        { label: 'Completed', value: 'completed' },
        { label: 'Failed', value: 'failed' },
      ],
      defaultValue: 'dry_run',
      required: true,
    },
    { name: 'dryRun', type: 'checkbox', defaultValue: true },
    { name: 'rows_imported', type: 'number', defaultValue: 0 },
    { name: 'rows_failed', type: 'number', defaultValue: 0 },
    { name: 'total_rows', type: 'number', defaultValue: 0 },
    { name: 'error_report', type: 'textarea' },
    { name: 'error_report_csv', type: 'upload', relationTo: 'media' },
    { name: 'createdBy', type: 'relationship', relationTo: 'users', required: true, admin: { position: 'sidebar' } },
  ],
}
