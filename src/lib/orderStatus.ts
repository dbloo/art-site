export const STATUSES = ['Unfulfilled', 'In Progress', 'Fulfilled'] as const
export type OrderStatus = (typeof STATUSES)[number]