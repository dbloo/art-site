export const SHIPPING_COUNTRIES = [
  'US','CA','MX','GB','IE','FR','DE','ES','IT','NL','BE','PT','AT','CH',
  'SE','NO','DK','FI','JM','BS','BB','TT','AU','NZ','JP','SG',
] as const

export function shippingCents(country: string, zip: string, hasOriginal: boolean) {
  if (country !== 'US') return 4500
  const base = /^3[234]/.test(zip) ? 800 : /^9/.test(zip) ? 1800 : 1200
  return hasOriginal ? base + 2000 : base
}

