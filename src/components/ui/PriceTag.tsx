import React from 'react'

export interface PriceTagProps {
  price: number
  originalPrice?: number
  className?: string
  size?: 'sm' | 'md' | 'lg'
}

export const PriceTag: React.FC<PriceTagProps> = ({
  price,
  originalPrice,
  className = '',
  size = 'md',
}) => {
  const formatRs = (val: number) => `Rs. ${val.toLocaleString('en-PK')}`

  const sizeStyles = {
    sm: 'text-lg',
    md: 'text-2xl',
    lg: 'text-[36px]',
  }

  return (
    <div className={`flex items-baseline gap-2 select-none ${className}`}>
      <span className={`font-barlow font-bold text-ink-navy ${sizeStyles[size]}`}>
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
