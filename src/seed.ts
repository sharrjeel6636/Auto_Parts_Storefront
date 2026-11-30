/* eslint-disable @typescript-eslint/no-explicit-any */
import { getPayload } from 'payload'
import config from './payload.config'

async function seed() {
  console.log('Starting database seeding (sample data)...')
  const payload = await getPayload({ config })

  // 1. Create staff users for testing roles (Admin, Checker, Data Entry)
  let adminUser: Record<string, unknown> | undefined
  let checkerUser: Record<string, unknown> | undefined
  try {
    const existingAdmin = await payload.find({
      collection: 'users',
      where: { email: { equals: 'admin@hmtraders.pk' } },
    })
    if (existingAdmin.docs.length > 0) {
      adminUser = existingAdmin.docs[0] as Record<string, unknown>
    } else {
      adminUser = await payload.create({
        collection: 'users',
        data: {
          email: 'admin@hmtraders.pk',
          password: 'Password123!',
          name: 'Sample Admin',
          role: 'admin',
        },
      })
    }

    const existingChecker = await payload.find({
      collection: 'users',
      where: { email: { equals: 'checker@hmtraders.pk' } },
    })
    if (existingChecker.docs.length > 0) {
      checkerUser = existingChecker.docs[0] as Record<string, unknown>
    } else {
      checkerUser = await payload.create({
        collection: 'users',
        data: {
          email: 'checker@hmtraders.pk',
          password: 'Password123!',
          name: 'Sample Checker',
          role: 'checker',
        },
      })
    }
  } catch (err) {
    console.log('User seeding note:', err)
  }

  // 2. 3 Makes
  const makesData = [
    { name: 'Toyota', slug: 'toyota' },
    { name: 'Honda', slug: 'honda' },
    { name: 'Suzuki', slug: 'suzuki' },
  ]
  const makes: Record<string, Record<string, unknown>> = {}
  for (const m of makesData) {
    const existing = await payload.find({
      collection: 'vehicle_makes',
      where: { slug: { equals: m.slug } },
    })
    if (existing.docs.length > 0) {
      makes[m.slug] = existing.docs[0] as Record<string, unknown>
    } else {
      makes[m.slug] = await payload.create({
        collection: 'vehicle_makes',
        data: m,
      })
    }
  }

  // 3. 6 Models
  const modelsData = [
    { name: 'Corolla', slug: 'corolla', make: makes['toyota'].id },
    { name: 'Hilux', slug: 'hilux', make: makes['toyota'].id },
    { name: 'Civic', slug: 'civic', make: makes['honda'].id },
    { name: 'City', slug: 'city', make: makes['honda'].id },
    { name: 'Swift', slug: 'swift', make: makes['suzuki'].id },
    { name: 'Cultus', slug: 'cultus', make: makes['suzuki'].id },
  ]
  const models: Record<string, Record<string, unknown>> = {}
  for (const mod of modelsData) {
    const existing = await payload.find({
      collection: 'vehicle_models',
      where: { slug: { equals: mod.slug } },
    })
    if (existing.docs.length > 0) {
      models[mod.slug] = existing.docs[0] as Record<string, unknown>
    } else {
      models[mod.slug] = await payload.create({
        collection: 'vehicle_models',
        data: mod,
      })
    }
  }

  // 4. ~10 Vehicles (Buyable configurations)
  const vehiclesData = [
    { model: models['corolla'].id, year_from: 2014, year_to: 2019, engine: '1.6L', fuel: 'petrol', display_name: 'Toyota Corolla 2014-2019 1.6 Petrol' },
    { model: models['corolla'].id, year_from: 2014, year_to: 2019, engine: '1.8L', fuel: 'petrol', display_name: 'Toyota Corolla 2014-2019 1.8 Petrol' },
    { model: models['corolla'].id, year_from: 2020, year_to: 2024, engine: '1.6L', fuel: 'petrol', display_name: 'Toyota Corolla 2020-2024 1.6 Petrol' },
    { model: models['hilux'].id, year_from: 2016, year_to: 2023, engine: '2.8L', fuel: 'diesel', display_name: 'Toyota Hilux 2016-2023 2.8 Diesel' },
    { model: models['civic'].id, year_from: 2016, year_to: 2021, engine: '1.8L', fuel: 'petrol', display_name: 'Honda Civic 2016-2021 1.8 Petrol' },
    { model: models['civic'].id, year_from: 2022, year_to: 2024, engine: '1.5T', fuel: 'petrol', display_name: 'Honda Civic 2022-2024 1.5 Turbo Petrol' },
    { model: models['city'].id, year_from: 2009, year_to: 2021, engine: '1.3L', fuel: 'petrol', display_name: 'Honda City 2009-2021 1.3 Petrol' },
    { model: models['city'].id, year_from: 2021, year_to: 2024, engine: '1.2L', fuel: 'petrol', display_name: 'Honda City 2021-2024 1.2 Petrol' },
    { model: models['swift'].id, year_from: 2010, year_to: 2021, engine: '1.3L', fuel: 'petrol', display_name: 'Suzuki Swift 2010-2021 1.3 Petrol' },
    { model: models['cultus'].id, year_from: 2017, year_to: 2024, engine: '1.0L', fuel: 'petrol', display_name: 'Suzuki Cultus 2017-2024 1.0 Petrol' },
  ]
  const vehicles: Record<string, unknown>[] = []
  for (const v of vehiclesData) {
    const existing = await payload.find({
      collection: 'vehicles',
      where: { display_name: { equals: v.display_name } },
    })
    if (existing.docs.length > 0) {
      vehicles.push(existing.docs[0] as Record<string, unknown>)
    } else {
      const created = await payload.create({
        collection: 'vehicles',
        data: v as any,
      })
      vehicles.push(created as Record<string, unknown>)
    }
  }

  // 5. 12 Top-level Categories (Figma node 2:2 tiles)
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
  const categories: Record<string, Record<string, unknown>> = {}
  for (const cat of categoriesData) {
    const existing = await payload.find({
      collection: 'categories',
      where: { slug: { equals: cat.slug } },
    })
    if (existing.docs.length > 0) {
      categories[cat.slug] = existing.docs[0] as Record<string, unknown>
    } else {
      categories[cat.slug] = await payload.create({
        collection: 'categories',
        data: cat as any,
      })
    }
  }

  // 6. 3 Brands (with Genuine / OEM flag)
  const brandsData = [
    { name: 'Toyota Genuine (OEM)', origin_country: 'Japan', is_genuine: true },
    { name: 'Denso', origin_country: 'Japan', is_genuine: true },
    { name: 'AISIN', origin_country: 'Japan', is_genuine: false },
  ]
  const brands: Record<string, Record<string, unknown>> = {}
  for (const b of brandsData) {
    const existing = await payload.find({
      collection: 'brands',
      where: { name: { equals: b.name } },
    })
    if (existing.docs.length > 0) {
      brands[b.name] = existing.docs[0] as Record<string, unknown>
    } else {
      brands[b.name] = await payload.create({
        collection: 'brands',
        data: b as any,
      })
    }
  }

  // 7. 20 Sample Parts with aliases and fitment
  const categoryKeys = Object.keys(categories)
  const brandKeys = Object.keys(brands)

  for (let i = 1; i <= 20; i++) {
    const sku = `HM-PART-${1000 + i}`
    const partNumber = `04465-${2000 + i}`
    const title = `Sample Auto Part ${i} (Corolla/Civic Compatible)`
    const catKey = categoryKeys[(i - 1) % categoryKeys.length]
    const brandKey = brandKeys[(i - 1) % brandKeys.length]

    let partDoc: Record<string, unknown>
    const existingPart = await payload.find({
      collection: 'parts',
      where: { sku: { equals: sku } },
    })

    if (existingPart.docs.length > 0) {
      partDoc = existingPart.docs[0] as Record<string, unknown>
    } else {
      partDoc = await payload.create({
        collection: 'parts',
        data: {
          sku,
          part_number: partNumber,
          title,
          keywords_en: `sample part brake filter oil engine ${i}`,
          keywords_ur: `نمونه پرز آٹو پارٹ ${i}`,
          category: categories[catKey].id,
          brand: brands[brandKey].id,
          origin: 'Japan',
          condition: 'new',
          position: i % 2 === 0 ? 'Front' : 'Rear',
          pieces_per_set: 1,
          specs: 'Sample OEM specification grade A test item.',
          warranty_months: 6,
          price_pkr: 3500 + i * 250,
          cost: 2500 + i * 200,
          stock: 15 + i,
          reorder_level: 5,
          weight_kg: 1.2,
          is_heavy: i % 5 === 0,
          fitment_complete: i % 3 === 0,
          status: 'published',
          photos: [{ url: `https://example.com/photos/part-${i}.jpg` }],
        } as any,
      }) as Record<string, unknown>
    }

    // Create Alias for part
    const aliasNum = `AL-${partNumber}`
    const existingAlias = await payload.find({
      collection: 'part_number_aliases',
      where: { number: { equals: aliasNum } },
    })
    if (existingAlias.docs.length === 0) {
      await payload.create({
        collection: 'part_number_aliases',
        data: {
          part: partDoc.id,
          number: aliasNum,
          type: 'OEM',
        } as any,
      })
    }

    // Create Fitment rows (at least one verified, one unverified)
    const targetVehicle = vehicles[(i - 1) % vehicles.length]
    const existingFitment = await payload.find({
      collection: 'fitment',
      where: {
        and: [
          { part: { equals: partDoc.id } },
          { vehicle: { equals: targetVehicle.id } },
        ],
      },
    })

    if (existingFitment.docs.length === 0) {
      const isVerifiedRow = i % 2 === 0
      await payload.create({
        collection: 'fitment',
        data: {
          part: partDoc.id,
          vehicle: targetVehicle.id,
          position_note: 'Direct OEM replacement position',
          verified: isVerifiedRow,
          verified_by: isVerifiedRow && checkerUser ? checkerUser.id : undefined,
          verified_at: isVerifiedRow ? new Date().toISOString() : undefined,
          source: 'Sample Manufacturer Catalog',
          createdBy: adminUser ? adminUser.id : undefined,
        } as any,
      })
    }
  }

  console.log('Seeding completed successfully!')
  process.exit(0)
}

seed().catch((err) => {
  console.error('Seeding failed:', err)
  process.exit(1)
})
