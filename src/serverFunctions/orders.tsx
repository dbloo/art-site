import { createServerFn } from '@tanstack/react-start'
import { desc, eq } from 'drizzle-orm'
import { getDb } from '@/db'
import { orders } from '@/db/schema'
import { requireAdmin } from '#/lib/access'
import { STATUSES, type OrderStatus } from '@/lib/orderStatus'

export const listOrders = createServerFn({ method: 'GET' }).handler(async () => {
  await requireAdmin()
  return getDb().select().from(orders).orderBy(desc(orders.createdAt))
})

export const updateOrderStatus = createServerFn({ method: 'POST' })
  .validator((d: { id: string; status: OrderStatus }) => {
    if (!STATUSES.includes(d.status)) throw new Error('Bad status')
    return d
  })
  .handler(async ({ data }) => {
    await requireAdmin()
    await getDb()
      .update(orders)
      .set({
        status: data.status,
        fulfilledAt: data.status === 'Fulfilled' ? Math.floor(Date.now() / 1000) : null,
      })
      .where(eq(orders.id, data.id))
    return { ok: true }
  })