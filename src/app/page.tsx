import React from 'react'
import Link from 'next/link'
import { BottomNav } from '@/components/BottomNav'
import { WhatsAppButton } from '@/components/WhatsAppButton'
import { CarFields } from '@/components/ui/CarFields'
import { PageContainer } from '@/components/ui/PageContainer'
import en from '@/i18n/en.json'
import { homeCategories } from '@/lib/categories'
import { getShop } from '@/lib/settings'

const reasons = [
  { title: en.whyFitTitle, text: en.whyFitText },
  { title: en.whyPayTitle, text: en.whyPayText },
  { title: en.whyHelpTitle, text: en.whyHelpText },
]

export default async function HomePage() {
  const shop = await getShop()

  return (
    <div className="flex flex-col min-h-screen md:min-h-0">
      {/* Phone header: the top bar takes over from md up */}
      <header className="bg-ink-navy text-white p-4 flex items-center justify-between md:hidden">
        <div>
          <h1 className="font-barlow font-bold text-2xl tracking-wide">{shop.name}</h1>
          <p className="text-xs text-surface-paper opacity-80">{shop.tagline}</p>
        </div>
        <WhatsAppButton message={`Hello ${shop.name}, I need help finding an auto part.`} label="WhatsApp" className="text-xs py-1.5 px-3" />
      </header>

      {/* Announcement Banner */}
      <div className="bg-accent-orange text-white text-xs md:text-sm py-2 px-4 text-center font-medium">
        📦 Cash on Delivery & Bank Transfer Across Pakistan
      </div>

      {/* Main Content */}
      <main className="flex-1">
        <PageContainer className="p-4 md:py-8 flex flex-col gap-6 md:gap-10">
          {/* Car selector: a card up to lg, one row on desktop */}
          <div className="flex flex-col gap-4">
            <h1 className="hidden md:block font-barlow font-bold text-4xl text-ink-navy">{en.findParts}</h1>

            <div className="bg-surface-paper md:bg-surface-white border border-line-default rounded-card p-4 flex flex-col gap-3 shadow-sm lg:hidden">
              <div className="flex items-center justify-between">
                <span className="text-xs md:text-sm font-semibold uppercase text-text-secondary tracking-wider">My Garage</span>
                <Link href="/garage" className="text-xs font-bold text-accent-orange hover:underline md:flex md:min-h-[44px] md:items-center md:text-sm">
                  Change Car
                </Link>
              </div>
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-full bg-accent-orange/10 flex items-center justify-center text-accent-orange font-bold">
                  🚗
                </div>
                <div>
                  <h2 className="font-barlow font-bold text-lg text-ink-navy">No car selected</h2>
                  <p className="text-xs md:text-sm text-text-secondary">Select your car to see verified fitment</p>
                </div>
              </div>
              <Link
                href="/garage"
                className="w-full bg-accent-orange text-white text-center font-sans font-medium py-3 rounded-field text-sm shadow hover:opacity-90 transition-opacity min-h-[44px] flex items-center justify-center"
              >
                Select Your Car
              </Link>
            </div>

            <div className="hidden lg:flex bg-surface-white border border-line-default rounded-card p-4 shadow-sm">
              <CarFields />
            </div>
          </div>

          {/* Search Bar: in the top bar from md up */}
          <div className="relative md:hidden">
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
              <h2 className="font-barlow font-bold text-xl md:text-2xl text-ink-navy">Categories</h2>
              <Link href="/categories" className="text-xs font-bold text-accent-orange hover:underline md:flex md:min-h-[44px] md:items-center md:text-sm">
                See All
              </Link>
            </div>
            <div className="grid grid-cols-2 gap-3 md:grid-cols-4 md:gap-4 lg:grid-cols-6">
              {homeCategories.map((cat, idx) => (
                <Link
                  key={cat}
                  href={`/search?category=${encodeURIComponent(cat)}`}
                  className={`bg-surface-white border border-line-default p-4 rounded-card shadow-sm hover:border-accent-orange transition-colors flex-col gap-2 min-h-[44px] ${
                    idx < 4 ? 'flex' : 'hidden lg:flex'
                  }`}
                >
                  <div className="w-8 h-8 rounded-full bg-surface-paper flex items-center justify-center text-lg">
                    ⚙️
                  </div>
                  <span className="font-sans font-medium text-sm text-ink-navy">{cat}</span>
                </Link>
              ))}
            </div>
          </div>

          {/* Why buy here: not part of the phone page yet (Prompt 6) */}
          <section className="hidden md:flex flex-col gap-3">
            <h2 className="font-barlow font-bold text-2xl text-ink-navy">{en.whyBuyHere}</h2>
            <div className="grid grid-cols-3 gap-4">
              {reasons.map(({ title, text }) => (
                <div key={title} className="bg-surface-white border border-line-default rounded-card p-4 lg:p-6 shadow-sm">
                  <h3 className="font-barlow font-bold text-xl text-ink-navy">{title}</h3>
                  <p className="mt-1 text-sm text-text-secondary">{text}</p>
                </div>
              ))}
            </div>
          </section>
        </PageContainer>
      </main>

      {/* Bottom Nav */}
      <BottomNav />
    </div>
  )
}
