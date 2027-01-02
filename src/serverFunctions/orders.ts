import { createServerFn } from '@tanstack/react-start'
import { desc, eq, sql } from 'drizzle-orm'
import { getDb } from '@/db'
import { orders } from '@/db/schema'
import { requireAdmin } from '#/lib/access'
import { STATUSES, type OrderStatus } from '@/lib/orderStatus'
import { CARRIERS, type Carrier } from '@/lib/carriers'
import { sendShippedEmail } from '@/lib/shippedEmail'

export const listOrders = createServerFn({ method: 'GET' }).handler(async () => {
  await requireAdmin()
  return getDb().select().from(orders).orderBy(desc(orders.createdAt))
})

export const updateOrderStatus = createServerFn({ method: 'POST' })
  .validator((d: { id: number; status: OrderStatus }) => {
    if (!STATUSES.includes(d.status) || d.status === 'Fulfilled') throw new Error('Bad status')
    return d
  })
  .handler(async ({ data }) => {
    await requireAdmin()
    await getDb()
      .update(orders)
      .set({ status: data.status, fulfilledAt: null })
      .where(eq(orders.id, data.id))
    return { ok: true }
  })

export const fulfillOrder = createServerFn({ method: 'POST' })
  .validator((d: { id: number; tracking: string; carrier: Carrier; notify: boolean }) => {
    if (!CARRIERS.includes(d.carrier)) throw new Error('Bad carrier')
    const tracking = String(d.tracking ?? '').replace(/\s+/g, '').slice(0, 60)
    if (d.notify && !tracking) throw new Error('Tracking number required')
    return { id: Number(d.id), carrier: d.carrier, tracking, notify: !!d.notify }
  })
  .handler(async ({ data }) => {
    await requireAdmin()
    const db = getDb()

    const [order] = await db
      .update(orders)
      .set({
        status: 'Fulfilled',
        fulfilledAt: sql`now()`,
        carrier: data.carrier,
        trackingNumber: data.tracking || null,
      })
      .where(eq(orders.id, data.id))
      .returning()
    if (!order) throw new Error('Order not found')

    let emailed = false
    let emailError: string | undefined
    if (data.notify) {
      try {
        await sendShippedEmail(order)
        await db.update(orders).set({ shippedEmailAt: sql`now()` }).where(eq(orders.id, order.id))
        emailed = true
      } catch (e: any) {
        console.error('shipping email failed', e?.message)
        emailError = e?.message ?? 'Email failed'
      }
    }
    return { ok: true, emailed, emailError }
  })