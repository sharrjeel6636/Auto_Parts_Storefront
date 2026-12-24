import type { CollectionConfig, PayloadRequest } from 'payload'
import { adminOnly, allow, hasRole, IMPORT_ROLES } from '../lib/access'
import type { ImportUser } from '../lib/import'

interface DryRunBody {
  fileType?: string
  csvContent?: string
  fileName?: string
}

interface ConfirmBody {
  csvContent: string
}

/** Reads :id from the matched path. The router always sets it, so a missing id is a programming error. */
function getRouteId(routeParams: PayloadRequest['routeParams']): string {
  const id = routeParams?.id
  if (typeof id !== 'string') {
    throw new TypeError('Route parameter "id" is missing')
  }
  return id
}

/** The response to send when this request may not import, or null when it may. */
function denyImport(req: PayloadRequest): Response | null {
  if (!req.user) return Response.json({ error: 'Please log in first' }, { status: 401 })
  if (!hasRole(req.user, IMPORT_ROLES)) {
    return Response.json({ error: 'Your role cannot import files' }, { status: 403 })
  }
  return null
}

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
    read: allow(IMPORT_ROLES),
    create: allow(IMPORT_ROLES),
    update: adminOnly,
    delete: adminOnly,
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
  endpoints: [
    {
      path: '/dry-run',
      method: 'post',
      handler: async (req) => {
        const denied = denyImport(req)
        if (denied) return denied

        const { fileType, csvContent, fileName }: DryRunBody = req.json ? await req.json() : {}
        if (!fileType || !csvContent) {
          return Response.json({ error: 'Missing fileType or csvContent' }, { status: 400 })
        }

        const { validatePartsCSV, validateFitmentCSV } = await import('../lib/import')
        let result
        if (fileType === 'parts') {
          result = await validatePartsCSV(csvContent, req.payload)
        } else if (fileType === 'fitment') {
          result = await validateFitmentCSV(csvContent, req.payload)
        } else {
          return Response.json({ error: 'Unsupported fileType' }, { status: 400 })
        }

        // Create an import job record
        const job = await req.payload.create({
          collection: 'import_jobs',
          data: {
            file: fileName || 'uploaded_file.csv',
            fileType,
            status: 'dry_run',
            dryRun: true,
            total_rows: result.total,
            rows_imported: result.valid,
            rows_failed: result.invalid,
            error_report: JSON.stringify(result.errors),
          },
          req,
        })

        return Response.json({ job, result })
      },
    },
    {
      path: '/confirm/:id',
      method: 'post',
      handler: async (req) => {
        const denied = denyImport(req)
        if (denied) return denied

        const id = getRouteId(req.routeParams)
        const { csvContent } = (req.json ? await req.json() : {}) as ConfirmBody
        
        const job = await req.payload.findByID({
          collection: 'import_jobs',
          id,
        })

        if (!job) {
          return Response.json({ error: 'Job not found' }, { status: 404 })
        }

        const { importParts, importFitment } = await import('../lib/import')
        let result
        if (job.fileType === 'parts') {
          result = await importParts(csvContent, req.payload, req.user as ImportUser)
        } else if (job.fileType === 'fitment') {
          result = await importFitment(csvContent, req.payload, req.user as ImportUser)
        } else {
          return Response.json({ error: 'Unsupported fileType' }, { status: 400 })
        }

        // Update the job record
        await req.payload.update({
          collection: 'import_jobs',
          id: job.id,
          data: {
            status: 'completed',
            dryRun: false,
            rows_imported: result.valid,
            rows_failed: result.invalid,
            error_report: JSON.stringify(result.errors),
          },
          req,
        })

        return Response.json({ result })
      },
    },
  ],
  hooks: {
    // Before validation, because createdBy is a required field.
    beforeValidate: [
      ({ data, req, operation }) => {
        if (data && operation === 'create' && req.user) {
          data.createdBy = req.user.id
        }
        return data
      },
    ],
  },
}
