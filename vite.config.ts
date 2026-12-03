import crypto from 'node:crypto'
import fs from 'node:fs'
import path from 'node:path'
import react from '@vitejs/plugin-react'
import { defineConfig, type Plugin } from 'vite'

interface LeaderboardStepDetail {
  game: string
  predictionLabel: string
  outcomeLabel: string
  stepProbability: number
}

interface LeaderboardEntry {
  id: string
  playerName: string
  badge?: string
  probability: number
  steps: number
  summary: string
  details?: LeaderboardStepDetail[]
  createdAt: string
}

interface StoredProfileRecord {
  normalizedName: string
  unlockedIds: string[]
  stats: {
    runsPlayed: number
    totalHits: number
    bestProbability: number | null
    totalMoves?: number
    sumStepProbability?: number
  }
  cosmetics: {
    theme: string
    coinSkin: string
    diceSkin: string
    cardBack: string
    charm: string
    badge: string
    customStudio: {
      enabled: boolean
      accentHex: string
      glassOpacity: number
      glassBlur: number
    }
  }
}

interface UserRecord {
  playerName: string
  normalizedName: string
  salt: string
  passwordHash: string
  createdAt: string
}

const DATA_DIR = path.resolve(process.cwd(), 'data')
const LEADERBOARD_FILE = path.join(DATA_DIR, 'leaderboard.json')
const USERS_FILE = path.join(DATA_DIR, 'users.json')
const PROFILES_FILE = path.join(DATA_DIR, 'profiles.json')
const SECRET_FILE = path.join(DATA_DIR, 'secret.key')
const MAX_STORED_ENTRIES = 5000
const MAX_RETURNED_ENTRIES = 100

function ensureDataDir(): void {
  fs.mkdirSync(DATA_DIR, { recursive: true })
}

function getSigningSecret(): string {
  ensureDataDir()
  if (fs.existsSync(SECRET_FILE)) {
    const existing = fs.readFileSync(SECRET_FILE, 'utf-8').trim()
    if (existing) return existing
  }
  const secret = crypto.randomBytes(32).toString('hex')
  fs.writeFileSync(SECRET_FILE, secret, 'utf-8')
  return secret
}

function signToken(playerName: string): string {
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

function verifyToken(token: string): { playerName: string } | null {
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

function hashPassword(password: string, salt: string): string {
  return crypto.scryptSync(password, salt, 64).toString('hex')
}

function verifyPassword(password: string, salt: string, storedHash: string): boolean {
  const derived = crypto.scryptSync(password, salt, 64)
  const expected = Buffer.from(storedHash, 'hex')
  return derived.length === expected.length && crypto.timingSafeEqual(derived, expected)
}

function readJsonArray<T>(filePath: string): T[] {
  try {
    if (!fs.existsSync(filePath)) return []
    const parsed = JSON.parse(fs.readFileSync(filePath, 'utf-8'))
    return Array.isArray(parsed) ? (parsed as T[]) : []
  } catch {
    return []
  }
}

function writeJsonArray<T>(filePath: string, data: T[]): void {
  ensureDataDir()
  fs.writeFileSync(filePath, JSON.stringify(data, null, 2), 'utf-8')
}

function sortLeaderboard(entries: LeaderboardEntry[]): LeaderboardEntry[] {
  return [...entries].sort((a, b) => {
    if (a.probability !== b.probability) return a.probability - b.probability
    if (b.steps !== a.steps) return b.steps - a.steps
    return new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime()
  })
}

function readBody(req: { on: (ev: string, cb: (chunk: Buffer) => void) => void }): Promise<string> {
  return new Promise((resolve) => {
    const chunks: Buffer[] = []
    req.on('data', (chunk) => chunks.push(chunk))
    req.on('end', () => resolve(Buffer.concat(chunks).toString('utf-8')))
  })
}

function sendJson(
  res: {
    statusCode: number
    setHeader: (k: string, v: string) => void
    end: (body?: string) => void
  },
  status: number,
  data: unknown,
): void {
  res.statusCode = status
  res.setHeader('Content-Type', 'application/json')
  res.end(JSON.stringify(data))
}

function leaderboardApiPlugin(): Plugin {
  const attachMiddleware = (middlewares: {
    use: (
      path: string,
      handler: (
        req: {
          method?: string
          url?: string
          headers: Record<string, string | string[] | undefined>
          on: (ev: string, cb: (chunk: Buffer) => void) => void
        },
        res: {
          statusCode: number
          setHeader: (k: string, v: string) => void
          end: (body?: string) => void
        },
        next: () => void,
      ) => void,
    ) => void
  }) => {
    middlewares.use('/api/auth/register', async (req, res, next) => {
      if (req.method !== 'POST') return next()
      try {
        const body = JSON.parse(await readBody(req)) as {
          playerName?: unknown
          password?: unknown
        }
        const playerName =
          typeof body.playerName === 'string' ? body.playerName.trim().slice(0, 24) : ''
        const password = typeof body.password === 'string' ? body.password : ''

        if (playerName.length < 2) {
          return sendJson(res, 400, { error: 'Spielername muss mindestens 2 Zeichen lang sein.' })
        }
        if (password.length < 4) {
          return sendJson(res, 400, { error: 'Passwort muss mindestens 4 Zeichen lang sein.' })
        }

        const normalizedName = playerName.toLowerCase()
        const users = readJsonArray<UserRecord>(USERS_FILE)
        if (users.some((u) => u.normalizedName === normalizedName)) {
          return sendJson(res, 409, { error: 'Dieser Spielername ist bereits vergeben.' })
        }

        const salt = crypto.randomBytes(16).toString('hex')
        const user: UserRecord = {
          playerName,
          normalizedName,
          salt,
          passwordHash: hashPassword(password, salt),
          createdAt: new Date().toISOString(),
        }
        writeJsonArray(USERS_FILE, [...users, user])

        return sendJson(res, 201, {
          playerName: user.playerName,
          token: signToken(user.playerName),
        })
      } catch {
        return sendJson(res, 400, { error: 'Ungültige Registrierungsdaten.' })
      }
    })

    middlewares.use('/api/auth/login', async (req, res, next) => {
      if (req.method !== 'POST') return next()
      try {
        const body = JSON.parse(await readBody(req)) as {
          playerName?: unknown
          password?: unknown
        }
        const playerName =
          typeof body.playerName === 'string' ? body.playerName.trim().slice(0, 24) : ''
        const password = typeof body.password === 'string' ? body.password : ''

        const normalizedName = playerName.toLowerCase()
        const users = readJsonArray<UserRecord>(USERS_FILE)
        const user = users.find((u) => u.normalizedName === normalizedName)

        if (!user || !verifyPassword(password, user.salt, user.passwordHash)) {
          return sendJson(res, 401, { error: 'Spielername oder Passwort falsch.' })
        }

        return sendJson(res, 200, {
          playerName: user.playerName,
          token: signToken(user.playerName),
        })
      } catch {
        return sendJson(res, 400, { error: 'Ungültige Login-Daten.' })
      }
    })

    middlewares.use('/api/profile', async (req, res, next) => {
      const authHeader = req.headers.authorization
      const rawToken =
        typeof authHeader === 'string' && authHeader.startsWith('Bearer ')
          ? authHeader.slice(7).trim()
          : ''
      const session = verifyToken(rawToken)
      if (!session) {
        return sendJson(res, 401, { error: 'Nicht angemeldet.' })
      }

      const normalizedName = session.playerName.toLowerCase()
      const profiles = readJsonArray<StoredProfileRecord>(PROFILES_FILE)

      if (req.method === 'GET') {
        const found = profiles.find((p) => p.normalizedName === normalizedName)
        return sendJson(res, 200, { profile: found ?? null })
      }

      if (req.method === 'POST') {
        try {
          const body = JSON.parse(await readBody(req)) as Partial<StoredProfileRecord>
          const record: StoredProfileRecord = {
            normalizedName,
            unlockedIds: Array.isArray(body.unlockedIds)
              ? body.unlockedIds.filter((x): x is string => typeof x === 'string').slice(0, 64)
              : [],
            stats: {
              runsPlayed: Number(body.stats?.runsPlayed) || 0,
              totalHits: Number(body.stats?.totalHits) || 0,
              bestProbability:
                typeof body.stats?.bestProbability === 'number'
                  ? body.stats.bestProbability
                  : null,
              totalMoves: Math.max(0, Number(body.stats?.totalMoves) || 0),
              sumStepProbability: Math.max(0, Number(body.stats?.sumStepProbability) || 0),
            },
            cosmetics: {
              theme: typeof body.cosmetics?.theme === 'string' ? body.cosmetics.theme : 'vintage-rose',
              coinSkin:
                typeof body.cosmetics?.coinSkin === 'string'
                  ? body.cosmetics.coinSkin
                  : 'brushed-rose',
              diceSkin:
                typeof body.cosmetics?.diceSkin === 'string'
                  ? body.cosmetics.diceSkin
                  : 'studio-glass',
              cardBack:
                typeof body.cosmetics?.cardBack === 'string'
                  ? body.cosmetics.cardBack
                  : 'minimal-52',
              charm: typeof body.cosmetics?.charm === 'string' ? body.cosmetics.charm : 'none',
              badge: typeof body.cosmetics?.badge === 'string' ? body.cosmetics.badge.slice(0, 24) : '',
              customStudio: {
                enabled: Boolean(body.cosmetics?.customStudio?.enabled),
                accentHex:
                  typeof body.cosmetics?.customStudio?.accentHex === 'string'
                    ? body.cosmetics.customStudio.accentHex.slice(0, 16)
                    : '#dfa5b1',
                glassOpacity: Math.max(
                  0.2,
                  Math.min(0.9, Number(body.cosmetics?.customStudio?.glassOpacity) || 0.58),
                ),
                glassBlur: Math.max(
                  4,
                  Math.min(36, Number(body.cosmetics?.customStudio?.glassBlur) || 22),
                ),
              },
            },
          }

          const updated = [...profiles.filter((p) => p.normalizedName !== normalizedName), record]
          writeJsonArray(PROFILES_FILE, updated)
          return sendJson(res, 200, { profile: record })
        } catch {
          return sendJson(res, 400, { error: 'Profil konnte nicht gespeichert werden.' })
        }
      }

      next()
    })

    middlewares.use('/api/players', async (req, res, next) => {
      if (req.method !== 'GET') return next()
      const urlObj = new URL(req.url || '/', 'http://localhost')
      const rawName = (urlObj.searchParams.get('name') ?? '').trim()
      if (!rawName) {
        return sendJson(res, 400, { error: 'Spielername fehlt.' })
      }
      const normalized = rawName.toLowerCase()
      const users = readJsonArray<UserRecord>(USERS_FILE)
      const user = users.find((u) => u.normalizedName === normalized)
      const profiles = readJsonArray<StoredProfileRecord>(PROFILES_FILE)
      const prof = profiles.find((p) => p.normalizedName === normalized)

      const totalMoves = Number(prof?.stats?.totalMoves) || 0
      const sumStepProb = Number(prof?.stats?.sumStepProbability) || 0
      const avgMoveProbability =
        totalMoves > 0 && sumStepProb > 0 ? sumStepProb / totalMoves : null

      return sendJson(res, 200, {
        player: {
          playerName: user?.playerName ?? rawName,
          badge: prof?.cosmetics?.badge ?? '',
          unlockedIds: prof?.unlockedIds ?? [],
          runsPlayed: prof?.stats?.runsPlayed ?? 0,
          totalHits: prof?.stats?.totalHits ?? 0,
          bestProbability: prof?.stats?.bestProbability ?? null,
          avgMoveProbability,
        },
      })
    })

    middlewares.use('/api/leaderboard', async (req, res, next) => {
      if (req.method === 'GET') {
        const urlObj = new URL(req.url || '/', 'http://localhost')
        const rawPage = Number(urlObj.searchParams.get('page') ?? '1')
        const rawPageSize = Number(urlObj.searchParams.get('pageSize') ?? '100')
        const pageSize = Number.isInteger(rawPageSize)
          ? Math.max(1, Math.min(100, rawPageSize))
          : 100

        const sorted = sortLeaderboard(readJsonArray<LeaderboardEntry>(LEADERBOARD_FILE)).slice(
          0,
          MAX_STORED_ENTRIES,
        )
        const totalCount = sorted.length
        const totalPages = Math.max(1, Math.ceil(totalCount / pageSize))
        const page = Number.isInteger(rawPage) ? Math.max(1, Math.min(totalPages, rawPage)) : 1
        const start = (page - 1) * pageSize
        const cutoffProbability =
          sorted.length >= MAX_STORED_ENTRIES ? sorted[sorted.length - 1].probability : null

        return sendJson(res, 200, {
          entries: sorted.slice(start, start + pageSize),
          page,
          pageSize,
          totalCount,
          totalPages,
          cutoffProbability,
        })
      }

      if (req.method === 'POST') {
        try {
          const authHeader = req.headers.authorization
          const rawToken =
            typeof authHeader === 'string' && authHeader.startsWith('Bearer ')
              ? authHeader.slice(7).trim()
              : ''
          const session = verifyToken(rawToken)
          if (!session) {
            return sendJson(res, 401, { error: 'Nicht angemeldet.' })
          }

          const body = JSON.parse(await readBody(req)) as {
            probability?: unknown
            steps?: unknown
            summary?: unknown
            badge?: unknown
            details?: unknown
          }
          const probability = Number(body.probability)
          const steps = Number(body.steps)
          const summary = typeof body.summary === 'string' ? body.summary.slice(0, 160) : ''
          const badge = typeof body.badge === 'string' ? body.badge.trim().slice(0, 24) : ''
          const details: LeaderboardStepDetail[] = Array.isArray(body.details)
            ? body.details
                .slice(0, 50)
                .filter(
                  (d): d is LeaderboardStepDetail =>
                    typeof d === 'object' &&
                    d !== null &&
                    typeof (d as LeaderboardStepDetail).game === 'string' &&
                    typeof (d as LeaderboardStepDetail).predictionLabel === 'string' &&
                    typeof (d as LeaderboardStepDetail).outcomeLabel === 'string' &&
                    Number.isFinite(Number((d as LeaderboardStepDetail).stepProbability)),
                )
                .map((d) => ({
                  game: d.game.slice(0, 16),
                  predictionLabel: d.predictionLabel.slice(0, 80),
                  outcomeLabel: d.outcomeLabel.slice(0, 80),
                  stepProbability: Number(d.stepProbability),
                }))
            : []

          if (
            !Number.isFinite(probability) ||
            probability <= 0 ||
            probability >= 0.5 ||
            !Number.isInteger(steps) ||
            steps < 1
          ) {
            return sendJson(res, 400, {
              error: 'Nur Runs mit einer Wahrscheinlichkeit unter 50 % werden gewertet.',
            })
          }

          const current = sortLeaderboard(readJsonArray<LeaderboardEntry>(LEADERBOARD_FILE)).slice(
            0,
            MAX_STORED_ENTRIES,
          )
          const cutoffBefore =
            current.length >= MAX_STORED_ENTRIES
              ? current[current.length - 1].probability
              : null

          if (cutoffBefore !== null && probability >= cutoffBefore) {
            return sendJson(res, 200, {
              entry: null,
              rank: null,
              qualified: false,
              cutoffProbability: cutoffBefore,
              entries: current.slice(0, MAX_RETURNED_ENTRIES),
            })
          }

          const entry: LeaderboardEntry = {
            id: `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
            playerName: session.playerName,
            badge: badge || undefined,
            probability,
            steps,
            summary,
            details: details.length > 0 ? details : undefined,
            createdAt: new Date().toISOString(),
          }

          const entries = sortLeaderboard([...current, entry]).slice(0, MAX_STORED_ENTRIES)
          writeJsonArray(LEADERBOARD_FILE, entries)
          const idx = entries.findIndex((e) => e.id === entry.id)
          const rank = idx >= 0 ? idx + 1 : null
          const cutoffProbability =
            entries.length >= MAX_STORED_ENTRIES ? entries[entries.length - 1].probability : null

          return sendJson(res, 201, {
            entry,
            rank,
            qualified: rank !== null,
            improved: true,
            cutoffProbability,
            entries: entries.slice(0, MAX_RETURNED_ENTRIES),
          })
        } catch {
          return sendJson(res, 400, { error: 'Fehler beim Verarbeiten der Anfrage.' })
        }
      }

      next()
    })
  }

  return {
    name: 'leaderboard-api',
    configureServer(server) {
      attachMiddleware(server.middlewares)
    },
    configurePreviewServer(server) {
      attachMiddleware(server.middlewares)
    },
  }
}

export default defineConfig({
  plugins: [react(), leaderboardApiPlugin()],
})
