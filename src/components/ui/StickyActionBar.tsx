import React from 'react'
import { Button } from './Button'

export interface StickyActionBarProps {
  price?: number
  buttonLabel?: string
  onAction?: () => void
  isLoading?: boolean
  disabled?: boolean
  className?: string
}

export const StickyActionBar: React.FC<StickyActionBarProps> = ({
  price,
  buttonLabel = 'Add to Cart',
  onAction,
  isLoading = false,
  disabled = false,
  className = '',
}) => {
  return (
    <div className={`fixed bottom-16 left-0 right-0 max-w-[390px] mx-auto bg-surface-white border-t border-line-default p-4 flex items-center justify-between gap-4 z-30 shadow-lg ${className}`}>
      {price !== undefined && (
        <div className="flex flex-col">
          <span className="text-xs text-text-secondary">Total Price</span>
          <span className="font-barlow text-xl font-bold text-ink-navy">
            Rs. {price.toLocaleString('en-PK')}
          </span>
        </div>
      )}
      <Button
        variant="primary"
        onClick={onAction}
        isLoading={isLoading}
        disabled={disabled}
        className="flex-1"
      >
        {buttonLabel}
      </Button>
    </div>
  )
}
