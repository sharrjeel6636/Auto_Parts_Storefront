import React from 'react'
import Link from 'next/link'

export function BottomNav() {
  return (
    <nav data-bottom-nav aria-label="Bottom Navigation" className="fixed bottom-0 left-0 right-0 bg-surface-white border-t border-line-default shadow-lg z-50 md:hidden">
      <div className="grid grid-cols-5 h-16 items-center px-2">
        <Link href="/" className="flex flex-col items-center justify-center text-text-secondary hover:text-accent-orange transition-colors min-h-[44px]">
          <span className="text-xs font-sans font-medium">Home</span>
        </Link>
        <Link href="/categories" className="flex flex-col items-center justify-center text-text-secondary hover:text-accent-orange transition-colors min-h-[44px]">
          <span className="text-xs font-sans font-medium">Categories</span>
        </Link>
        <Link href="/garage" className="flex flex-col items-center justify-center text-text-secondary hover:text-accent-orange transition-colors min-h-[44px]">
          <span className="text-xs font-sans font-medium">My Garage</span>
        </Link>
        <Link href="/cart" className="flex flex-col items-center justify-center text-text-secondary hover:text-accent-orange transition-colors min-h-[44px]">
          <span className="text-xs font-sans font-medium">Cart</span>
        </Link>
        <Link href="/admin" className="flex flex-col items-center justify-center text-text-secondary hover:text-accent-orange transition-colors min-h-[44px]">
          <span className="text-xs font-sans font-medium">Account</span>
        </Link>
      </div>
    </nav>
  )
}
