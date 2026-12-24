import React from 'react'
import Link from 'next/link'
import { BottomNav } from '@/components/BottomNav'
import { FilterSidebar } from '@/components/FilterSidebar'
import { Header } from '@/components/ui/Header'
import { PageContainer } from '@/components/ui/PageContainer'
import { PartCard } from '@/components/ui/PartCard'
import en from '@/i18n/en.json'

export default async function SearchPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string; category?: string; minPrice?: string; maxPrice?: string }>
}) {
  const { q, category, minPrice, maxPrice } = await searchParams
  const query = q || category || ''

  const sampleParts = [
    {
      id: 'part-1',
      name: 'Front Brake Pads Ceramic',
      partNumber: '04465-02220',
      price: 8500,
      fitmentComplete: true,
      verifiedVehicleIds: ['veh-1'],
    },
    {
      id: 'part-2',
      name: 'Oil Filter OEM',
      partNumber: '90915-YZZE1',
      price: 1800,
      fitmentComplete: true,
      verifiedVehicleIds: ['veh-1', 'veh-2', 'veh-4'],
    },
    {
      id: 'part-3',
      name: 'Heavy Duty Clutch Kit',
      partNumber: '31210-0K050',
      price: 35000,
      fitmentComplete: false,
      verifiedVehicleIds: [],
    },
  ]

  const min = Number(minPrice) || 0
  const max = Number(maxPrice) || Infinity
  const parts = sampleParts.filter((part) => part.price >= min && part.price <= max)

  return (
    <div className="flex flex-col min-h-screen md:min-h-0">
      <Header tone="navy" title="Parts Search" backHref="/" backLabel="Back" />

      <main className="flex-1">
        <PageContainer className="p-4 md:py-6 lg:grid lg:grid-cols-4 lg:gap-6">
          <FilterSidebar query={q} category={category} minPrice={minPrice} maxPrice={maxPrice} />

          <div className="flex flex-col gap-4 lg:col-span-3">
            <div className="text-xs md:text-sm text-text-secondary">
              Showing results for: <span className="font-bold text-ink-navy">&quot;{query || 'All Parts'}&quot;</span>
            </div>

            {parts.length === 0 ? (
              <p className="text-sm text-text-secondary">
                {en.noPartsInRange}{' '}
                <Link href="/search" className="inline-flex min-h-[44px] items-center font-bold text-accent-orange hover:underline">
                  {en.removeFilters}
                </Link>
              </p>
            ) : (
              <div className="grid grid-cols-1 gap-3 md:grid-cols-2 md:gap-4 lg:grid-cols-3">
                {parts.map((part) => (
                  <PartCard
                    key={part.id}
                    id={part.id}
                    name={part.name}
                    partNumber={part.partNumber}
                    price={part.price}
                    fitResult={{
                      status: 'confirm_whatsapp',
                      label: 'Confirm fit on WhatsApp',
                      colorClass: 'bg-amber-50 text-amber-700 border border-amber-300',
                    }}
                  />
                ))}
              </div>
            )}
          </div>
        </PageContainer>
      </main>

      <BottomNav />
    </div>
  )
}
