'use client'

import React from 'react'
import { usePathname } from 'next/navigation'
import { sampleCartCount } from '@/lib/sample-cart'
import { Footer } from './ui/Footer'
import { TopBar } from './ui/TopBar'

/** Top bar and footer around every storefront page. The /dev pages show the components on their own. */
export function SiteChrome({ children }: { children: React.ReactNode }) {
  const pathname = usePathname()
  if (pathname.startsWith('/dev')) return <>{children}</>

  return (
    // The bottom padding keeps the footer clear of a fixed bar: BottomNav on phone, StickyBar up to lg.
    <div className="flex min-h-screen flex-col bg-surface-white md:bg-surface-paper max-md:has-[[data-bottom-nav]]:pb-16 max-lg:has-[[data-sticky-bar]]:pb-20">
      <TopBar cartCount={sampleCartCount} showCarBar={pathname !== '/'} />
      <div className="flex-1">{children}</div>
      <Footer />
    </div>
  )
}
