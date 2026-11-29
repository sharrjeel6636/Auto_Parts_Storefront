import React from 'react'

export type StockStatus = 'in_stock' | 'out_of_stock' | 'low_stock'

export interface StockLabelProps {
  status: StockStatus
  label?: string
  className?: string
}

export const StockLabel: React.FC<StockLabelProps> = ({
  status,
  label,
  className = '',
}) => {
  const configs = {
    in_stock: {
      defaultLabel: 'In Stock',
      styles: 'text-status-fits',
    },
    low_stock: {
      defaultLabel: 'Low Stock',
      styles: 'text-status-confirm',
    },
    out_of_stock: {
      defaultLabel: 'Out of Stock',
      styles: 'text-status-nofit',
    },
  }

  const config = configs[status] || configs.in_stock

  return (
    <span className={`inline-flex items-center gap-1.5 text-xs font-medium select-none ${config.styles} ${className}`}>
      <span className="w-2 h-2 rounded-full bg-current inline-block" />
      <span>{label || config.defaultLabel}</span>
    </span>
  )
}
