import { createFileRoute } from '@tanstack/react-router'

export const Route = createFileRoute('/api/location')({
  server: {
    handlers: {
      GET: async ({ request }) => {
  const cf = (request as any).cf
  return Response.json(
    { country: cf?.country ?? 'US', zip: cf?.postalCode ?? '' },
    { headers: { 'Cache-Control': 'private, no-store' } },
  )
},
    }
}
})