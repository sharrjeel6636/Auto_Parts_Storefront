/* eslint-disable @typescript-eslint/no-explicit-any */
import { getPayload } from 'payload'
import { assertSeedAllowed } from './lib/env'

interface SeedData {
  adminUser: any
  checkerUser: any
  dataEntryUser: any
  makes: Record<string, any>
  models: Record<string, any>
  vehicles: any[]
  categories: Record<string, any>
  brands: Record<string, any>
  parts: any[]
}

async function findOrCreate(payload: any, collection: string, where: Record<string, any>, data: any) {
  const existing = await payload.find({
    collection,
    where,
    limit: 1,
  })
  if (existing.docs.length > 0) {
    return existing.docs[0]
  }
  return payload.create({ collection, data })
}

async function seed() {
  assertSeedAllowed()
  // Loaded after the check, so a refused run never touches the database.
  const { default: config } = await import('./payload.config')

  console.log('Starting database seeding (sample data)...')
  const payload = await getPayload({ config })

  const seedData: SeedData = {
    adminUser: null,
    checkerUser: null,
    dataEntryUser: null,
    makes: {},
    models: {},
    vehicles: [],
    categories: {},
    brands: {},
    parts: [],
  }

  // 1. Create staff users for testing roles (Admin, Checker, Data Entry)
  console.log('Creating staff users...')
  seedData.adminUser = await findOrCreate(payload, 'users', { email: { equals: 'admin@hmtraders.pk' } }, {
    email: 'admin@hmtraders.pk',
    password: 'Password123!',
    name: 'Sample Admin',
    role: 'admin',
  })

  seedData.checkerUser = await findOrCreate(payload, 'users', { email: { equals: 'checker@hmtraders.pk' } }, {
    email: 'checker@hmtraders.pk',
    password: 'Password123!',
    name: 'Sample Checker',
    role: 'checker',
  })

  seedData.dataEntryUser = await findOrCreate(payload, 'users', { email: { equals: 'dataentry@hmtraders.pk' } }, {
    email: 'dataentry@hmtraders.pk',
    password: 'Password123!',
    name: 'Sample Data Entry',
    role: 'data_entry',
  })

  // 2. 3 Makes
  console.log('Creating vehicle makes...')
  const makesData = [
    { name: 'Toyota', slug: 'toyota' },
    { name: 'Honda', slug: 'honda' },
    { name: 'Suzuki', slug: 'suzuki' },
  ]
  for (const m of makesData) {
    seedData.makes[m.slug] = await findOrCreate(payload, 'vehicle_makes', { slug: { equals: m.slug } }, m)
  }

  // 3. 6 Models
  console.log('Creating vehicle models...')
  const modelsData = [
    { name: 'Corolla', slug: 'corolla', make: seedData.makes['toyota'].id },
    { name: 'Hilux', slug: 'hilux', make: seedData.makes['toyota'].id },
    { name: 'Civic', slug: 'civic', make: seedData.makes['honda'].id },
    { name: 'City', slug: 'city', make: seedData.makes['honda'].id },
    { name: 'Swift', slug: 'swift', make: seedData.makes['suzuki'].id },
    { name: 'Cultus', slug: 'cultus', make: seedData.makes['suzuki'].id },
  ]
  for (const mod of modelsData) {
    seedData.models[mod.slug] = await findOrCreate(payload, 'vehicle_models', { slug: { equals: mod.slug } }, mod)
  }

  // 4. ~10 Vehicles (Buyable configurations)
  console.log('Creating vehicles...')
  const vehiclesData = [
    { model: seedData.models['corolla'].id, year_from: 2014, year_to: 2019, engine: '1.6L', fuel: 'petrol', display_name: 'Toyota Corolla 2014-2019 1.6 Petrol' },
    { model: seedData.models['corolla'].id, year_from: 2014, year_to: 2019, engine: '1.8L', fuel: 'petrol', display_name: 'Toyota Corolla 2014-2019 1.8 Petrol' },
    { model: seedData.models['corolla'].id, year_from: 2020, year_to: 2024, engine: '1.6L', fuel: 'petrol', display_name: 'Toyota Corolla 2020-2024 1.6 Petrol' },
    { model: seedData.models['hilux'].id, year_from: 2016, year_to: 2023, engine: '2.8L', fuel: 'diesel', display_name: 'Toyota Hilux 2016-2023 2.8 Diesel' },
    { model: seedData.models['civic'].id, year_from: 2016, year_to: 2021, engine: '1.8L', fuel: 'petrol', display_name: 'Honda Civic 2016-2021 1.8 Petrol' },
    { model: seedData.models['civic'].id, year_from: 2022, year_to: 2024, engine: '1.5T', fuel: 'petrol', display_name: 'Honda Civic 2022-2024 1.5 Turbo Petrol' },
    { model: seedData.models['city'].id, year_from: 2009, year_to: 2021, engine: '1.3L', fuel: 'petrol', display_name: 'Honda City 2009-2021 1.3 Petrol' },
    { model: seedData.models['city'].id, year_from: 2021, year_to: 2024, engine: '1.2L', fuel: 'petrol', display_name: 'Honda City 2021-2024 1.2 Petrol' },
    { model: seedData.models['swift'].id, year_from: 2010, year_to: 2021, engine: '1.3L', fuel: 'petrol', display_name: 'Suzuki Swift 2010-2021 1.3 Petrol' },
    { model: seedData.models['cultus'].id, year_from: 2017, year_to: 2024, engine: '1.0L', fuel: 'petrol', display_name: 'Suzuki Cultus 2017-2024 1.0 Petrol' },
  ]
  for (const v of vehiclesData) {
    const vehicle = await findOrCreate(payload, 'vehicles', { display_name: { equals: v.display_name } }, v)
    seedData.vehicles.push(vehicle)
  }

  // 5. 12 Top-level Categories (Figma node 2:2 tiles)
  console.log('Creating categories...')
  const categoriesData = [
    { name: 'Brakes & Suspension', slug: 'brakes-suspension', icon: 'Disc', sort_order: 1 },
    { name: 'Filters & Oils', slug: 'filters-oils', icon: 'Filter', sort_order: 2 },
    { name: 'Engine Parts', slug: 'engine-parts', icon: 'Settings', sort_order: 3 },
    { name: 'Transmission & Clutch', slug: 'transmission-clutch', icon: 'Cpu', sort_order: 4 },
    { name: 'Electrical & Lighting', slug: 'electrical-lighting', icon: 'Zap', sort_order: 5 },
    { name: 'Steering', slug: 'steering', icon: 'Compass', sort_order: 6 },
    { name: 'Cooling & Heating', slug: 'cooling-heating', icon: 'Thermometer', sort_order: 7 },
    { name: 'Exhaust Systems', slug: 'exhaust-systems', icon: 'Activity', sort_order: 8 },
    { name: 'Body & Trim', slug: 'body-trim', icon: 'Layout', sort_order: 9 },
    { name: 'Ignition & Plugs', slug: 'ignition-plugs', icon: 'Key', sort_order: 10 },
    { name: 'Sensors & ECU', slug: 'sensors-ecu', icon: 'Cpu', sort_order: 11 },
    { name: 'Accessories & Care', slug: 'accessories-care', icon: 'Star', sort_order: 12 },
  ]
  for (const cat of categoriesData) {
    seedData.categories[cat.slug] = await findOrCreate(payload, 'categories', { slug: { equals: cat.slug } }, cat)
  }

  // 6. 3 Brands (with Genuine / OEM flag)
  console.log('Creating brands...')
  const brandsData = [
    { name: 'Toyota Genuine (OEM)', origin_country: 'Japan', is_genuine: true },
    { name: 'Denso', origin_country: 'Japan', is_genuine: true },
    { name: 'AISIN', origin_country: 'Japan', is_genuine: false },
  ]
  for (const b of brandsData) {
    seedData.brands[b.name] = await findOrCreate(payload, 'brands', { name: { equals: b.name } }, b)
  }

  // 7. 20 Sample Parts with aliases and fitment
  console.log('Creating parts, aliases, and fitment...')
  const categoryKeys = Object.keys(seedData.categories)
  const brandKeys = Object.keys(seedData.brands)

  // Track which vehicles have fitment for the "fitment_complete" test
  const vehiclesWithFitmentForPart1: string[] = []

  for (let i = 1; i <= 20; i++) {
    const sku = `HM-PART-${1000 + i}`
    const partNumber = `04465-${2000 + i}`
    const title = `Sample Auto Part ${i} (Corolla/Civic Compatible)`
    const catKey = categoryKeys[(i - 1) % categoryKeys.length]
    const brandKey = brandKeys[(i - 1) % brandKeys.length]

    // Create part
    const partDoc = await findOrCreate(payload, 'parts', { sku: { equals: sku } }, {
      sku,
      part_number: partNumber,
      title,
      keywords_en: `sample part brake filter oil engine ${i} toyota honda suzuki`,
      keywords_ur: `نمونه پرز آٹو پارٹ ${i} ٹویوٹا ہونڈا سوازی`,
      category: seedData.categories[catKey].id,
      brand: seedData.brands[brandKey].id,
      origin: 'Japan',
      condition: 'new',
      position: i % 2 === 0 ? 'Front' : 'Rear',
      pieces_per_set: i % 4 === 0 ? 4 : 1, // Some parts come in sets of 4
      specs: `Sample OEM specification grade A test item ${i}. Compatible with multiple vehicles.`,
      warranty_months: 6,
      price_pkr: 3500 + i * 250,
      cost: 2500 + i * 200,
      stock: 15 + i,
      reorder_level: 5,
      weight_kg: 1.2 + (i % 5) * 0.5,
      is_heavy: i % 5 === 0,
      fitment_complete: i % 3 === 0, // Parts 3, 6, 9, 12, 15, 18 have fitment_complete = true
      status: 'published',
      photos: [{ url: `https://example.com/photos/part-${i}.jpg` }],
    })

    seedData.parts.push(partDoc)

    // Create Alias for part
    const aliasNum = `AL-${partNumber}`
    await findOrCreate(payload, 'part_number_aliases', { number: { equals: aliasNum } }, {
      part: partDoc.id,
      number: aliasNum,
      type: 'OEM',
    })

    // Also create an aftermarket alias
    const aftermarketAlias = `AM-${partNumber.replace('04465', '12345')}`
    await findOrCreate(payload, 'part_number_aliases', { number: { equals: aftermarketAlias } }, {
      part: partDoc.id,
      number: aftermarketAlias,
      type: 'aftermarket',
    })

    // Create Fitment rows
    // Each part gets fitment for 1-3 vehicles
    const numFitments = i <= 10 ? 1 : 2 // First 10 parts get 1 fitment, rest get 2
    for (let j = 0; j < numFitments; j++) {
      const vehicleIndex = (i - 1 + j) % seedData.vehicles.length
      const targetVehicle = seedData.vehicles[vehicleIndex]

      // Check if fitment already exists
      const existingFitment = await payload.find({
        collection: 'fitment',
        where: {
          and: [
            { part: { equals: partDoc.id } },
            { vehicle: { equals: targetVehicle.id } },
          ],
        },
        limit: 1,
      })

      if (existingFitment.docs.length === 0) {
        // Determine verification status:
        // - i % 2 === 0: verified (even parts)
        // - i % 2 === 1: unverified (odd parts)
        // For part 1: create verified fitment with checker (different from creator)
        // For part 2: create unverified fitment
        // For part 3: has fitment_complete=true but only 1 vehicle, so other vehicles show "Does not fit"
        const isVerifiedRow = i % 2 === 0

        const fitmentData: any = {
          part: partDoc.id,
          vehicle: targetVehicle.id,
          position_note: i % 2 === 0 ? 'Direct OEM replacement position' : 'Aftermarket compatible position',
          verified: isVerifiedRow,
          source: 'Sample Manufacturer Catalog',
          createdBy: seedData.dataEntryUser.id, // Created by data entry
        }

        if (isVerifiedRow) {
          fitmentData.verified_by = seedData.checkerUser.id
          fitmentData.verified_at = new Date().toISOString()
        }

        await payload.create({
          collection: 'fitment',
          data: fitmentData,
        })

        // Track vehicles with fitment for part 1 (for fitment_complete test)
        if (i === 1) {
          vehiclesWithFitmentForPart1.push(targetVehicle.id)
        }
      }
    }
  }

  // 8. Create additional fitment for part 3 (fitment_complete=true) to demonstrate "Does not fit" for other vehicles
  console.log('Creating additional fitment for fitment_complete test...')
  const part3 = seedData.parts.find(p => p.sku === 'HM-PART-1003')
  if (part3) {
    // Part 3 has fitment_complete=true, but we only created 1 fitment row above.
    // Other vehicles should show "Does not fit" - this is the expected behavior.
    // No need to create more fitment rows; the test is that vehicles without rows show "Does not fit"
  }

  // 9. Create a sample customer with address and garage vehicle
  console.log('Creating sample customer data...')
  const sampleCustomer = await findOrCreate(payload, 'customers', { phone: { equals: '+923001234567' } }, {
    name: 'Sample Customer',
    phone: '+923001234567',
    whatsapp_opt_in: true,
    type: 'retail',
  })

  await findOrCreate(payload, 'addresses', { customer: { equals: sampleCustomer.id }, city: { equals: 'Karachi' } }, {
    customer: sampleCustomer.id,
    city: 'Karachi',
    address: 'House 123, Street 45, Gulshan-e-Iqbal',
    landmark: 'Near Gulshan Chowrangi',
  })

  await findOrCreate(payload, 'garage_vehicles', { customer: { equals: sampleCustomer.id }, vehicle: { equals: seedData.vehicles[0].id } }, {
    customer: sampleCustomer.id,
    vehicle: seedData.vehicles[0].id,
    nickname: 'My Corolla',
  })

  // 10. Create a sample order
  console.log('Creating sample order...')
  const sampleOrder = await findOrCreate(payload, 'orders', { number: { equals: 'ORD-2024-001' } }, {
    number: 'ORD-2024-001',
    customer: sampleCustomer.id,
    vehicle: seedData.vehicles[0].id,
    status: 'confirmed',
    payment_method: 'cod',
    payment_status: 'pending',
    totals: 8500,
    advance_required: 0,
    advance_paid: 0,
    items: [
      {
        part: seedData.parts[0].id,
        quantity: 1,
        price: seedData.parts[0].price_pkr,
        fit_status_at_order: 'fits',
      },
      {
        part: seedData.parts[1].id,
        quantity: 1,
        price: seedData.parts[1].price_pkr,
        fit_status_at_order: 'confirm_whatsapp',
      },
    ],
  })

  // 11. Create sample payment
  await findOrCreate(payload, 'payments', { order: { equals: sampleOrder.id }, reference: { equals: 'PAY-001' } }, {
    order: sampleOrder.id,
    method: 'cod',
    amount: 8500,
    status: 'pending',
    reference: 'PAY-001',
  })

  // 12. Create sample shipment
  await findOrCreate(payload, 'shipments', { tracking_number: { equals: 'TRK-2024-001' } }, {
    order: sampleOrder.id,
    courier: 'TCS',
    tracking_number: 'TRK-2024-001',
    status: 'dispatched',
  })

  // 13. Create sample part request
  await findOrCreate(payload, 'part_requests', { phone: { equals: '+923001234567' }, car: { equals: 'Toyota Corolla 2018 1.6 Petrol' } }, {
    name: 'Ahmed Khan',
    phone: '+923001234567',
    car: 'Toyota Corolla 2018 1.6 Petrol',
    photo: 'https://example.com/part-request-photo.jpg',
    status: 'pending',
    notes: 'Customer needs front brake pads urgently',
  })

  // 14. Create sample search log
  await findOrCreate(payload, 'search_logs', { query: { equals: 'brake pads corolla' }, created_at: { equals: new Date().toISOString().split('T')[0] } }, {
    query: 'brake pads corolla',
    result_count: 5,
    vehicle: seedData.vehicles[0].id,
    created_at: new Date().toISOString(),
  })

  // 15. Create sample import job
  await findOrCreate(payload, 'import_jobs', { file: { equals: 'sample-parts-import.csv' }, createdBy: { equals: seedData.adminUser.id } }, {
    file: 'sample-parts-import.csv',
    fileType: 'parts',
    status: 'completed',
    dryRun: false,
    rows_imported: 20,
    rows_failed: 0,
    total_rows: 20,
    error_report: '{}',
    createdBy: seedData.adminUser.id,
  })

  console.log('Seeding completed successfully!')
  console.log(`
Summary:
- 3 Makes: ${Object.keys(seedData.makes).join(', ')}
- 6 Models: ${Object.keys(seedData.models).join(', ')}
- ${seedData.vehicles.length} Vehicles
- ${Object.keys(seedData.categories).length} Categories
- ${Object.keys(seedData.brands).length} Brands
- ${seedData.parts.length} Parts with aliases and fitment
- 1 Sample Customer with address and garage vehicle
- 1 Sample Order with items, payment, and shipment
- 1 Sample Part Request
- 1 Sample Search Log
- 1 Sample Import Job
- Staff users: admin, checker, data_entry
  `)

  process.exit(0)
}

seed().catch((err) => {
  console.error('Seeding failed:', err)
  process.exit(1)
})