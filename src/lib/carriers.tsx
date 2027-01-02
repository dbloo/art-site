export const CARRIERS = ['USPS', 'UPS', 'FedEx', 'DHL', 'Other'] as const
export type Carrier = (typeof CARRIERS)[number]

export function trackingUrl(carrier: string | null, number: string | null) {
  if (!number) return null
  const n = encodeURIComponent(number)
  switch (carrier) {
    case 'USPS': return `https://tools.usps.com/go/TrackConfirmAction?tLabels=${n}`
    case 'UPS': return `https://www.ups.com/track?tracknum=${n}`
    case 'FedEx': return `https://www.fedex.com/fedextrack/?trknbr=${n}`
    case 'DHL': return `https://www.dhl.com/global-en/home/tracking.html?tracking-id=${n}`
    default: return null
  }
}