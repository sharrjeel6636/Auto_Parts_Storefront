'use client'

import React, { use } from 'react'
import { notFound } from 'next/navigation'
import { BottomNav } from '@/components/ui/BottomNav'
import { BottomSheet } from '@/components/ui/BottomSheet'
import { Footer } from '@/components/ui/Footer'
import { Header } from '@/components/ui/Header'
import { PartCard } from '@/components/ui/PartCard'
import { StickyActionBar } from '@/components/ui/StickyActionBar'
import { TopBar } from '@/components/ui/TopBar'
import { YourCarBar } from '@/components/ui/YourCarBar'
import { getFitmentStatus } from '@/lib/fitment'

const confirmFit = getFitmentStatus(
  { id: 'veh-1', make: 'Toyota', model: 'Corolla', year: 2020, engine: '1.6L' },
  { fitmentComplete: false }
)

const previews: Record<string, React.ReactNode> = {
  header: (
    <>
      <TopBar cartCount={1} showCarBar={false} />
      <Header tone="navy" title="Parts Search" backHref="/search" backLabel="Back" />
    </>
  ),
  'bottom-nav': <BottomNav />,
  'sticky-action-bar': <StickyActionBar price={4500} />,
  'your-car-bar': (
    <div className="flex flex-col gap-4 p-4">
      <YourCarBar />
      <YourCarBar vehicleName="Toyota Corolla GLi 2020" />
    </div>
  ),
  'bottom-sheet': (
    <BottomSheet isOpen onClose={() => {}} title="Select Vehicle">
      <p className="text-sm text-text-secondary">Choose your car to verify fitment.</p>
    </BottomSheet>
  ),
  'part-card': (
    <div className="grid grid-cols-1 gap-3 p-4 md:grid-cols-2 lg:grid-cols-3">
      {['Front Brake Pads Ceramic', 'Oil Filter OEM', 'Heavy Duty Clutch Kit'].map((name) => (
        <PartCard key={name} id="part-1" name={name} partNumber="04465-02220" price={8500} fitResult={confirmFit} />
      ))}
    </div>
  ),
  footer: <Footer />,
}

/** One component alone, so /dev/components can frame it at each screen size. */
export default function ComponentPreviewPage({ params }: { params: Promise<{ component: string }> }) {
  const { component } = use(params)
  if (process.env.NODE_ENV === 'production' || !Object.hasOwn(previews, component)) {
    notFound()
  }

  return <div className="min-h-screen bg-surface-paper">{previews[component]}</div>
}
