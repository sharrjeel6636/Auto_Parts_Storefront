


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
  access: {
      if (!user) return false
      return ['admin', 'data_entry', 'checker'].includes(user.role)
      if (!user) return false
      return ['admin', 'data_entry', 'checker'].includes(user.role)
      if (!user) return false
      return user.role === 'admin'
      if (!user) return false
      return user.role === 'admin'
  fields: [
    {
      name: 'file',
      type: 'text',
      required: true,
      admin: {
        description: 'Original filename or reference',
    {
      name: 'fileType',
      type: 'select',
      options: [
      ],
      required: true,
      index: true,
    {
      name: 'status',
      type: 'select',
      options: [
      ],
      defaultValue: 'dry_run',
      required: true,
      index: true,
    {
      name: 'dryRun',
      type: 'checkbox',
      defaultValue: true,
      label: 'Dry Run Only',
      admin: {
        description: 'If checked, only validates without saving changes',
    {
      name: 'rows_imported',
      type: 'number',
      defaultValue: 0,
      label: 'Valid Rows',
      admin: {
        readOnly: true,
    {
      name: 'rows_failed',
      type: 'number',
      defaultValue: 0,
      label: 'Invalid Rows',
      admin: {
        readOnly: true,
    {
      name: 'total_rows',
      type: 'number',
      defaultValue: 0,
      label: 'Total Rows',
      admin: {
        readOnly: true,
    {
      name: 'error_report',
      type: 'textarea',
      admin: {
        description: 'JSON string of error details',
        readOnly: true,
    {
      name: 'error_report_csv',
      type: 'upload',
      relationTo: 'media',
      admin: {
        description: 'Downloadable CSV error report',
        readOnly: true,
    {
      name: 'createdBy',
      type: 'relationship',
      relationTo: 'users',
      required: true,
      admin: {
        position: 'sidebar',
        readOnly: true,
  ],
  endpoints: [
    {
      path: '/dry-run',
      method: 'post',
      handler: async (req) => {
        if (!fileType || !csvContent) {

        let result
        if (fileType === 'parts') {
          result = await validatePartsCSV(csvContent, req.payload)
          result = await validateFitmentCSV(csvContent, req.payload)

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
          req,

    {
      path: '/confirm/:id',
      method: 'post',
      handler: async (req) => {
        if (typeof id !== "string") {
        
        const job = await req.payload.findByID({
          collection: 'import_jobs',
          id: id as string,

        if (!job) {

        let result
        if (job.fileType === 'parts') {
          result = await importParts(csvContent, req.payload)
          result = await importFitment(csvContent, req.payload, req.user)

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
          req,

  ],
  hooks: {
    beforeChange: [
        if (operation === 'create' && req.user) {
          data.createdBy = req.user.id
        return data
    ],


