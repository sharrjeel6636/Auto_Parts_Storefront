'use client'

import React, { createContext, useContext } from 'react'
import { defaultShop, ShopInfo } from '@/lib/shop'

const ShopContext = createContext<ShopInfo>(defaultShop)

export function ShopProvider({ shop, children }: { shop: ShopInfo; children: React.ReactNode }) {
  return <ShopContext.Provider value={shop}>{children}</ShopContext.Provider>
}

export function useShop(): ShopInfo {
  return useContext(ShopContext)
}
