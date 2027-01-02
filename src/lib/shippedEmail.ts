import { Resend } from 'resend'
import { trackingUrl } from '@/lib/carriers'
import type { orders } from '@/db/schema'

type Order = typeof orders.$inferSelect

const FROM = 'Dominic Bloomfield Art <art@dominicbloomfield.com>'
const REPLY_TO = process.env.ORDER_NOTIFY_EMAIL ?? 'art@dominicbloomfield.com'

const esc = (v: unknown) =>
  String(v ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;')

function addressLines(json: string): string[] {
  try {
    const s = JSON.parse(json)
    const a = s?.address
    if (!a) return []
    return [s.name, a.line1, a.line2, [a.city, a.state, a.postal_code].filter(Boolean).join(' '), a.country]
      .filter(Boolean)
  } catch {
    return []
  }
}

function itemLines(json: string): string[] {
  try {
    return (JSON.parse(json) as any[]).map((i) => `${i.quantity} × ${i.description}`)
  } catch {
    return []
  }
}

export async function sendShippedEmail(o: Order) {
  if (!o.email) throw new Error('No customer email on this order')

  const url = trackingUrl(o.carrier, o.trackingNumber)
  const items = itemLines(o.items)
  const address = addressLines(o.shipping)
  const first = (o.name ?? '').split(' ')[0]

  const content = `
    <div style="font-family:Helvetica,Arial,sans-serif;max-width:560px;color:#000;text-align:left">
      <h1 style="font-size:28px;margin:0 0 16px">
        <span style="background:#FADE3E;padding:0 6px">Your order has shipped</span>
      </h1>
      <p style="font-size:15px;line-height:1.6;margin:0 0 24px">
        ${first ? `Hi ${esc(first)}, ` : ''}thank you for your order. It's on its way to you.
      </p>

      ${o.trackingNumber ? `
      <h2 style="font-size:16px;margin:0 0 8px">Tracking</h2>
      <p style="font-size:14px;line-height:1.6;margin:0 0 ${url ? '12px' : '24px'}">
        ${o.carrier && o.carrier !== 'Other' ? `${esc(o.carrier)}<br/>` : ''}
        <strong style="font-size:16px">${esc(o.trackingNumber)}</strong>
      </p>
      ${url ? `
      <p style="margin:0 0 24px">
        <a href="${url}" style="display:inline-block;background:#FADE3E;color:#000;text-decoration:none;font-weight:bold;padding:12px 20px;border-radius:6px">Track your package</a>
      </p>` : ''}` : ''}

      <h2 style="font-size:16px;margin:0 0 8px">What's in the box</h2>
      <ul style="font-size:14px;line-height:1.6;margin:0 0 24px;padding-left:20px">
        ${items.map((i) => `<li>${esc(i)}</li>`).join('')}
      </ul>

      <h2 style="font-size:16px;margin:0 0 8px">Shipping to</h2>
      <p style="font-size:14px;line-height:1.6;margin:0 0 24px">
        ${address.map(esc).join('<br/>')}
      </p>

      <p style="font-size:14px;line-height:1.6;margin:0">
        Questions? Just reply to this email.
      </p>
    </div>`

  const html = `<!DOCTYPE html>
<html lang="en">
  <head>
    <meta charset="utf-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1" />
    <meta name="color-scheme" content="light only" />
    <meta name="supported-color-schemes" content="light only" />
    <style>:root { color-scheme: light only; supported-color-schemes: light only; }</style>
  </head>
  <body style="margin:0;padding:0;background-color:#ffffff;" bgcolor="#ffffff">
    <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" bgcolor="#ffffff" style="background-color:#ffffff;">
      <tr><td style="padding:32px 16px;background-color:#ffffff;" bgcolor="#ffffff">${content}</td></tr>
    </table>
  </body>
</html>`

  const text =
    `Your order has shipped.\n\n` +
    (o.trackingNumber ? `${o.carrier ?? ''} tracking: ${o.trackingNumber}\n${url ?? ''}\n\n` : '') +
    `${items.join('\n')}\n\nShipping to:\n${address.join('\n')}\n\nQuestions? Just reply to this email.`

  const resend = new Resend(process.env.RESEND_KEY)
  const { error } = await resend.emails.send(
    {
      from: FROM,
      to: [o.email],
      replyTo: REPLY_TO,
      subject: `${o.livemode ? '' : '[TEST] '}Your order has shipped`,
      html,
      text,
    },
    { idempotencyKey: `shipped-${o.id}-${o.trackingNumber ?? 'none'}` }, // stops double-click duplicates
  )
  if (error) throw new Error(error.message)
}