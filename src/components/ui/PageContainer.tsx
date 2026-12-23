import React from 'react'
import { twMerge } from 'tailwind-merge'

/** Full width on phone; from md up at most 1280 px wide, centred, with 24 px side padding. */
export function PageContainer({ className, children }: { className?: string; children: React.ReactNode }) {
  return <div className={twMerge('w-full md:max-w-screen-xl md:mx-auto md:px-6', className)}>{children}</div>
}
