import React from 'react'
import Link from 'next/link'
import { BottomNav } from '@/components/BottomNav'
import { WhatsAppButton } from '@/components/WhatsAppButton'
import { getShop } from '@/lib/settings'

export default async function HomePage() {
  const shop = await getShop()

  return (
    <div className="flex flex-col min-h-screen">
      {/* Header */}
      <header className="bg-ink-navy text-white p-4 flex items-center justify-between">
        <div>
          <h1 className="font-barlow font-bold text-2xl tracking-wide">{shop.name}</h1>
          <p className="text-xs text-surface-paper opacity-80">{shop.tagline}</p>
        </div>
        <WhatsAppButton message={`Hello ${shop.name}, I need help finding an auto part.`} label="WhatsApp" className="text-xs py-1.5 px-3" />
      </header>

      {/* Announcement Banner */}
      <div className="bg-accent-orange text-white text-xs py-2 px-4 text-center font-medium">
        📦 Cash on Delivery & Bank Transfer Across Pakistan
      </div>

      {/* Main Content */}
      <main className="flex-1 p-4 flex flex-col gap-6 mb-16">
        {/* Garage Vehicle Selector Widget */}
        <div className="bg-surface-paper border border-line-default rounded-card p-4 flex flex-col gap-3 shadow-sm">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold uppercase text-text-secondary tracking-wider">My Garage</span>
            <Link href="/garage" className="text-xs font-bold text-accent-orange hover:underline">
              Change Car
            </Link>
          </div>
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-full bg-accent-orange/10 flex items-center justify-center text-accent-orange font-bold">
              🚗
            </div>
            <div>
              <h2 className="font-barlow font-bold text-lg text-ink-navy">No car selected</h2>
              <p className="text-xs text-text-secondary">Select your car to see verified fitment</p>
            </div>
          </div>
          <Link
            href="/garage"
            className="w-full bg-accent-orange text-white text-center font-sans font-medium py-3 rounded-field text-sm shadow hover:opacity-90 transition-opacity min-h-[44px] flex items-center justify-center"
          >
            Select Your Car
          </Link>
        </div>

        {/* Search Bar */}
        <div className="relative">
          <form action="/search" method="GET" className="flex items-center">
            <input
              type="text"
              name="q"
              placeholder="Search by part name or part number (e.g. 04465-02220)..."
              className="w-full h-12 bg-surface-white border border-line-default rounded-field px-4 text-sm focus:outline-none focus:border-accent-orange"
            />
            <button
              type="submit"
              className="absolute right-2 bg-accent-orange text-white px-4 py-2 rounded-field text-xs font-medium min-h-[44px]"
            >
              Search
            </button>
          </form>
        </div>

        {/* Categories Section */}
        <div className="flex flex-col gap-3">
          <div className="flex items-center justify-between">
            <h2 className="font-barlow font-bold text-xl text-ink-navy">Categories</h2>
            <Link href="/categories" className="text-xs font-bold text-accent-orange hover:underline">
              See All
            </Link>
          </div>
          <div className="grid grid-cols-2 gap-3">
            {['Brakes & Pads', 'Suspension', 'Filters & Oils', 'Engine Parts'].map((cat, idx) => (
              <Link
                key={idx}
                href={`/search?category=${encodeURIComponent(cat)}`}
                className="bg-surface-white border border-line-default p-4 rounded-card shadow-sm hover:border-accent-orange transition-colors flex flex-col gap-2 min-h-[44px]"
              >
                <div className="w-8 h-8 rounded-full bg-surface-paper flex items-center justify-center text-lg">
                  ⚙️
                </div>
                <span className="font-sans font-medium text-sm text-ink-navy">{cat}</span>
              </Link>
            ))}
          </div>
        </div>
      </main>

      {/* Bottom Nav */}
      <BottomNav />
    </div>
  )
}
