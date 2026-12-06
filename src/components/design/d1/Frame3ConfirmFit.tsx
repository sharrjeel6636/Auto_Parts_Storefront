import React from 'react'
import { ProductFrame } from './ProductFrame'
import { Banner } from '@/components/ui/Banner'
import { Button } from '@/components/ui/Button'

export const Frame3ConfirmFit: React.FC = () => {
  return (
    <ProductFrame
      fitBanner={
        <Banner
          status="confirm"
          title="Confirm fit on WhatsApp"
          description="We have not verified this part for your car yet. Ask us and we will confirm before packing."
        />
      }
      stickyBarLeft={
        <Button
          variant="whatsapp"
          className="flex-1 h-12"
          onClick={() => window.open('https://wa.me/923001234567', '_blank')}
        >
          Ask on WhatsApp
        </Button>
      }
      stickyBarRight={
        <div className="flex flex-col items-center gap-1">
          <Button
            variant="secondary"
            className="h-12 w-full"
          >
            Add to cart
          </Button>
          <span className="text-xs text-text-secondary text-center">Fit not confirmed</span>
        </div>
      }
    />
  )
}