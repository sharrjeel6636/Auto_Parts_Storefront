import { Payload } from 'payload'
import Papa from 'papaparse'
import { slugify } from './slug'

export interface ImportError {
  row: number
  column: string
  reason: string
}

export interface ImportResult {
  valid: number
  invalid: number
  total: number
  errors: ImportError[]
}

/** CSV cells are always strings; optional columns may be absent from the file. */
interface PartCsvRow {
  sku: string
  part_number: string
  title: string
  category: string
  brand: string
  price_pkr: string
  stock: string
  origin?: string
  condition?: string
  position?: string
  pieces_per_set?: string
  warranty_months?: string
  heavy?: string
}

interface FitmentCsvRow {
  part_number: string
  make: string
  model: string
  year_from: string
  year_to: string
  engine: string
  position?: string
  verified?: string
}

/** The parts of the logged-in user that decide fitment verification. */
export interface ImportUser {
  id: number | string
  role?: string
}

interface FitmentData {
  part: number | string
  vehicle: number | string
  position_note?: string
  verified: boolean
  verified_by?: number | string
  verified_at?: string
}

export async function validatePartsCSV(
  csvContent: string,
  payload: Payload
): Promise<ImportResult> {
  const parsed = Papa.parse<PartCsvRow>(csvContent, { header: true, skipEmptyLines: true })
  const rows = parsed.data
  const errors: ImportError[] = []
  let validCount = 0
  let invalidCount = 0

  const requiredColumns = [
    'sku',
    'part_number',
    'title',
    'category',
    'brand',
    'price_pkr',
    'stock',
  ]
  
  const headers = parsed.meta.fields || []
  for (const col of requiredColumns) {
    if (!headers.includes(col)) {
      return {
        valid: 0,
        invalid: rows.length,
        total: rows.length,
        errors: [{ row: 0, column: col, reason: `Missing required column: ${col}` }],
      }
    }
  }

  const skusInFile = new Set<string>()

  for (let i = 0; i < rows.length; i++) {
    const row = rows[i]
    const rowNum = i + 2 // 1-based + header
    let rowHasError = false

    // 1. Duplicate SKU in file
    if (skusInFile.has(row.sku)) {
      errors.push({ row: rowNum, column: 'sku', reason: 'Duplicate SKU in file' })
      rowHasError = true
    }
    skusInFile.add(row.sku)

    // 2. Non-numeric price
    if (isNaN(Number(row.price_pkr)) || Number(row.price_pkr) < 0) {
      errors.push({ row: rowNum, column: 'price_pkr', reason: 'Price must be a non-negative number' })
      rowHasError = true
    }

    // 3. Non-numeric stock
    if (isNaN(Number(row.stock)) || Number(row.stock) < 0) {
      errors.push({ row: rowNum, column: 'stock', reason: 'Stock must be a non-negative number' })
      rowHasError = true
    }

    // 4. Unknown condition
    const validConditions = ['new', 'refurbished', 'used']
    if (row.condition && !validConditions.includes(row.condition.toLowerCase())) {
      errors.push({ row: rowNum, column: 'condition', reason: `Unknown condition: ${row.condition}. Must be one of: ${validConditions.join(', ')}` })
      rowHasError = true
    }

    // 5. Unknown category path (slug)
    if (row.category) {
      const cat = await payload.find({
        collection: 'categories',
        where: { slug: { equals: row.category } },
        limit: 1,
      })
      if (cat.totalDocs === 0) {
        errors.push({ row: rowNum, column: 'category', reason: `Unknown category slug: ${row.category}` })
        rowHasError = true
      }
    }

    // 6. Unknown brand (slug, or a name that gives that slug)
    if (row.brand) {
      const brand = await payload.find({
        collection: 'brands',
        where: { slug: { equals: slugify(row.brand) } },
        limit: 1,
      })
      if (brand.totalDocs === 0) {
        errors.push({ row: rowNum, column: 'brand', reason: `Unknown brand slug: ${row.brand}` })
        rowHasError = true
      }
    }

    if (rowHasError) {
      invalidCount++
    } else {
      validCount++
    }
  }

  return {
    valid: validCount,
    invalid: invalidCount,
    total: rows.length,
    errors,
  }
}

export async function validateFitmentCSV(
  csvContent: string,
  payload: Payload
): Promise<ImportResult> {
  const parsed = Papa.parse<FitmentCsvRow>(csvContent, { header: true, skipEmptyLines: true })
  const rows = parsed.data
  const errors: ImportError[] = []
  let validCount = 0
  let invalidCount = 0

  const requiredColumns = ['part_number', 'make', 'model', 'year_from', 'year_to', 'engine']
  const headers = parsed.meta.fields || []
  for (const col of requiredColumns) {
    if (!headers.includes(col)) {
      return {
        valid: 0,
        invalid: rows.length,
        total: rows.length,
        errors: [{ row: 0, column: col, reason: `Missing required column: ${col}` }],
      }
    }
  }

  for (let i = 0; i < rows.length; i++) {
    const row = rows[i]
    const rowNum = i + 2
    let rowHasError = false

    // 1. Non-numeric years
    if (isNaN(Number(row.year_from)) || isNaN(Number(row.year_to))) {
      errors.push({ row: rowNum, column: 'year_from/year_to', reason: 'Years must be numbers' })
      rowHasError = true
    }

    // 2. Unknown make
    const makeDoc = await payload.find({
      collection: 'vehicle_makes',
      where: { name: { equals: row.make } },
      limit: 1,
    })
    if (makeDoc.totalDocs === 0) {
      errors.push({ row: rowNum, column: 'make', reason: `Unknown make: ${row.make}` })
      rowHasError = true
    } else {
      // 3. Unknown model (within make)
      const modelDoc = await payload.find({
        collection: 'vehicle_models',
        where: {
          and: [
            { name: { equals: row.model } },
            { make: { equals: makeDoc.docs[0].id } },
          ],
        },
        limit: 1,
      })
      if (modelDoc.totalDocs === 0) {
        errors.push({ row: rowNum, column: 'model', reason: `Unknown model: ${row.model} for make: ${row.make}` })
        rowHasError = true
      } else {
        // 4. Unknown vehicle (matching model, years, engine)
        const vehicleDoc = await payload.find({
          collection: 'vehicles',
          where: {
            and: [
              { model: { equals: modelDoc.docs[0].id } },
              { year_from: { equals: Number(row.year_from) } },
              { year_to: { equals: Number(row.year_to) } },
              { engine: { equals: row.engine } },
            ],
          },
          limit: 1,
        })
        if (vehicleDoc.totalDocs === 0) {
          errors.push({ row: rowNum, column: 'vehicle', reason: `No matching vehicle found for ${row.model} ${row.year_from}-${row.year_to} ${row.engine}` })
          rowHasError = true
        }
      }
    }

    // 5. Part number existence
    const partDoc = await payload.find({
      collection: 'parts',
      where: { part_number: { equals: row.part_number } },
      limit: 1,
    })
    if (partDoc.totalDocs === 0) {
      errors.push({ row: rowNum, column: 'part_number', reason: `Part number not found: ${row.part_number}` })
      rowHasError = true
    }

    if (rowHasError) {
      invalidCount++
    } else {
      validCount++
    }
  }

  return {
    valid: validCount,
    invalid: invalidCount,
    total: rows.length,
    errors,
  }
}

export async function importParts(
  csvContent: string,
  payload: Payload,
  user: ImportUser
): Promise<ImportResult> {
  const parsed = Papa.parse<PartCsvRow>(csvContent, { header: true, skipEmptyLines: true })
  const rows = parsed.data
  const result = await validatePartsCSV(csvContent, payload)
  
  if (result.invalid > 0) {
    // Only import valid rows as per requirement "Only after staff press Confirm are the valid rows applied; invalid rows are skipped"
  }

  const validErrors = new Set(result.errors.map(e => e.row))

  for (let i = 0; i < rows.length; i++) {
    const row = rows[i]
    const rowNum = i + 2
    if (validErrors.has(rowNum)) continue

    // Upsert by SKU
    const existing = await payload.find({
      collection: 'parts',
      where: { sku: { equals: row.sku } },
      limit: 1,
    })

    const category = await payload.find({
      collection: 'categories',
      where: { slug: { equals: row.category } },
      limit: 1,
    })

    const brand = await payload.find({
      collection: 'brands',
      where: { slug: { equals: slugify(row.brand) } },
      limit: 1,
    })

    const data = {
      sku: row.sku,
      part_number: row.part_number,
      title: row.title,
      category: category.docs[0].id,
      brand: brand.docs[0].id,
      origin: row.origin,
      condition: row.condition?.toLowerCase() || 'new',
      position: row.position,
      pieces_per_set: Number(row.pieces_per_set) || 1,
      price_pkr: Number(row.price_pkr),
      stock: Number(row.stock),
      warranty_months: Number(row.warranty_months) || 0,
      is_heavy: row.heavy?.toLowerCase() === 'yes',
      status: 'draft', // Default to draft
    }

    if (existing.totalDocs > 0) {
      await payload.update({
        collection: 'parts',
        id: existing.docs[0].id,
        data,
        user,
      })
    } else {
      await payload.create({
        collection: 'parts',
        data,
        user,
      })
    }
  }

  // Stub for search reindex
  console.log('TODO: Call search reindex hook (Prompt 9)')

  return result
}

export async function importFitment(
  csvContent: string,
  payload: Payload,
  user: ImportUser
): Promise<ImportResult> {
  const parsed = Papa.parse<FitmentCsvRow>(csvContent, { header: true, skipEmptyLines: true })
  const rows = parsed.data
  const result = await validateFitmentCSV(csvContent, payload)
  
  const validErrors = new Set(result.errors.map(e => e.row))

  for (let i = 0; i < rows.length; i++) {
    const row = rows[i]
    const rowNum = i + 2
    if (validErrors.has(rowNum)) continue

    // Find Part
    const partDoc = await payload.find({
      collection: 'parts',
      where: { part_number: { equals: row.part_number } },
      limit: 1,
    })

    // Find Vehicle
    const makeDoc = await payload.find({
      collection: 'vehicle_makes',
      where: { name: { equals: row.make } },
      limit: 1,
    })
    const modelDoc = await payload.find({
      collection: 'vehicle_models',
      where: {
        and: [
          { name: { equals: row.model } },
          { make: { equals: makeDoc.docs[0].id } },
        ],
      },
      limit: 1,
    })
    const vehicleDoc = await payload.find({
      collection: 'vehicles',
      where: {
        and: [
          { model: { equals: modelDoc.docs[0].id } },
          { year_from: { equals: Number(row.year_from) } },
          { year_to: { equals: Number(row.year_to) } },
          { engine: { equals: row.engine } },
        ],
      },
      limit: 1,
    })

    const partId = partDoc.docs[0].id
    const vehicleId = vehicleDoc.docs[0].id

    // Upsert by (part, vehicle)
    const existing = await payload.find({
      collection: 'fitment',
      where: {
        and: [
          { part: { equals: partId } },
          { vehicle: { equals: vehicleId } },
        ],
      },
      limit: 1,
    })

    // Verification Logic:
    // Imported fitment rows start with verified = no, 
    // unless the verified column says yes AND the logged-in user has the Checker role
    // AND someone else created the row. New rows are created by this user, so they stay unverified.
    const existingRow = existing.docs[0]
    const createdBy = existingRow?.createdBy
    const createdById = createdBy && typeof createdBy === 'object' ? createdBy.id : createdBy
    const verified =
      row.verified?.toLowerCase() === 'yes' &&
      (user.role === 'checker' || user.role === 'admin') &&
      existing.totalDocs > 0 &&
      String(createdById) !== String(user.id)

    const data: FitmentData = {
      part: partId,
      vehicle: vehicleId,
      position_note: row.position,
      verified,
    }

    if (verified) {
      data.verified_by = user.id
      data.verified_at = new Date().toISOString()
    }

    if (existing.totalDocs > 0) {
      await payload.update({
        collection: 'fitment',
        id: existing.docs[0].id,
        data,
        user,
      })
    } else {
      await payload.create({
        collection: 'fitment',
        data,
        user,
      })
    }
  }

  // Stub for search reindex
  console.log('TODO: Call search reindex hook (Prompt 9)')

  return result
}
