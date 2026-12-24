/** Placeholder cart, shared by the cart page and the top bar count until the real cart exists (Prompt 10). */
export const sampleCartItems = [
  {
    id: 'item-1',
    name: 'Front Brake Pads Ceramic',
    partNumber: '04465-02220',
    price: 8500,
    quantity: 1,
    fitStatus: 'Fits your car',
  },
]

export const sampleCartCount = sampleCartItems.reduce((count, item) => count + item.quantity, 0)
