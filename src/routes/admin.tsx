import { createFileRoute } from '@tanstack/react-router'
import { memo, useCallback, useMemo, useRef, useState, type ReactNode } from 'react'
import {
  flexRender, getCoreRowModel, getFilteredRowModel, getPaginationRowModel,
  getSortedRowModel, useReactTable,
  type ColumnDef, type PaginationState,
} from '@tanstack/react-table'
import { Check, ChevronLeft, ChevronRight, Copy, ExternalLink, MapPin, RefreshCw, Search } from 'lucide-react'
import { Select, SelectTrigger, SelectValue, SelectContent, SelectItem } from '@/components/ui/select'
import { Input } from '@/components/ui/input'
import { Button } from '@/components/ui/button'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import { Sheet, SheetContent, SheetHeader, SheetTitle, SheetDescription } from '@/components/ui/sheet'
import { STATUSES, type OrderStatus } from '@/lib/orderStatus'
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { listOrders, updateOrderStatus, fulfillOrder } from '#/serverFunctions/orders'
import { CARRIERS, trackingUrl, type Carrier } from '@/lib/carriers'

export const Route = createFileRoute('/admin')({
  head: () => ({ meta: [{ name: 'robots', content: 'noindex' }] }),
  loader: () => listOrders(),
  component: AdminOrders,
})

/* ---------- helpers (created once, outside the component) ---------- */

const usd = new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' })
const dateFmt = new Intl.DateTimeFormat('en-US', { month: 'short', day: 'numeric', year: 'numeric' })
const dateTimeFmt = new Intl.DateTimeFormat('en-US', { dateStyle: 'medium', timeStyle: 'short' })

const statusStyles: Record<OrderStatus, string> = {
  Unfulfilled: 'border-red-200 bg-red-50 text-red-900',
  'In Progress': 'border-amber-200 bg-amber-50 text-amber-900',
  Fulfilled: 'border-green-200 bg-green-50 text-green-900',
}
const statusDot: Record<OrderStatus, string> = {
  Unfulfilled: 'bg-red-500',
  'In Progress': 'bg-amber-500',
  Fulfilled: 'bg-green-500',
}

const SORTS = {
  newest: [{ id: 'date', desc: true }],
  oldest: [{ id: 'date', desc: false }],
  highest: [{ id: 'total', desc: true }],
}
type SortKey = keyof typeof SORTS

type OrderRow = Awaited<ReturnType<typeof listOrders>>[number]

function parseAddress(json: string): string[] {
  try {
    const s = JSON.parse(json)
    if (!s?.address) return []
    const a = s.address
    return [
      s.name, a.line1, a.line2,
      [a.city, a.state, a.postal_code].filter(Boolean).join(' '),
      a.country,
    ].filter(Boolean)
  } catch {
    return []
  }
}

function parseItems(json: string): string[] {
  try {
    return (JSON.parse(json) as any[]).map((i) => `${i.quantity} × ${i.description}`)
  } catch {
    return []
  }
}

// Parse the JSON columns once, so rendering and searching never re-parse.
function toRow(o: OrderRow) {
  const addressLines = parseAddress(o.shipping)
  const itemLines = parseItems(o.items)
  return {
    ...o,
    ts: new Date(o.createdAt).getTime(),
    addressLines,
    itemLines,
    search: [o.name, o.email, o.phone, ...addressLines, ...itemLines]
      .filter(Boolean).join(' ').toLowerCase(),
  }
}
type Row = ReturnType<typeof toRow>

function stripeUrl(o: { livemode: boolean; paymentIntentId: string | null }) {
  return o.paymentIntentId
    ? `https://dashboard.stripe.com/${o.livemode ? '' : 'test/'}payments/${o.paymentIntentId}`
    : null
}

/* ---------- small components ---------- */

function CopyButton({ text, label = 'Copy address' }: { text: string; label?: string }) {
  const [done, setDone] = useState(false)
  return (
    <button
      type="button"
      aria-label={label}
      className="grid size-9 shrink-0 place-items-center rounded-lg text-neutral-500 hover:bg-neutral-100 active:bg-neutral-200"
      onClick={async (e) => {
        e.stopPropagation() // don't open the order
        try {
          await navigator.clipboard.writeText(text)
          setDone(true)
          setTimeout(() => setDone(false), 1500)
        } catch {}
      }}
    >
      {done ? <Check className="size-4" /> : <Copy className="size-4" />}
    </button>
  )
}

function StatusSelect({
  value, onChange, className = '',
}: { value: OrderStatus; onChange: (s: OrderStatus) => void; className?: string }) {
  return (
    // Clicks (including ones from the portaled dropdown) must not open the order.
    <div className="contents" onClick={(e) => e.stopPropagation()}>
      <Select value={value} onValueChange={(v) => onChange(v as OrderStatus)}>
        <SelectTrigger className={`${statusStyles[value]} ${className}`}>
          <SelectValue />
        </SelectTrigger>
        <SelectContent>
          {STATUSES.map((s) => <SelectItem key={s} value={s}>{s}</SelectItem>)}
        </SelectContent>
      </Select>
    </div>
  )
}

function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="border-t border-black/10 pt-4">
      <h3 className="mb-2 text-xs font-semibold uppercase tracking-wide text-neutral-500">{title}</h3>
      {children}
    </section>
  )
}

function Field({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="flex items-center justify-between gap-4 py-1 text-sm">
      <dt className="shrink-0 text-neutral-500">{label}</dt>
      <dd className="flex min-w-0 items-center gap-1 text-right">{children}</dd>
    </div>
  )
}

const OrderCard = memo(function OrderCard({
  o, onStatus, onOpen,
}: { o: Row; onStatus: (id: number, s: OrderStatus) => void; onOpen: (id: number) => void }) {
  return (
    <article
      tabIndex={0}
      onClick={() => onOpen(o.id)}
      onKeyDown={(e) => {
        if (e.target === e.currentTarget && (e.key === 'Enter' || e.key === ' ')) {
          e.preventDefault()
          onOpen(o.id)
        }
      }}
      className="cursor-pointer rounded-2xl border border-black/10 bg-white p-4 shadow-sm active:bg-neutral-50"
    >
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="truncate font-semibold">{o.name ?? 'No name'}</p>
          {o.email && (
            <a
              href={`mailto:${o.email}`}
              onClick={(e) => e.stopPropagation()}
              className="block truncate text-sm text-neutral-500"
            >
              {o.email}
            </a>
          )}
        </div>
        <div className="flex items-center gap-1">
          <p className="font-semibold tabular-nums">{usd.format(o.totalCents / 100)}</p>
          <ChevronRight className="size-4 text-neutral-300" />
        </div>
      </div>

      <ul className="mt-3 space-y-0.5 text-sm">
        {o.itemLines.map((line, n) => <li key={n}>{line}</li>)}
      </ul>

      <div className="mt-3 flex items-start gap-2 rounded-xl bg-neutral-50 p-3 text-sm">
        <MapPin className="mt-0.5 size-4 shrink-0 text-neutral-400" />
        <address className="flex-1 not-italic leading-snug">
          {o.addressLines.length
            ? o.addressLines.map((l, n) => <div key={n}>{l}</div>)
            : 'No address'}
        </address>
        {o.addressLines.length > 0 && <CopyButton text={o.addressLines.join('\n')} />}
      </div>

      <div className="mt-3 flex items-center justify-between text-xs text-neutral-500">
        <span>{dateFmt.format(o.ts)}</span>
        {!o.livemode && (
          <span className="rounded bg-neutral-100 px-1.5 py-0.5 font-medium">TEST</span>
        )}
      </div>

      <StatusSelect
        value={o.status}
        onChange={(s) => onStatus(o.id, s)}
        className="mt-3 h-11 w-full"
      />
    </article>
  )
})

/* ---------- order detail panel ---------- */

function OrderSheet({
  o, open, onOpenChange, onStatus,
}: {
  o: Row | null
  open: boolean
  onOpenChange: (open: boolean) => void
  onStatus: (id: number, s: OrderStatus) => void
}) {
  const url = o ? stripeUrl(o) : null

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent className="w-full gap-0 overflow-y-auto p-0 sm:max-w-lg">
        {o && (
          <>
            <SheetHeader className="border-b border-black/10 p-5 pr-12">
              <SheetTitle className="text-2xl font-black">Order #{o.id}</SheetTitle>
              <SheetDescription>
                {dateTimeFmt.format(o.ts)}
                {!o.livemode && ' · Test mode'}
              </SheetDescription>
            </SheetHeader>

            <div className="flex flex-col gap-5 p-5 pb-[max(1.25rem,env(safe-area-inset-bottom))]">
              <div className="flex flex-col gap-3">
                <StatusSelect
                  value={o.status}
                  onChange={(s) => onStatus(o.id, s)}
                  className="h-11 w-full"
                />
                {url ? (
                  <a
                    href={url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="flex h-11 items-center justify-center gap-2 rounded-md bg-black text-sm font-medium text-white hover:bg-black/85"
                  >
                    View in Stripe <ExternalLink className="size-4" />
                  </a>
                ) : (
                  <p className="text-sm text-neutral-500">No Stripe payment is linked to this order.</p>
                )}
              </div>

              <Section title="Items">
                <ul className="space-y-1 text-sm">
                  {o.itemLines.length
                    ? o.itemLines.map((l, n) => <li key={n}>{l}</li>)
                    : <li className="text-neutral-500">No items recorded</li>}
                </ul>
                <div className="mt-3 flex justify-between border-t border-dashed border-black/10 pt-3 font-semibold">
                  <span>Total paid</span>
                  <span className="tabular-nums">{usd.format(o.totalCents / 100)}</span>
                </div>
              </Section>

              <Section title="Customer">
                <dl>
                  <Field label="Name">{o.name ?? '—'}</Field>
                  <Field label="Email">
                    {o.email ? <a href={`mailto:${o.email}`} className="break-all underline">{o.email}</a> : '—'}
                  </Field>
                  <Field label="Phone">
                    {o.phone ? <a href={`tel:${o.phone}`} className="underline">{o.phone}</a> : '—'}
                  </Field>
                </dl>
              </Section>

              <Section title="Ship to">
                <div className="flex items-start gap-2 rounded-xl bg-neutral-50 p-3 text-sm">
                  <address className="flex-1 not-italic leading-snug">
                    {o.addressLines.length
                      ? o.addressLines.map((l, n) => <div key={n}>{l}</div>)
                      : 'No address'}
                  </address>
                  {o.addressLines.length > 0 && <CopyButton text={o.addressLines.join('\n')} />}
                </div>
              </Section>

              <Section title="Details">
                <dl>
                  <Field label="Placed">{dateTimeFmt.format(o.ts)}</Field>
                  <Field label="Fulfilled">
                    {o.fulfilledAt ? dateTimeFmt.format(new Date(o.fulfilledAt)) : '—'}
                  </Field>
                  <Field label="Mode">{o.livemode ? 'Live' : 'Test'}</Field>
                  <Field label="Session">
                    <span className="break-all font-mono text-xs">{o.sessionId}</span>
                    <CopyButton text={o.sessionId} label="Copy session ID" />
                  </Field>
                  {o.paymentIntentId && (
                    <Field label="Payment">
                      <span className="break-all font-mono text-xs">{o.paymentIntentId}</span>
                      <CopyButton text={o.paymentIntentId} label="Copy payment ID" />
                    </Field>
                  )}
                  {o.trackingNumber && (
                    <Field label="Tracking">
                        {trackingUrl(o.carrier, o.trackingNumber) ? (
                        <a
                            href={trackingUrl(o.carrier, o.trackingNumber)!}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="break-all font-mono text-xs underline"
                        >
                            {o.carrier} {o.trackingNumber}
                        </a>
                        ) : (
                        <span className="break-all font-mono text-xs">{o.carrier} {o.trackingNumber}</span>
                        )}
                        <CopyButton text={o.trackingNumber} label="Copy tracking number" />
                    </Field>
                    )}
                    {o.trackingNumber && (
                    <Field label="Shipping email">
                        {o.shippedEmailAt ? dateTimeFmt.format(new Date(o.shippedEmailAt)) : 'Not sent'}
                    </Field>
                    )}
                </dl>
              </Section>
            </div>
          </>
        )}
      </SheetContent>
    </Sheet>
  )
}

function FulfillDialog({
  o, onCancel, onConfirm,
}: {
  o: Row
  onCancel: () => void
  onConfirm: (input: { id: number; tracking: string; carrier: Carrier; notify: boolean }) => void
}) {
  const [tracking, setTracking] = useState(o.trackingNumber ?? '')
  const [carrier, setCarrier] = useState<Carrier>((o.carrier as Carrier) ?? 'USPS')
  const [notify, setNotify] = useState(!!o.email)
  const canEmail = !!o.email
  const sending = notify && canEmail
  const missing = sending && !tracking.trim()

  return (
    <Dialog open onOpenChange={(open) => { if (!open) onCancel() }}>
      <DialogContent className="sm:max-w-md">
        <form
          className="grid gap-4"
          onSubmit={(e) => {
            e.preventDefault()
            if (!missing) onConfirm({ id: o.id, tracking: tracking.trim(), carrier, notify: sending })
          }}
        >
          <DialogHeader>
            <DialogTitle>Mark order #{o.id} fulfilled</DialogTitle>
            <DialogDescription>
              {o.name ?? 'Customer'}{o.email ? ` · ${o.email}` : ''}
            </DialogDescription>
          </DialogHeader>

          <div className="grid gap-2">
            <label htmlFor="carrier" className="text-sm font-medium">Carrier</label>
            <Select value={carrier} onValueChange={(v) => setCarrier(v as Carrier)}>
              <SelectTrigger id="carrier" className="h-11 w-full"><SelectValue /></SelectTrigger>
              <SelectContent>
                {CARRIERS.map((c) => <SelectItem key={c} value={c}>{c}</SelectItem>)}
              </SelectContent>
            </Select>
          </div>

          <div className="grid gap-2">
            <label htmlFor="tracking" className="text-sm font-medium">Tracking number</label>
            <Input
              id="tracking"
              autoFocus
              autoComplete="off"
              value={tracking}
              onChange={(e) => setTracking(e.target.value)}
              placeholder="Paste or type the tracking number"
              className="h-11"
            />
          </div>

          <label className="flex items-start gap-3 text-sm">
            <input
              type="checkbox"
              className="mt-0.5 size-4"
              checked={sending}
              disabled={!canEmail}
              onChange={(e) => setNotify(e.target.checked)}
            />
            <span>
              Email the customer a shipping confirmation
              {!canEmail && <span className="text-neutral-500"> (no email on this order)</span>}
            </span>
          </label>

          <DialogFooter className="gap-2">
            <Button type="button" variant="outline" onClick={onCancel} className="h-11 sm:h-9">
              Cancel
            </Button>
            <Button type="submit" disabled={missing} className="h-11 sm:h-9">
              {sending ? 'Fulfill & email customer' : 'Mark fulfilled'}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}

/* ---------- page ---------- */

function AdminOrders() {
  const initial = Route.useLoaderData()
  const [data, setData] = useState<Row[]>(() => initial.map(toRow))
  const [error, setError] = useState('')
  const [refreshing, setRefreshing] = useState(false)

  const [globalFilter, setGlobalFilter] = useState('')
  const [statusFilter, setStatusFilter] = useState<'All' | OrderStatus>('All')
  const [sortKey, setSortKey] = useState<SortKey>('newest')
  const [pagination, setPagination] = useState<PaginationState>({ pageIndex: 0, pageSize: 20 })

  // The open order is looked up live, so status changes show up in the panel right away.
  // selectedId is kept after closing so the panel doesn't go blank during its close animation.
  const [selectedId, setSelectedId] = useState<number | null>(null)
  const [sheetOpen, setSheetOpen] = useState(false)
  const openOrder = useCallback((id: number) => {
    setSelectedId(id)
    setSheetOpen(true)
  }, [])
  const selected = data.find((o) => o.id === selectedId) ?? null

  const goFirstPage = () => setPagination((p) => ({ ...p, pageIndex: 0 }))

  // Stable callback: columns and memoized cards don't re-render when one order changes.
  const dataRef = useRef(data)
  dataRef.current = data
  const updateStatus = useCallback(async (id: number, status: OrderStatus) => {
    const previous = dataRef.current.find((o) => o.id === id)
    setData((rows) =>
      rows.map((o) =>
        o.id === id
          ? { ...o, status, fulfilledAt: status === 'Fulfilled' ? new Date() : null }
          : o,
      ),
    ) // optimistic
    try {
      await updateOrderStatus({ data: { id, status } })
      setError('')
    } catch {
      if (previous) setData((rows) => rows.map((o) => (o.id === id ? previous : o)))
      setError('Could not update that order. Please try again.')
    }
  }, [])

  const [fulfillId, setFulfillId] = useState<number | null>(null)
const fulfilling = data.find((o) => o.id === fulfillId) ?? null
const [notice, setNotice] = useState('')

// Picking "Fulfilled" opens the dialog. Other statuses save right away.
const requestStatus = useCallback((id: number, status: OrderStatus) => {
  if (status === 'Fulfilled') setFulfillId(id)
  else updateStatus(id, status)
}, [updateStatus])

async function confirmFulfill(input: { id: number; tracking: string; carrier: Carrier; notify: boolean }) {
  const previous = data.find((o) => o.id === input.id)
  setData((rows) =>
    rows.map((o) =>
      o.id === input.id
        ? {
            ...o,
            status: 'Fulfilled' as const,
            fulfilledAt: new Date(),
            carrier: input.carrier,
            trackingNumber: input.tracking || null,
          }
        : o,
    ),
  )
  setFulfillId(null)
  try {
    const res = await fulfillOrder({ data: input })
    if (res.emailed) {
      setData((rows) => rows.map((o) => (o.id === input.id ? { ...o, shippedEmailAt: new Date() } : o)))
    }
    setNotice(
      res.emailed ? 'Shipping email sent.'
      : res.emailError ? `Saved, but the email didn't send: ${res.emailError}`
      : '',
    )
    setError('')
    setTimeout(() => setNotice(''), 8000)
  } catch {
    if (previous) setData((rows) => rows.map((o) => (o.id === input.id ? previous : o)))
    setError('Could not mark that order fulfilled. Please try again.')
  }
}

  async function refresh() {
    setRefreshing(true)
    try {
      setData((await listOrders()).map(toRow))
      setError('')
    } catch {
      setError('Could not refresh orders.')
    } finally {
      setRefreshing(false)
    }
  }

  const counts = useMemo(() => {
    const c: Record<OrderStatus, number> = { Unfulfilled: 0, 'In Progress': 0, Fulfilled: 0 }
    for (const o of data) c[o.status]++
    return c
  }, [data])

  const columns = useMemo<ColumnDef<Row>[]>(() => [
    {
      id: 'date', header: 'Date', accessorFn: (o) => o.ts,
      cell: ({ row }) => (
        <div className="whitespace-nowrap">
          {dateFmt.format(row.original.ts)}
          {!row.original.livemode && (
            <span className="ml-2 rounded bg-neutral-100 px-1.5 py-0.5 text-xs font-medium">TEST</span>
          )}
        </div>
      ),
    },
    {
      id: 'customer', header: 'Customer', enableSorting: false,
      accessorFn: (o) => o.name ?? '',
      cell: ({ row }) => (
        <div className="min-w-0">
          <div className="font-medium">{row.original.name ?? 'No name'}</div>
          <div className="max-w-56 truncate text-xs text-neutral-500">{row.original.email}</div>
        </div>
      ),
    },
    {
      id: 'address', header: 'Ship to', enableSorting: false,
      accessorFn: (o) => o.addressLines.join(', '),
      cell: ({ row }) => (
        <div className="flex items-start gap-1">
          <div className="max-w-60 text-sm leading-snug">
            {row.original.addressLines.length
              ? row.original.addressLines.map((l, n) => <div key={n}>{l}</div>)
              : '—'}
          </div>
          {row.original.addressLines.length > 0 && (
            <CopyButton text={row.original.addressLines.join('\n')} />
          )}
        </div>
      ),
    },
    {
      id: 'items', header: 'Items', enableSorting: false,
      accessorFn: (o) => o.itemLines.join(', '),
      cell: ({ row }) => (
        <ul className="max-w-60 space-y-0.5 text-sm">
          {row.original.itemLines.map((l, n) => <li key={n}>{l}</li>)}
        </ul>
      ),
    },
    {
      id: 'total', header: 'Total', accessorFn: (o) => o.totalCents,
      cell: ({ getValue }) => (
        <div className="text-right font-medium tabular-nums">{usd.format(getValue<number>() / 100)}</div>
      ),
    },
    {
      id: 'status', header: 'Status', enableSorting: false,
      accessorFn: (o) => o.status,
      filterFn: 'equalsString', // exact match, so "Fulfilled" doesn't also match "Unfulfilled"
      cell: ({ row }) => (
        <StatusSelect
          value={row.original.status}
          onChange={(s) => requestStatus(row.original.id, s)}
          className="h-9 w-40"
        />
      ),
    },
    // Hidden column: the only one the search box looks at.
    { id: 'search', header: '', accessorFn: (o) => o.search, enableSorting: false },
  ], [requestStatus])

  const table = useReactTable({
    data,
    columns,
    getRowId: (o) => String(o.id),
    state: {
      sorting: SORTS[sortKey],
      globalFilter,
      columnFilters: statusFilter === 'All' ? [] : [{ id: 'status', value: statusFilter }],
      columnVisibility: { search: false },
      pagination,
    },
    onPaginationChange: setPagination,
    globalFilterFn: 'includesString',
    getColumnCanGlobalFilter: (column) => column.id === 'search',
    autoResetPageIndex: false, // otherwise changing a status would jump you back to page 1
    getCoreRowModel: getCoreRowModel(),
    getFilteredRowModel: getFilteredRowModel(),
    getSortedRowModel: getSortedRowModel(),
    getPaginationRowModel: getPaginationRowModel(),
  })

  const rows = table.getRowModel().rows
  const total = table.getFilteredRowModel().rows.length
  const from = total === 0 ? 0 : pagination.pageIndex * pagination.pageSize + 1
  const to = Math.min(from + pagination.pageSize - 1, total)

  const tabs: { key: 'All' | OrderStatus; count: number }[] = [
    { key: 'All', count: data.length },
    ...STATUSES.map((s) => ({ key: s, count: counts[s] })),
  ]

  return (
    <div className="min-h-dvh bg-neutral-100 pb-[max(2.5rem,env(safe-area-inset-bottom))]">
      <div className="mx-auto max-w-6xl px-4 lg:px-8">
        <header className="flex items-end justify-between pb-4 pt-8 lg:pt-12">
          <div>
            <h1 className="text-3xl font-black tracking-tight lg:text-5xl">Orders</h1>
            <p className="mt-1 text-sm text-neutral-500">
              {counts.Unfulfilled} to ship · {counts['In Progress']} in progress
            </p>
          </div>
          <Button
            variant="outline" size="icon" aria-label="Refresh orders"
            onClick={refresh} disabled={refreshing} className="size-11 bg-white lg:size-9"
          >
            <RefreshCw className={`size-4 ${refreshing ? 'animate-spin' : ''}`} />
          </Button>
        </header>

        {/* Sticky controls */}
        <div className="sticky top-0 z-10 -mx-4 border-b border-black/5 bg-neutral-100/90 px-4 py-3 backdrop-blur lg:-mx-8 lg:px-8">
          <div className="flex gap-2">
            <div className="relative flex-1">
              <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-neutral-400" />
              <Input
                type="search"
                inputMode="search"
                placeholder="Search name, email, address, items"
                value={globalFilter}
                onChange={(e) => { setGlobalFilter(e.target.value); goFirstPage() }}
                className="h-11 bg-white pl-9"
              />
            </div>
            <Select value={sortKey} onValueChange={(v) => { setSortKey(v as SortKey); goFirstPage() }}>
              <SelectTrigger className="h-11 w-32 bg-white lg:w-44"><SelectValue /></SelectTrigger>
              <SelectContent>
                <SelectItem value="newest">Newest</SelectItem>
                <SelectItem value="oldest">Oldest</SelectItem>
                <SelectItem value="highest">Highest $</SelectItem>
              </SelectContent>
            </Select>
          </div>

          <div className="-mx-4 mt-3 flex gap-2 overflow-x-auto px-4 [scrollbar-width:none] lg:mx-0 lg:px-0">
            {tabs.map(({ key, count }) => {
              const active = statusFilter === key
              return (
                <button
                  key={key}
                  type="button"
                  onClick={() => { setStatusFilter(key); goFirstPage() }}
                  className={`flex h-10 shrink-0 items-center gap-2 whitespace-nowrap rounded-full border px-4 text-sm ${
                    active ? 'border-black bg-black text-white' : 'border-black/10 bg-white'
                  }`}
                >
                  {key !== 'All' && <span className={`size-2 rounded-full ${statusDot[key]}`} />}
                  {key}
                  <span className={`text-xs ${active ? 'opacity-70' : 'text-neutral-500'}`}>{count}</span>
                </button>
              )
            })}
          </div>
        </div>

        {error && <p className="mt-3 text-sm text-red-600">{error}</p>}

        {rows.length === 0 ? (
          <div className="mt-4 rounded-2xl border border-black/10 bg-white p-10 text-center text-neutral-500">
            No orders match.
          </div>
        ) : (
          <>
            {/* Mobile: cards */}
            <div className="mt-4 grid gap-3 lg:hidden">
              {rows.map((row) => (
                <OrderCard key={row.id} o={row.original} onStatus={requestStatus} onOpen={openOrder} />
              ))}
            </div>

            {/* Desktop: table */}
            <div className="mt-4 hidden overflow-hidden rounded-2xl border border-black/10 bg-white lg:block">
              <Table>
                <TableHeader>
                  {table.getHeaderGroups().map((hg) => (
                    <TableRow key={hg.id} className="bg-neutral-50">
                      {hg.headers.map((h) => (
                        <TableHead
                          key={h.id}
                          className={`font-semibold ${h.column.id === 'total' ? 'text-right' : ''}`}
                        >
                          {flexRender(h.column.columnDef.header, h.getContext())}
                        </TableHead>
                      ))}
                    </TableRow>
                  ))}
                </TableHeader>
                <TableBody>
                  {rows.map((row) => (
                    <TableRow
                      key={row.id}
                      tabIndex={0}
                      onClick={() => openOrder(row.original.id)}
                      onKeyDown={(e) => {
                        if (e.target === e.currentTarget && (e.key === 'Enter' || e.key === ' ')) {
                          e.preventDefault()
                          openOrder(row.original.id)
                        }
                      }}
                      className="cursor-pointer hover:bg-neutral-50 focus-visible:bg-neutral-50 focus-visible:outline-none"
                    >
                      {row.getVisibleCells().map((cell) => (
                        <TableCell key={cell.id} className="py-4 align-top">
                          {flexRender(cell.column.columnDef.cell, cell.getContext())}
                        </TableCell>
                      ))}
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>

            <div className="mt-5 flex items-center justify-between gap-3">
              <p className="text-sm text-neutral-500">
                {from}–{to} of {total}
              </p>
              <div className="flex gap-2">
                <Button
                  variant="outline" className="h-11 bg-white px-4 lg:h-9"
                  disabled={!table.getCanPreviousPage()} onClick={() => table.previousPage()}
                >
                  <ChevronLeft className="size-4" /> Prev
                </Button>
                <Button
                  variant="outline" className="h-11 bg-white px-4 lg:h-9"
                  disabled={!table.getCanNextPage()} onClick={() => table.nextPage()}
                >
                  Next <ChevronRight className="size-4" />
                </Button>
              </div>
            </div>
          </>
        )}
      </div>

      {notice && <p className="mt-3 text-sm text-green-700">{notice}</p>}

      {fulfilling && (
  <FulfillDialog
    key={fulfilling.id}
    o={fulfilling}
    onCancel={() => setFulfillId(null)}
    onConfirm={confirmFulfill}
  />
)}



      <OrderSheet o={selected} open={sheetOpen} onOpenChange={setSheetOpen} onStatus={requestStatus} />
    </div>
  )
}