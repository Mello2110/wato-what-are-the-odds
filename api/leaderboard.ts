import crypto from 'node:crypto'
import {
  getBearerSession,
  getPool,
  readJsonBody,
  sendJson,
  type ApiRequest,
  type ApiResponse,
} from './_lib/db.ts'

const MAX_STORED_ENTRIES = 5000

interface LeaderboardStepDetail {
  game: string
  predictionLabel: string
  outcomeLabel: string
  stepProbability: number
}

interface LeaderboardRow {
  id: string
  player_name: string
  badge: string | null
  probability: number
  steps: number
  summary: string
  details: LeaderboardStepDetail[] | null
  created_at: Date | string
}

async function fetchPage(pageInput: number, pageSizeInput: number) {
  const pool = getPool()
  const pageSize = Number.isInteger(pageSizeInput) ? Math.max(1, Math.min(100, pageSizeInput)) : 100

  const countRes = await pool.query<{ total: string }>(
    'SELECT COUNT(*)::text AS total FROM wato.leaderboard_entries',
  )
  const totalCount = Math.min(MAX_STORED_ENTRIES, Number(countRes.rows[0]?.total ?? 0))
  const totalPages = Math.max(1, Math.ceil(totalCount / pageSize))
  const page = Number.isInteger(pageInput) ? Math.max(1, Math.min(totalPages, pageInput)) : 1
  const offset = (page - 1) * pageSize

  const rowsRes = await pool.query<LeaderboardRow>(
    `SELECT id, player_name, badge, probability, steps, summary, details, created_at
     FROM wato.leaderboard_entries
     ORDER BY probability ASC, steps DESC, created_at ASC
     LIMIT $1 OFFSET $2`,
    [pageSize, offset],
  )

  let cutoffProbability: number | null = null
  if (totalCount >= MAX_STORED_ENTRIES) {
    const cutoffRes = await pool.query<{ probability: number }>(
      `SELECT probability
       FROM wato.leaderboard_entries
       ORDER BY probability ASC, steps DESC, created_at ASC
       OFFSET $1 LIMIT 1`,
      [MAX_STORED_ENTRIES - 1],
    )
    cutoffProbability = cutoffRes.rows[0]?.probability ?? null
  }

  return {
    entries: rowsRes.rows.map((r) => ({
      id: r.id,
      playerName: r.player_name,
      badge: r.badge || undefined,
      probability: r.probability,
      steps: r.steps,
      summary: r.summary,
      details: r.details ?? undefined,
      createdAt:
        r.created_at instanceof Date ? r.created_at.toISOString() : String(r.created_at),
    })),
    page,
    pageSize,
    totalCount,
    totalPages,
    cutoffProbability,
  }
}

export default async function handler(req: ApiRequest, res: ApiResponse) {
  if (req.method === 'GET') {
    const urlObj = new URL(req.url || '/', 'http://localhost')
    const rawPage = Number(urlObj.searchParams.get('page') ?? '1')
    const rawPageSize = Number(urlObj.searchParams.get('pageSize') ?? '100')
    const pageData = await fetchPage(rawPage, rawPageSize)
    return sendJson(res, 200, pageData)
  }

  if (req.method === 'POST') {
    try {
      const session = getBearerSession(req)
      if (!session) {
        return sendJson(res, 401, { error: 'Nicht angemeldet.' })
      }

      const body = await readJsonBody<{
        probability?: unknown
        steps?: unknown
        summary?: unknown
        badge?: unknown
        details?: unknown
      }>(req)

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

      const pool = getPool()
      const id = crypto.randomUUID()
      const createdAt = new Date().toISOString()

      await pool.query(
        `INSERT INTO wato.leaderboard_entries (id, player_name, badge, probability, steps, summary, details, created_at)
         VALUES ($1, $2, $3, $4, $5, $6, $7::jsonb, $8::timestamptz)`,
        [id, session.playerName, badge || null, probability, steps, summary, JSON.stringify(details), createdAt],
      )

      // Prune anything beyond top MAX_STORED_ENTRIES
      await pool.query(
        `DELETE FROM wato.leaderboard_entries
         WHERE id IN (
           SELECT id FROM wato.leaderboard_entries
           ORDER BY probability ASC, steps DESC, created_at ASC
           OFFSET $1
         )`,
        [MAX_STORED_ENTRIES],
      )

      const rankRes = await pool.query<{ rank: string }>(
        `SELECT rank::text FROM (
           SELECT id, ROW_NUMBER() OVER (ORDER BY probability ASC, steps DESC, created_at ASC) AS rank
           FROM wato.leaderboard_entries
         ) ranked
         WHERE id = $1
         LIMIT 1`,
        [id],
      )
      const rankNum = rankRes.rows[0] ? Number(rankRes.rows[0].rank) : null
      const qualified = rankNum !== null && rankNum <= MAX_STORED_ENTRIES
      const pageData = await fetchPage(1, 100)

      return sendJson(res, 200, {
        entryId: qualified ? id : null,
        qualified,
        rank: qualified ? rankNum : null,
        cutoffProbability: pageData.cutoffProbability,
        pageData,
      })
    } catch {
      return sendJson(res, 400, { error: 'Ungültige Anfrage.' })
    }
  }

  return sendJson(res, 405, { error: 'Method not allowed.' })
}
