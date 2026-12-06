import React from 'react'
import { PartCard } from '@/components/ui/PartCard'
import { Card } from '@/components/ui/Card'

export const Frame7CardStates: React.FC = () => {
  return (
    <div className="w-[390px] bg-surface-paper min-h-screen p-4 flex flex-col gap-4">
      <Card>
        <h3 className="font-barlow text-lg font-bold uppercase tracking-wide text-ink-navy mb-4">
          Parts list / Card states
        </h3>
        <div className="flex flex-col gap-3">
          {/* (a) green badge "Fits your car", Add button */}
          <PartCard
            status="fits"
            title="Front Brake Pad Set - Ceramic"
            origin="Japan"
            condition="Premium"
            price={7200}
            stock="In stock . 12 left"
          />

          {/* (b) amber badge "Confirm fit on WhatsApp", green Ask button */}
          <PartCard
            status="confirm"
            title="Front Brake Pad Set - Semi-Metallic"
            origin="Germany"
            condition="Standard"
            price={5400}
            stock="In stock . 8 left"
          />

          {/* (c) red badge "Does not fit", card dimmed to 60%, no action button */}
          <PartCard
            status="nofit"
            title="Rear Brake Pad Set - Ceramic"
            origin="Japan"
            condition="Premium"
            price={6800}
            stock="In stock . 5 left"
          />

          {/* (d) grey badge "Select your car" with "Choose car" text link */}
          <PartCard
            status="select_car"
            title="Front Brake Pad Set - Economy"
            origin="Local"
            condition="Economy"
            price={3200}
            stock="In stock . 20 left"
          />
        </div>
      </Card>
    </div>
  )
}