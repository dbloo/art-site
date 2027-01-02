import { pgTable, integer, text, timestamp, decimal, boolean } from 'drizzle-orm/pg-core'

export const contactFormSubmissions = pgTable('contact_form_submissions', {
  id: integer('id').primaryKey().generatedAlwaysAsIdentity(),
  name: text().notNull(),
  email: text().notNull(),
  message: text().notNull(),
  createdAt: timestamp('created_at').defaultNow().notNull(),
})

export const emailSubmissions = pgTable('emails', {
  id: integer('id').primaryKey().generatedAlwaysAsIdentity(),
  email: text().notNull(),
  createdAt: timestamp('created_at').defaultNow().notNull(),
})

export const couponCodes = pgTable('coupon_codes', {
  id: integer('id').primaryKey().generatedAlwaysAsIdentity(),
  name: text().notNull(),
  code: text().notNull(),
  offer: decimal('offer').notNull(),
  createdAt: timestamp('created_at').defaultNow().notNull(),
})

export const submittedCouponCodes = pgTable('submitted_coupon_codes', {
  id: integer('id').primaryKey().generatedAlwaysAsIdentity(),
  name: text().notNull(),
  code: text().notNull(),
  createdAt: timestamp('created_at').defaultNow().notNull(),
})


export const originalsStock = pgTable('originals_stock', {
  id: integer('id').primaryKey().generatedAlwaysAsIdentity(),
  name: text().notNull(),
  createdAt: timestamp('created_at').defaultNow().notNull(),
  stock: integer('stock').notNull(),
})

export const EmailSubscriptions = pgTable('email_subscriptions', {
  id: integer('id').primaryKey().generatedAlwaysAsIdentity(),
  email: text().notNull(),
  createdAt: timestamp('created_at').defaultNow().notNull(),
})

export const processedSessions = pgTable('processed_sessions', {
  sessionId: text('session_id').primaryKey(),
  createdAt: timestamp('created_at').defaultNow().notNull(),
})

export const orders = pgTable('orders', {
  id: integer('id').primaryKey().generatedAlwaysAsIdentity(),
  sessionId: text('session_id').notNull().unique(), // Stripe Checkout session id
  paymentIntentId: text('payment_intent_id'),
  livemode: boolean('livemode').notNull(),

  email: text('email'),
  name: text('name'),
  phone: text('phone'),
  shipping: text('shipping').notNull(), // JSON string: { name, address }
  items: text('items').notNull(),       // JSON string: [{ description, quantity, amount }]
  totalCents: integer('total_cents').notNull(),

  status: text('status', { enum: ['Unfulfilled', 'In Progress', 'Fulfilled'] })
    .notNull()
    .default('Unfulfilled'),
  createdAt: timestamp('created_at').defaultNow().notNull(),
  fulfilledAt: timestamp('fulfilled_at'), // null until fulfilled
  trackingNumber: text('tracking_number'),
  carrier: text('carrier'),
  shippedEmailAt: timestamp('shipped_email_at'),
})