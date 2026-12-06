import React from 'react'
import { ProductFrame } from './ProductFrame'
import { Banner } from '@/components/ui/Banner'
import { Button } from '@/components/ui/Button'
import { Card } from '@/components/ui/Card'
import { PartCard } from '@/components/ui/PartCard'

const WhatsAppIcon = () => (
  <svg className="w-5 h-5 fill-current" viewBox="0 0 24 24">
    <path d="M.057 24l1.687-6.163c-1.041-1.804-1.588-3.849-1.587-5.946.003-6.556 5.338-11.891 11.893-11.891 3.181.001 6.167 1.24 8.413 3.488 2.245 2.248 3.481 5.236 3.48 8.414-.003 6.557-5.338 11.892-11.893 11.892-1.99-.001-3.951-.5-5.688-1.448l-6.305 1.654zm6.597-3.807c1.676.995 3.276 1.591 5.392 1.592 5.448 0 9.886-4.434 9.889-9.885.002-5.462-4.415-9.89-9.881-9.892-5.452 0-9.887 4.434-9.889 9.884-.001 2.225.651 3.891 1.746 5.634l-.999 3.648 3.742-.981zm11.387-5.464c-.074-.124-.272-.198-.57-.347-.297-.149-1.758-.868-2.031-.967-.272-.099-.47-.149-.669.149-.198.297-.768.967-.941 1.165-.173.198-.347.223-.644.074-.297-.149-1.255-.462-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.297-.347.446-.521.151-.172.2-.296.3-.495.099-.198.05-.372-.025-.521-.075-.148-.669-1.611-.916-2.206-.242-.579-.487-.501-.669-.51l-.57-.01c-.198 0-.52.074-.792.372s-1.04 1.016-1.04 2.479 1.065 2.876 1.213 3.074c.149.198 2.095 3.2 5.076 4.487.709.306 1.263.489 1.694.626.712.226 1.36.194 1.872.118.571-.085 1.758-.719 2.006-1.413.248-.695.248-1.29.173-1.414z" />
  </svg>
)

export const Frame2DoesNotFit: React.FC = () => {
  return (
    <ProductFrame
      fitBanner={
        <Banner
          status="nofit"
          title="Does not fit your Toyota Corolla 2018"
          description="This part is made for the front axle of other models."
        />
      }
      stickyBarLeft={
        <Button
          variant="whatsapp"
          className="flex-1 h-12"
          onClick={() => window.open('https://wa.me/923001234567', '_blank')}
        >
          <WhatsAppIcon />
          <span>WhatsApp</span>
        </Button>
      }
      stickyBarRight={
        <Button variant="primary" className="flex-1 h-12">
          See parts that fit
        </Button>
      }
      extraContent={
        <Card>
          <h3 className="font-barlow text-lg font-bold uppercase tracking-wide text-ink-navy mb-3">
            Parts that fit your car
          </h3>
          <div className="flex flex-col gap-3">
            <PartCard
              status="fits"
              title="Front Brake Pad Set - Ceramic"
              origin="Japan"
              condition="Premium"
              price={7200}
              stock="In stock"
            />
            <PartCard
              status="fits"
              title="Front Brake Pad Set - Semi-Metallic"
              origin="Germany"
              condition="Standard"
              price={5400}
              stock="In stock"
            />
          </div>
        </Card>
      }
    />
  )
}