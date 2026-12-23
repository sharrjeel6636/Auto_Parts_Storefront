import { readdirSync, readFileSync } from 'node:fs'
import path from 'node:path'
import postcss from 'postcss'
import tailwindcss from 'tailwindcss'
import { beforeAll, describe, expect, it } from 'vitest'
import tailwindConfig from '../../tailwind.config'
import { getFitmentStatus, Vehicle } from '../../src/lib/fitment'

const vehicle: Vehicle = { id: 'veh-1', make: 'Toyota', model: 'Corolla', year: 2020, engine: '1.8L' }

const engineColorClasses = [
  getFitmentStatus(null, { fitmentComplete: true }),
  getFitmentStatus(vehicle, { fitmentComplete: true, verifiedVehicleIds: ['veh-1'] }),
  getFitmentStatus(vehicle, { fitmentComplete: true }),
  getFitmentStatus(vehicle, { fitmentComplete: false }),
].map((result) => result.colorClass)

/** Every colorClass string literal written anywhere in src. */
const sourceColorClasses = readdirSync('src', { recursive: true, encoding: 'utf8' })
  .filter((file) => /\.tsx?$/.test(file))
  .flatMap((file) => {
    const source = readFileSync(path.join('src', file), 'utf8')
    return Array.from(source.matchAll(/colorClass:\s*(['"`])(.*?)\1/g), (match) => match[2])
  })

const classNames = Array.from(
  new Set([...engineColorClasses, ...sourceColorClasses].flatMap((value) => value.split(/\s+/)))
)

describe('Fit status colour classes', () => {
  const generated = new Set<string>()

  beforeAll(async () => {
    // Uses the real config, so a class also fails if its file is missing from "content".
    const result = await postcss([tailwindcss(tailwindConfig)]).process('@tailwind utilities', { from: undefined })
    result.root.walkRules((rule) => {
      generated.add(rule.selector.replace(/^\./, '').replace(/\\/g, ''))
    })
  }, 30_000)

  it('collects the classes of all four fit states', () => {
    expect(new Set(engineColorClasses).size).toBe(4)
    expect(sourceColorClasses.length).toBeGreaterThanOrEqual(4)
  })

  it.each(classNames)('%s exists in the Tailwind theme', (className) => {
    expect(generated.has(className)).toBe(true)
  })
})
