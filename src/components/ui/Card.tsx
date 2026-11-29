import React from 'react'

export interface CardProps extends React.HTMLAttributes<HTMLDivElement> {
  children: React.ReactNode
  variant?: 'white' | 'paper'
  padding?: string
}

export const Card: React.FC<CardProps> = ({
  children,
  variant = 'white',
  padding = 'p-4',
  className = '',
  ...props
}) => {
  const bgStyles = variant === 'white' ? 'bg-surface-white' : 'bg-surface-paper'

  return (
    <div
      className={`rounded-card border border-line-default ${bgStyles} ${padding} shadow-sm ${className}`}
      {...props}
    >
      {children}
    </div>
  )
}
