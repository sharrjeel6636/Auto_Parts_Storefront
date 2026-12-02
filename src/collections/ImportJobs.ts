import type { CollectionConfig } from 'payload'

export const ImportJobs: CollectionConfig = {
  slug: 'import_jobs',
  admin: {
    useAsTitle: 'file',
    defaultColumns: ['file', 'fileType', 'status', 'rows_imported', 'rows_failed', 'createdBy', 'createdAt'],
    group: 'Data Management',
  },
  access: {
    read: ({ req: { user } }) => {
      if (!user) return false
      return ['admin', 'data_entry', 'checker'].includes(user.role)
    },
    create: ({ req: { user } }) => {
      if (!user) return false
      return ['admin', 'data_entry', 'checker'].includes(user.role)
    },
    update: ({ req: { user } }) => {
      if (!user) return false
      return user.role === 'admin'
    },
    delete: ({ req: { user } }) => {
      if (!user) return false
      return user.role === 'admin'
    },
  },
  fields: [
    {
      name: 'file',
      type: 'text',
      required: true,
      admin: {
        description: 'Original filename or reference',
      },
    },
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
      index: true,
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
      index: true,
    },
    {
      name: 'dryRun',
      type: 'checkbox',
      defaultValue: true,
      label: 'Dry Run Only',
      admin: {
        description: 'If checked, only validates without saving changes',
      },
    },
    {
      name: 'rows_imported',
      type: 'number',
      defaultValue: 0,
      label: 'Valid Rows',
      admin: {
        readOnly: true,
      },
    },
    {
      name: 'rows_failed',
      type: 'number',
      defaultValue: 0,
      label: 'Invalid Rows',
      admin: {
        readOnly: true,
      },
    },
    {
      name: 'total_rows',
      type: 'number',
      defaultValue: 0,
      label: 'Total Rows',
      admin: {
        readOnly: true,
      },
    },
    {
      name: 'error_report',
      type: 'textarea',
      admin: {
        description: 'JSON string of error details',
        readOnly: true,
      },
    },
    {
      name: 'error_report_csv',
      type: 'upload',
      relationTo: 'media',
      admin: {
        description: 'Downloadable CSV error report',
        readOnly: true,
      },
    },
    {
      name: 'createdBy',
      type: 'relationship',
      relationTo: 'users',
      required: true,
      admin: {
        position: 'sidebar',
        readOnly: true,
      },
    },
  ],
  hooks: {
    beforeChange: [
      ({ data, req, operation }) => {
        if (operation === 'create' && req.user) {
          data.createdBy = req.user.id
        }
        return data
      },
    ],
  },
}