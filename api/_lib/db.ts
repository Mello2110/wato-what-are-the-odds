import crypto from 'node:crypto'
import type { IncomingMessage, ServerResponse } from 'node:http'
import { Pool } from 'pg'

export interface ApiRequest extends IncomingMessage {
  body?: unknown
  query?: Record<string, string | string[] | undefined>
}

export type ApiResponse = ServerResponse

declare global {
  var __watoPgPool: Pool | undefined
}

export function getPool(): Pool {
  if (!globalThis.__watoPgPool) {
    const rawUrl =
      process.env.POSTGRES_URL ??
      process.env.POSTGRES_PRISMA_URL ??
      process.env.DATABASE_URL ??
      ''
    if (!rawUrl) {
      throw new Error('Missing POSTGRES_URL / DATABASE_URL environment variable.')
    }
    const parsed = new URL(rawUrl)
    parsed.searchParams.delete('sslmode')
    globalThis.__watoPgPool = new Pool({
      connectionString: parsed.toString(),
      ssl: { rejectUnauthorized: false },
      max: 5,
    })
  }
  return globalThis.__watoPgPool
}

function getSigningSecret(): string {
  return (
    process.env.WATO_AUTH_SECRET ||
    process.env.POSTGRES_URL ||
    process.env.DATABASE_URL ||
    'wato-fallback-secret'
  )
}

export function hashPassword(password: string, salt: string): string {
  return crypto.scryptSync(password, salt, 64).toString('hex')
}

export function verifyPassword(password: string, salt: string, storedHash: string): boolean {
  const derived = crypto.scryptSync(password, salt, 64)
  const expected = Buffer.from(storedHash, 'hex')
  return derived.length === expected.length && crypto.timingSafeEqual(derived, expected)
}

export function signToken(playerName: string): string {
  const payload = Buffer.from(
    JSON.stringify({ playerName, iat: Date.now() }),
    'utf-8',
  ).toString('base64url')
  const sig = crypto
    .createHmac('sha256', getSigningSecret())
    .update(payload)
    .digest('base64url')
  return `${payload}.${sig}`
}

export function verifyToken(token: string): { playerName: string } | null {
  const parts = token.split('.')
  if (parts.length !== 2) return null
  const [payload, sig] = parts
  const expectedSig = crypto
    .createHmac('sha256', getSigningSecret())
    .update(payload)
    .digest('base64url')
  const sigBuf = Buffer.from(sig)
  const expectedBuf = Buffer.from(expectedSig)
  if (sigBuf.length !== expectedBuf.length || !crypto.timingSafeEqual(sigBuf, expectedBuf)) {
    return null
  }
  try {
    const parsed = JSON.parse(Buffer.from(payload, 'base64url').toString('utf-8')) as {
      playerName?: string
    }
    return typeof parsed.playerName === 'string' && parsed.playerName
      ? { playerName: parsed.playerName }
      : null
  } catch {
    return null
  }
}

export function getBearerSession(req: ApiRequest): { playerName: string } | null {
  const authHeader = req.headers.authorization
  const rawToken =
    typeof authHeader === 'string' && authHeader.startsWith('Bearer ')
      ? authHeader.slice(7).trim()
      : ''
  return verifyToken(rawToken)
}

export async function readJsonBody<T>(req: ApiRequest): Promise<T> {
  if (req.body && typeof req.body === 'object') {
    return req.body as T
  }
  if (typeof req.body === 'string' && req.body.length > 0) {
    return JSON.parse(req.body) as T
  }
  const chunks: Buffer[] = []
  for await (const chunk of req) {
    chunks.push(Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk))
  }
  const raw = Buffer.concat(chunks).toString('utf-8')
  return (raw ? JSON.parse(raw) : {}) as T
}

export function sendJson(res: ApiResponse, status: number, data: unknown): void {
  res.statusCode = status
  res.setHeader('Content-Type', 'application/json')
  res.end(JSON.stringify(data))
}
