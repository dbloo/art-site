import { createFileRoute } from '@tanstack/react-router'
import { decrementStockIfAvailable } from '@/serverFunctions/stock'
import Stripe from 'stripe'
import { Resend } from 'resend'

import { and, eq, gt, sql } from 'drizzle-orm'
import { products } from '@/siteinfo/products'
import { getDb } from '@/db'
import { originalsStock, processedSessions, orders } from '@/db/schema'

const stripe = new Stripe(
  process.env.NODE_ENV === 'development'
    ? process.env.STRIPE_SECRET_TEST_KEY ?? ''
    : process.env.STRIPE_SECRET_KEY ?? ''
)
const webhookSecret = process.env.STRIPE_WEBHOOK_SECRET!
const resend = new Resend(process.env.RESEND_KEY)

const OWNER_EMAIL = process.env.ORDER_NOTIFY_EMAIL ?? 'art@dominicbloomfield.com'
const FROM = 'Dominic Bloomfield Art <art@dominicbloomfield.com>'

/* ---------- Email helpers ---------- */

// Customer-supplied text goes into HTML, so escape it.
const esc = (value: unknown) =>
  String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')

const money = (amount: number | null | undefined, currency: string | null) =>
  new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: (currency ?? 'usd').toUpperCase(),
  }).format((amount ?? 0) / 100)

function formatAddress(a?: Stripe.Address | null) {
  if (!a) return 'No shipping address collected'
  return [
    a.line1,
    a.line2,
    [a.city, a.state, a.postal_code].filter(Boolean).join(', '),
    a.country,
  ]
    .filter(Boolean)
    .map(esc)
    .join('<br/>')
}

async function saveOrder(sessionId: string, livemode: boolean) {
  const s = await stripe.checkout.sessions.retrieve(sessionId, {
  expand: ['line_items', 'payment_intent', 'customer'],
})
const pi = s.payment_intent as Stripe.PaymentIntent | null
const customerObj = s.customer as Stripe.Customer | null
const ship = customerObj?.shipping ?? null

  await getDb().insert(orders).values({
    sessionId: s.id,
    paymentIntentId: pi?.id ?? null,
    livemode,
    email: s.customer_details?.email ?? null,
    name: s.customer_details?.name ?? null,
    phone: s.customer_details?.phone ?? null,
    shipping: JSON.stringify(ship),    
    items: JSON.stringify(
      (s.line_items?.data ?? []).map((i) => ({
        description: i.description,
        quantity: i.quantity,
        amount: i.amount_total,
      })),
    ),
    totalCents: s.amount_total ?? 0,
  }).onConflictDoNothing()
}

async function sendOrderEmail(sessionId: string, event: Stripe.Event){
  // The event only holds a summary, so fetch the full session with its items.
  const session = await stripe.checkout.sessions.retrieve(sessionId, {
    expand: ['line_items', 'payment_intent', 'customer'],
  })

  const pi = session.payment_intent as Stripe.PaymentIntent | null

  // Newer Stripe API versions move shipping under collected_information.
const shipping = (session.customer as Stripe.Customer | null)?.shipping
  

  

  const customer = session.customer_details
  const items = session.line_items?.data ?? []
  const total = money(session.amount_total, session.currency)

  const rows = items
    .map(
      (i) => `
      <tr>
        <td style="padding:8px 0;border-bottom:1px solid #eee">${esc(i.description) }</td>
        <td style="padding:8px 0;border-bottom:1px solid #eee;text-align:center">${i.quantity ?? 1}</td>
        <td style="padding:8px 0;border-bottom:1px solid #eee;text-align:right">${money(i.amount_total, session.currency)}</td>
      </tr>`,
    )
    .join('')

  const paymentId = pi?.id ?? null
  const base = `https://dashboard.stripe.com/${event.livemode ? '' : 'test/'}payments`
  const dashboardUrl = paymentId ? `${base}/${paymentId}` : base


  const content = `
    <div style="font-family:Helvetica,Arial,sans-serif;max-width:560px;color:#000">
      <h1 style="font-size:28px;margin:0 0 4px">
        <span style="background:#FADE3E;padding:0 6px">New order</span>
      </h1>
      <p style="color:#6b6b6b;margin:0 0 24px">${total} total${event.livemode ? '' : ' (test mode)'}</p>


      <h2 style="font-size:16px;margin:0 0 8px">Items</h2>
      <table style="width:100%;border-collapse:collapse;font-size:14px">
        <tr style="text-align:left;color:#6b6b6b">
          <th style="padding-bottom:6px">Item</th>
          <th style="padding-bottom:6px;text-align:center">Qty</th>
          <th style="padding-bottom:6px;text-align:right">Amount</th>
        </tr>
        ${rows}
      </table>

      <h2 style="font-size:16px;margin:24px 0 8px">Customer</h2>
      <p style="margin:0;font-size:14px;line-height:1.6">
        ${esc(customer?.name ?? 'No name')}<br/>
        ${esc(customer?.email ?? 'No email')}
        ${customer?.phone ? `<br/>${esc(customer.phone)}` : ''}
      </p>

      <h2 style="font-size:16px;margin:24px 0 8px">Ship to</h2>
      <p style="margin:0;font-size:14px;line-height:1.6">
        ${shipping?.name ? `${esc(shipping.name)}<br/>` : ''}
        ${formatAddress(shipping?.address ?? customer?.address)}
      </p>

      <p style="margin:32px 0 0">
        <a href="${dashboardUrl}" style="color:#000">View in Stripe dashboard</a>
      </p>
    </div>`

    const html = `<!DOCTYPE html>
      <html lang="en">
        <head>
          <meta charset="utf-8" />
          <meta name="viewport" content="width=device-width, initial-scale=1" />
          <meta name="color-scheme" content="light only" />
          <meta name="supported-color-schemes" content="light only" />
          <style>
            :root { color-scheme: light only; supported-color-schemes: light only; }
          </style>
        </head>
        <body style="margin:0;padding:0;background-color:#ffffff;" bgcolor="#ffffff">
          <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0"
                bgcolor="#ffffff" style="background-color:#ffffff;">
            <tr>
              <td  style="padding:32px 16px;background-color:#ffffff;" bgcolor="#ffffff">
                ${content}
              </td>
            </tr>
          </table>
        </body>
      </html>`

  const { error } = await resend.emails.send(
    {
      from: FROM,
      to: [OWNER_EMAIL],
      replyTo: customer?.email ?? undefined,
      subject: `${event.livemode ? '' : '[TEST] '}New order: ${total}${
        customer?.name ? ` from ${customer.name}` : ''
      }`,
      html, 
      text: `New order: ${total}\n\n` +
      items.map((i) => `${i.description} x${i.quantity ?? 1}: ${money(i.amount_total, session.currency)}`).join('\n') +
      `\n\n${customer?.name ?? ''} ${customer?.email ?? ''}\n\nView: ${dashboardUrl}`,
    },
    // Stripe can deliver the same event twice; this prevents duplicate emails.
    { idempotencyKey: `order-${event.id}` },
  )

  if (error) throw new Error(error.message)
    console.log("message sent")
}

/* ---------- Route ---------- */

export const Route = createFileRoute('/api/webhooks/stripe')({
  server: {
    handlers: {
      POST: async ({ request }) => {
        const sig = request.headers.get('stripe-signature')!
        const body = await request.text()

        let event: Stripe.Event
        try {
          event = await stripe.webhooks.constructEventAsync(body, sig, webhookSecret)
        } catch (err) {
          console.error('Webhook signature verification failed', err)
          return new Response('Invalid signature', { status: 400 })
        }

                const session = event.data.object as Stripe.Checkout.Session
                const completed = event.type === 'checkout.session.completed' && session.payment_status === 'paid'
                const expired = event.type === 'checkout.session.expired'
                if (!completed && !expired) return new Response('ok')

                const db = getDb()
                const claimed = await db
                  .insert(processedSessions)
                  .values({ sessionId: session.id })
                  .onConflictDoNothing()
                  .returning()
                if (claimed.length === 0) return new Response('ok')

                try {
                  if (completed) {

                    await sendOrderEmail(session.id, event)
                    await saveOrder(session.id, event.livemode)

                    }

                  if (expired) {
                    const items: { t: string; s: string }[] = JSON.parse(session.metadata?.cart ?? '[]')
                    for (const m of items) {
                      if (m.t !== 'o') continue
                      const painting = products.paintings.find((p) => p.slug === m.s)
                      if (!painting) continue
                      await db.update(originalsStock)
                        .set({ stock: sql`${originalsStock.stock} + 1` })
                        .where(eq(originalsStock.name, painting.name))
                    }
                  }
                } catch (err) {
                  console.error('Webhook failed:', err)
                  await db.delete(processedSessions).where(eq(processedSessions.sessionId, session.id))
                  return new Response('Failed', { status: 500 }) // Stripe retries
                }

                return new Response('ok', { status: 200 })
      },
    },
  },
})