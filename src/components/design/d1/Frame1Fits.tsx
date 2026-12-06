import React from 'react'
import { ProductFrame } from './ProductFrame'
import { Banner } from '@/components/ui/Banner'

export const Frame1Fits: React.FC = () => {
  return (
    <ProductFrame
      fitBanner={
        <Banner
          status="fits"
          title="Fits your Toyota Corolla 2018 . 1.6L"
        />
      }
    />
  )
}