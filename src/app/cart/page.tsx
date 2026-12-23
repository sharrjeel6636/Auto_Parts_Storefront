'use client'

import React from 'react'
import Link from 'next/link'
import { BottomNav } from '@/components/BottomNav'
import { Header } from '@/components/ui/Header'
import { PageContainer } from '@/components/ui/PageContainer'
import en from '@/i18n/en.json'
import { sampleCartItems as cartItems } from '@/lib/sample-cart'

export default function CartPage() {
  const subtotal = cartItems.reduce((acc, item) => acc + item.price * item.quantity, 0)
  const shipping = 300
  const total = subtotal + shipping

  return (
    <div className="flex flex-col min-h-screen md:min-h-0">
      <Header tone="navy" title="Shopping Cart" backHref="/" backLabel="Home" />

      <main className="flex-1">
        <PageContainer className="p-4 md:py-6 flex flex-col gap-4">
          {cartItems.length === 0 ? (
            <div className="text-center py-12 flex flex-col gap-3">
              <p className="text-text-secondary text-sm">Your cart is empty</p>
              <Link href="/" className="bg-accent-orange text-white text-xs md:text-sm font-medium py-3 rounded-field w-40 mx-auto">
                Start Shopping
              </Link>
            </div>
          ) : (
            <div className="flex flex-col gap-4 lg:grid lg:grid-cols-3 lg:items-start lg:gap-6">
              <div className="flex flex-col gap-3 lg:col-span-2">
                {cartItems.map((item) => (
                  <div key={item.id} className="bg-surface-white border border-line-default rounded-card p-4 flex flex-col gap-2 shadow-sm">
                    <div className="flex justify-between items-start">
                      <div>
                        <h3 className="font-barlow font-bold text-lg text-ink-navy">{item.name}</h3>
                        <p className="text-xs md:text-sm text-text-secondary">Part No: {item.partNumber}</p>
                      </div>
                      <span className="font-barlow font-bold text-lg text-accent-orange">
                        Rs. {(item.price * item.quantity).toLocaleString()}
                      </span>
                    </div>
                    <div className="text-xs md:text-sm font-semibold text-status-fits bg-emerald-50 px-2.5 py-1 rounded-full w-fit">
                      {item.fitStatus}
                    </div>
                  </div>
                ))}
              </div>

              {/* Summary */}
              <div className="flex flex-col gap-4 lg:sticky lg:top-6">
                <div className="bg-surface-paper border border-line-default rounded-card p-4 md:bg-surface-white flex flex-col gap-2">
                  <h2 className="hidden lg:block font-barlow font-bold text-xl text-ink-navy">{en.orderSummary}</h2>
                  <div className="flex justify-between text-xs md:text-sm text-text-secondary">
                    <span>Subtotal</span>
                    <span>Rs. {subtotal.toLocaleString()}</span>
                  </div>
                  <div className="flex justify-between text-xs md:text-sm text-text-secondary">
                    <span>Shipping (Pakistan)</span>
                    <span>Rs. {shipping.toLocaleString()}</span>
                  </div>
                  <div className="border-t border-line-default pt-2 flex justify-between font-barlow font-bold text-xl text-ink-navy">
                    <span>Total</span>
                    <span>Rs. {total.toLocaleString()}</span>
                  </div>
                </div>

                <Link
                  href="/checkout"
                  className="w-full bg-accent-orange text-white text-center font-sans font-medium py-3 rounded-field text-sm shadow hover:opacity-90 transition-opacity min-h-[44px] flex items-center justify-center"
                >
                  Proceed to Checkout
                </Link>
              </div>
            </div>
          )}
        </PageContainer>
      </main>

      <BottomNav />
    </div>
  )
}
