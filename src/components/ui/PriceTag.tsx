import React from 'react'

export interface PriceTagProps {
  price: number
  originalPrice?: number
  className?: string
}

export const PriceTag: React.FC<PriceTagProps> = ({
  price,
  originalPrice,
  className = '',
}) => {
  const formatRs = (val: number) => `Rs. ${val.toLocaleString('en-PK')}`

  return (
    <div className={`flex items-baseline gap-2 select-none ${className}`}>
      <span className="font-barlow text-xl font-bold text-ink-navy">
        {formatRs(price)}
      </span>
      {originalPrice && originalPrice > price && (
        <span className="text-sm text-text-secondary line-through">
          {formatRs(originalPrice)}
        </span>
      )}
    </div>
  )
}
