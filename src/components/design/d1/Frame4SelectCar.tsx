import React from 'react'
import { ProductFrame } from './ProductFrame'
import { Banner } from '@/components/ui/Banner'

export const Frame4SelectCar: React.FC = () => {
  return (
    <ProductFrame
      fitBanner={
        <Banner
          status="select_car"
          title="Select your car to check fit"
          actionButton={{
            label: 'Choose car',
            onClick: () => {},
            variant: 'outline',
          }}
        />
      }
    />
  )
}