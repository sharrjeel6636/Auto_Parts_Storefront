import React, { useState } from 'react'
import { ProductFrame } from './ProductFrame'
import { Banner } from '@/components/ui/Banner'
import { BottomSheet } from '@/components/ui/BottomSheet'
import { Field } from '@/components/ui/Field'
import { Button } from '@/components/ui/Button'

const makes = [
  { label: 'Select Make', value: '' },
  { label: 'Toyota', value: 'toyota' },
  { label: 'Honda', value: 'honda' },
  { label: 'Suzuki', value: 'suzuki' },
  { label: 'Hyundai', value: 'hyundai' },
  { label: 'Kia', value: 'kia' },
]

const models = [
  { label: 'Select Model', value: '' },
  { label: 'Corolla', value: 'corolla' },
  { label: 'Camry', value: 'camry' },
  { label: 'Yaris', value: 'yaris' },
  { label: 'Hilux', value: 'hilux' },
]

const years = [
  { label: 'Select Year', value: '' },
  { label: '2024', value: '2024' },
  { label: '2023', value: '2023' },
  { label: '2022', value: '2022' },
  { label: '2021', value: '2021' },
  { label: '2020', value: '2020' },
  { label: '2019', value: '2019' },
  { label: '2018', value: '2018' },
  { label: '2017', value: '2017' },
]

const engines = [
  { label: 'Select Engine', value: '' },
  { label: '1.6L', value: '1.6' },
  { label: '1.8L', value: '1.8' },
  { label: '2.0L', value: '2.0' },
  { label: '2.4L', value: '2.4' },
]

export const Frame5SelectCarSheet: React.FC = () => {
  const [sheetOpen, setSheetOpen] = useState(true)
  const [make, setMake] = useState('')
  const [model, setModel] = useState('')
  const [year, setYear] = useState('')
  const [engine, setEngine] = useState('')
  const [saveToGarage, setSaveToGarage] = useState(true)

  const allSelected = make && model && year && engine

  return (
    <div className="relative w-[390px] bg-surface-white min-h-screen flex flex-col">
      <ProductFrame
        fitBanner={
          <Banner
            status="select_car"
            title="Select your car to check fit"
            actionButton={{
              label: 'Choose car',
              onClick: () => setSheetOpen(true),
              variant: 'outline',
            }}
          />
        }
      />
      <BottomSheet
        isOpen={sheetOpen}
        onClose={() => setSheetOpen(false)}
        title="Select your car"
        className="max-h-[90vh]"
      >
        <div className="flex flex-col gap-4 pb-8">
          <Field
            label="Make"
            as="select"
            options={makes}
            value={make}
            onChange={(e) => {
              setMake(e.target.value)
              if (!e.target.value) setModel('')
            }}
          />
          <Field
            label="Model"
            as="select"
            options={models}
            value={model}
            onChange={(e) => {
              setModel(e.target.value)
              if (!e.target.value) setYear('')
            }}
            disabled={!make}
          />
          <Field
            label="Year"
            as="select"
            options={years}
            value={year}
            onChange={(e) => {
              setYear(e.target.value)
              if (!e.target.value) setEngine('')
            }}
            disabled={!model}
          />
          <Field
            label="Engine"
            as="select"
            options={engines}
            value={engine}
            onChange={(e) => setEngine(e.target.value)}
            disabled={!year}
          />
          <label className="flex items-center justify-between py-2">
            <span className="text-sm font-medium text-ink-navy">Save to My Garage</span>
            <input
              type="checkbox"
              checked={saveToGarage}
              onChange={(e) => setSaveToGarage(e.target.checked)}
              className="w-5 h-5 text-accent-orange border-line-default rounded focus:ring-accent-orange cursor-pointer"
            />
          </label>
          <Button
            variant="primary"
            className="w-full h-12 mt-2"
            disabled={!allSelected}
            onClick={() => {}}
          >
            Show parts
          </Button>
        </div>
      </BottomSheet>
    </div>
  )
}