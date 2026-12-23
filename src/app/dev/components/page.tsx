'use client'

import React, { useState } from 'react'
import { notFound } from 'next/navigation'
import { Button } from '@/components/ui/Button'
import { Field } from '@/components/ui/Field'
import { Chip } from '@/components/ui/Chip'
import { Card } from '@/components/ui/Card'
import { Badge } from '@/components/ui/Badge'
import { Banner } from '@/components/ui/Banner'
import { PriceTag } from '@/components/ui/PriceTag'
import { StockLabel } from '@/components/ui/StockLabel'
import { Header } from '@/components/ui/Header'
import { BottomNav } from '@/components/ui/BottomNav'
import { StickyActionBar } from '@/components/ui/StickyActionBar'
import { YourCarBar } from '@/components/ui/YourCarBar'
import { BottomSheet } from '@/components/ui/BottomSheet'
import { PageContainer } from '@/components/ui/PageContainer'

const sizes = [
  { label: 'Phone', width: 390 },
  { label: 'Tablet', width: 768 },
  { label: 'Desktop', width: 1280 },
]

const responsiveComponents = [
  { slug: 'header', name: 'Header and TopBar', note: 'Phone: page bar. From 768 px: top bar with a page title row.', height: 220 },
  { slug: 'bottom-nav', name: 'BottomNav', note: 'Phone only. Empty from 768 px.', height: 100 },
  { slug: 'sticky-action-bar', name: 'StickyActionBar', note: 'Phone and tablet. Empty from 1024 px.', height: 180 },
  { slug: 'your-car-bar', name: 'YourCarBar', note: 'A card up to 1024 px, then a slim row.', height: 200 },
  { slug: 'bottom-sheet', name: 'BottomSheet', note: 'Phone: sheet from the bottom. From 768 px: centred dialog.', height: 320 },
  { slug: 'part-card', name: 'PartCard', note: 'One, two and three columns.', height: 480 },
  { slug: 'footer', name: 'Footer', note: 'All sizes.', height: 300 },
]

export default function DevComponentsPage() {
  if (process.env.NODE_ENV === 'production') {
    notFound()
  }

  const [chipSelected, setChipSelected] = useState(false)
  const [sheetOpen, setSheetOpen] = useState(false)
  const [activeTab, setActiveTab] = useState('home')
  const [vehicle, setVehicle] = useState('Select your car')

  return (
    <div className="bg-surface-paper min-h-screen pb-32">
      <Header title="Design System Showcase" showBack onBack={() => alert('Back clicked')} />

      <PageContainer className="p-4 flex flex-col gap-6">
        {/* Typography & Colors */}
        <Card>
          <h2 className="font-barlow text-2xl font-bold uppercase tracking-wide text-ink-navy mb-2">
            Design Tokens & Typography
          </h2>
          <p className="text-sm text-text-secondary mb-4">
            Source of truth tokens & fonts (Barlow Condensed & DM Sans).
          </p>
          <div className="grid grid-cols-2 gap-2 text-xs">
            <div className="p-2 bg-ink-navy text-white rounded">ink-navy (#14213D)</div>
            <div className="p-2 bg-accent-orange text-white rounded">accent-orange (#F26B1D)</div>
            <div className="p-2 bg-surface-paper text-ink-navy border rounded">surface-paper (#F4F5F8)</div>
            <div className="p-2 bg-surface-white text-ink-navy border rounded">surface-white (#FFFFFF)</div>
            <div className="p-2 bg-status-fits text-white rounded">status-fits (#1B9A5B)</div>
            <div className="p-2 bg-status-nofit text-white rounded">status-nofit (#D64545)</div>
            <div className="p-2 bg-status-confirm text-white rounded">status-confirm (#D97706)</div>
            <div className="p-2 bg-status-confirm-light text-status-confirm border border-amber-300 rounded">confirm-light (#FFFBEB)</div>
            <div className="p-2 bg-brand-whatsapp text-white rounded">whatsapp (#25D366)</div>
            <div className="p-2 bg-line-default text-ink-navy rounded">line-default (#E2E5EC)</div>
          </div>
        </Card>

        {/* Buttons */}
        <Card>
          <h3 className="font-barlow text-lg font-bold uppercase mb-3">Buttons (48px high)</h3>
          <div className="flex flex-col gap-3">
            <Button variant="primary">Primary Orange Button</Button>
            <Button variant="secondary">Secondary Outline Button</Button>
            <Button variant="whatsapp">Confirm on WhatsApp</Button>
            <Button variant="primary" isLoading>Loading State</Button>
            <Button variant="primary" disabled>Disabled State</Button>
          </div>
        </Card>

        {/* Fields */}
        <Card>
          <h3 className="font-barlow text-lg font-bold uppercase mb-3">Fields (48px high)</h3>
          <div className="flex flex-col gap-4">
            <Field label="Part Number or Name" placeholder="e.g. Brake Pad Corolla" helperText="Enter OEM or part name" />
            <Field label="Vehicle Model" as="select" options={[
              { label: 'Select Model', value: '' },
              { label: 'Toyota Corolla 2021', value: 'corolla_2021' },
              { label: 'Honda Civic 2022', value: 'civic_2022' },
            ]} />
            <Field label="Phone Number" placeholder="+92 300 1234567" errorText="Invalid phone number format" />
          </div>
        </Card>

        {/* Chips */}
        <Card>
          <h3 className="font-barlow text-lg font-bold uppercase mb-3">Selectable Chips</h3>
          <div className="flex flex-wrap gap-2">
            <Chip label="All Parts" selected={chipSelected} onClick={() => setChipSelected(!chipSelected)} />
            <Chip label="Brakes & Suspension" />
            <Chip label="Filters & Oils" />
            <Chip label="Engine Parts" />
          </div>
        </Card>

        {/* Badges & Banners (4 fit states) */}
        <Card>
          <h3 className="font-barlow text-lg font-bold uppercase mb-3">Fitment Badges & Banners</h3>
          <div className="flex flex-col gap-3">
            <div className="flex flex-wrap gap-2">
              <Badge status="fits" />
              <Badge status="nofit" />
              <Badge status="confirm" />
              <Badge status="select_car" />
            </div>
            <div className="flex flex-col gap-2 mt-2">
              <Banner status="fits" />
              <Banner status="nofit" />
              <Banner status="confirm" />
              <Banner status="select_car" />
            </div>
          </div>
        </Card>

        {/* Price & Stock */}
        <Card>
          <h3 className="font-barlow text-lg font-bold uppercase mb-3">Price & Stock Labels</h3>
          <div className="flex flex-col gap-3">
            <PriceTag price={4500} originalPrice={5200} />
            <div className="flex gap-4">
              <StockLabel status="in_stock" />
              <StockLabel status="low_stock" />
              <StockLabel status="out_of_stock" />
            </div>
          </div>
        </Card>

        {/* Vehicle Bar & Bottom Sheet Trigger */}
        <Card>
          <h3 className="font-barlow text-lg font-bold uppercase mb-3">Vehicle Bar & Sheet</h3>
          <div className="flex flex-col gap-3">
            <YourCarBar vehicleName={vehicle} onChangeVehicle={() => setVehicle(vehicle === 'Select your car' ? 'Toyota Corolla GLi 2020' : 'Select your car')} />
            <Button variant="secondary" onClick={() => setSheetOpen(true)}>Open Bottom Sheet</Button>
          </div>
        </Card>

        {/* Each frame has its own viewport width, so the real breakpoints apply inside it */}
        {responsiveComponents.map(({ slug, name, note, height }) => (
          <Card key={slug}>
            <h3 className="font-barlow text-lg font-bold uppercase">{name}</h3>
            <p className="mb-3 text-sm text-text-secondary">{note}</p>
            <div className="flex flex-col gap-4">
              {sizes.map(({ label, width }) => (
                <div key={width}>
                  <p className="mb-1 text-sm font-medium text-ink-navy">
                    {label} ({width} px)
                  </p>
                  {/* The border is here because one on the iframe would narrow its viewport */}
                  <div className="w-fit max-w-full overflow-x-auto border border-line-default">
                    <iframe
                      src={`/dev/components/${slug}`}
                      title={`${name} at ${width} px`}
                      width={width}
                      height={height}
                      loading="lazy"
                      className="block max-w-none"
                    />
                  </div>
                </div>
              ))}
            </div>
          </Card>
        ))}
      </PageContainer>

      <BottomSheet isOpen={sheetOpen} onClose={() => setSheetOpen(false)} title="Select Vehicle">
        <div className="flex flex-col gap-3">
          <p className="text-sm text-text-secondary">Choose your car to verify instant fitment across all auto parts.</p>
          <Button variant="primary" onClick={() => { setVehicle('Toyota Corolla GLi 2020'); setSheetOpen(false); }}>
            Confirm Toyota Corolla GLi 2020
          </Button>
        </div>
      </BottomSheet>

      <StickyActionBar price={4500} buttonLabel="Add to Cart" onAction={() => alert('Added to cart')} />
      <BottomNav activeTab={activeTab} onChangeTab={setActiveTab} />
    </div>
  )
}
