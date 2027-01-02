import { createRemoteJWKSet, jwtVerify } from 'jose'
import { getRequestHeader } from '@tanstack/react-start/server'

let jwks: ReturnType<typeof createRemoteJWKSet> | undefined

export async function requireAdmin() {
  if (process.env.NODE_ENV === 'development') return 'dev' // no Access locally

  const team = process.env.TEAM_DOMAIN // https://<your-team>.cloudflareaccess.com
  const aud = process.env.POLICY_AUD
  if (!team || !aud) throw new Error('Access is not configured')

  const cookie = getRequestHeader('cookie') ?? ''
  const token =
    getRequestHeader('cf-access-jwt-assertion') ??
    cookie.match(/(?:^|;\s*)CF_Authorization=([^;]+)/)?.[1]
  if (!token) throw new Error('Unauthorized')

  jwks ??= createRemoteJWKSet(new URL(`${team}/cdn-cgi/access/certs`))
  try {
    const { payload } = await jwtVerify(token, jwks, { issuer: team, audience: aud })
    return String(payload.email ?? 'unknown')
  } catch {
    throw new Error('Unauthorized')
  }
}