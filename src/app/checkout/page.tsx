'use client'

import React from 'react'
import Link from 'next/link'
import { useShop } from '@/components/ShopProvider'
import { WhatsAppButton } from '@/components/WhatsAppButton'

export default function CheckoutPage() {
  const shop = useShop()
  const subtotal = 8500
  const shipping = 300
  const total = subtotal + shipping
  const advancePercentage = 15 // 15% default setting
  const advanceRequired = Math.round(total * (advancePercentage / 100))

  return (
    <div className="flex flex-col min-h-screen">
      <header className="bg-ink-navy text-white p-4 flex items-center justify-between">
        <h1 className="font-barlow font-bold text-2xl tracking-wide">Checkout</h1>
        <Link href="/cart" className="text-xs text-accent-orange font-bold">Cart</Link>
      </header>

      <main className="flex-1 p-4 flex flex-col gap-6 mb-20">
        <div className="bg-surface-paper border border-line-default rounded-card p-4 flex flex-col gap-3">
          <h2 className="font-barlow font-bold text-lg text-ink-navy">Customer & Shipping Information</h2>
          <div className="flex flex-col gap-3">
            <div>
              <label className="text-xs text-text-secondary block mb-1">Full Name</label>
              <input type="text" placeholder="Muhammad Ali" className="w-full h-12 bg-surface-white border border-line-default rounded-field px-4 text-sm" />
            </div>
            <div>
              <label className="text-xs text-text-secondary block mb-1">Pakistani Mobile Number</label>
              <input type="text" placeholder="0300 1234567" className="w-full h-12 bg-surface-white border border-line-default rounded-field px-4 text-sm" />
            </div>
            <div>
              <label className="text-xs text-text-secondary block mb-1">Shipping Address & City</label>
              <textarea placeholder="House 123, Street 4, Lahore" className="w-full h-24 bg-surface-white border border-line-default rounded-card p-3 text-sm"></textarea>
            </div>
          </div>
        </div>

        {/* Payment Methods */}
        <div className="bg-surface-paper border border-line-default rounded-card p-4 flex flex-col gap-3">
          <h2 className="font-barlow font-bold text-lg text-ink-navy">Payment Method (Phase 1)</h2>
          <div className="flex flex-col gap-3">
            <label className="flex items-center gap-3 bg-surface-white border border-line-default p-3 rounded-field cursor-pointer">
              <input type="radio" name="payment" defaultChecked className="accent-accent-orange" />
              <div className="flex flex-col">
                <span className="font-sans font-medium text-sm text-ink-navy">Cash on Delivery (COD)</span>
                <span className="text-xs text-text-secondary">Pay cash upon delivery at your doorstep</span>
              </div>
            </label>

            <label className="flex items-center gap-3 bg-surface-white border border-line-default p-3 rounded-field cursor-pointer">
              <input type="radio" name="payment" className="accent-accent-orange" />
              <div className="flex flex-col">
                <span className="font-sans font-medium text-sm text-ink-navy">Bank Transfer</span>
                <span className="text-xs text-text-secondary">Direct bank transfer (15% advance required: Rs. {advanceRequired.toLocaleString()})</span>
              </div>
            </label>
          </div>
        </div>

        {/* Order Summary */}
        <div className="bg-surface-paper border border-line-default rounded-card p-4 flex flex-col gap-2">
          <div className="flex justify-between text-xs text-text-secondary">
            <span>Subtotal</span>
            <span>Rs. {subtotal.toLocaleString()}</span>
          </div>
          <div className="flex justify-between text-xs text-text-secondary">
            <span>Shipping</span>
            <span>Rs. {shipping.toLocaleString()}</span>
          </div>
          <div className="border-t border-line-default pt-2 flex justify-between font-barlow font-bold text-xl text-ink-navy">
            <span>Total</span>
            <span>Rs. {total.toLocaleString()}</span>
          </div>
        </div>

        <WhatsAppButton message={`Hello ${shop.name}, I have placed an order and would like to confirm details.`} label="Confirm on WhatsApp" className="w-full py-3 text-sm justify-center" />

        <button
          onClick={() => alert('Order placed successfully!')}
          className="w-full bg-accent-orange text-white text-center font-sans font-medium py-3 rounded-field text-sm shadow hover:opacity-90 transition-opacity min-h-[44px]"
        >
          Place Order
        </button>
      </main>
    </div>
  )
}
