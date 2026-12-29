import { fetchShippingRates } from "@taciturnaxolotl/pirateship-api";



export const SHIPPING_COUNTRIES = [
  'US','CA','MX','GB','IE','FR','DE','ES','IT','NL','BE','PT','AT','CH',
  'SE','NO','DK','FI','JM','BS','BB','TT','AU','NZ','JP','SG',
] as const

export function shippingCents(country: string, zip: string, hasOriginal: boolean) {
  if (country !== 'US') return 4500
  const base = /^3[234]/.test(zip) ? 800 : /^9/.test(zip) ? 1800 : 1200
  return hasOriginal ? base + 2000 : base
}

type DomesticMailClassKey = ["Priority" | "PriorityExpress"]
type PackageTypeKey = ["SoftEnvelope" | "Parcel" | "Irregular" | "FlatRateEnvelope" | "FlatRateLegalEnvelope" | "FlatRatePaddedEnvelope" | "SmallFlatRateBox" | "MediumFlatRateBox" | "LargeFlatRateBox" | "ExpressFlatRateEnvelope" | "ExpressFlatRateLegalEnvelope" | "ExpressFlatRatePaddedEnvelope"]




export async function calculateShippingRates(originZip:string, destinationZip:string, weight:number, dimensionX:number, dimensionY:number, dimensionZ:number, mailClassKeys:DomesticMailClassKey, packageTypeKeys:PackageTypeKey){
  const { rates } = await fetchShippingRates({
  originZip: originZip,
  destinationZip: destinationZip,
  weight: weight, // ounces
  dimensionX: dimensionX, // inches
  dimensionY: dimensionY,
  dimensionZ: dimensionZ,
  mailClassKeys: mailClassKeys,
  packageTypeKeys: packageTypeKeys,
});

for (const rate of rates) {
  console.log(`${rate.title} - ${rate.carrier.title} - $${rate.totalPrice}`);
}
}