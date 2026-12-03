import {
  getBearerSession,
  getPool,
  readJsonBody,
  sendJson,
  type ApiRequest,
  type ApiResponse,
} from './_lib/db.ts'

interface ProfilePayload {
  unlockedIds?: unknown
  stats?: {
    runsPlayed?: unknown
    totalHits?: unknown
    bestProbability?: unknown
    totalMoves?: unknown
    sumStepProbability?: unknown
  }
  cosmetics?: {
    theme?: unknown
    coinSkin?: unknown
    diceSkin?: unknown
    cardBack?: unknown
    charm?: unknown
    badge?: unknown
    customStudio?: {
      enabled?: unknown
      accentHex?: unknown
      glassOpacity?: unknown
      glassBlur?: unknown
    }
  }
}

export default async function handler(req: ApiRequest, res: ApiResponse) {
  const session = getBearerSession(req)
  if (!session) {
    return sendJson(res, 401, { error: 'Nicht angemeldet.' })
  }

  const normalizedName = session.playerName.toLowerCase()
  const pool = getPool()

  if (req.method === 'GET') {
    const result = await pool.query<{
      unlocked_ids: string[]
      stats: Record<string, unknown>
      cosmetics: Record<string, unknown>
    }>(
      'SELECT unlocked_ids, stats, cosmetics FROM wato.profiles WHERE normalized_name = $1 LIMIT 1',
      [normalizedName],
    )
    const row = result.rows[0]
    if (!row) {
      return sendJson(res, 200, { profile: null })
    }
    return sendJson(res, 200, {
      profile: {
        normalizedName,
        unlockedIds: row.unlocked_ids ?? [],
        stats: row.stats ?? {},
        cosmetics: row.cosmetics ?? {},
      },
    })
  }

  if (req.method === 'POST') {
    try {
      const body = await readJsonBody<ProfilePayload>(req)
      const unlockedIds = Array.isArray(body.unlockedIds)
        ? body.unlockedIds.filter((x): x is string => typeof x === 'string').slice(0, 64)
        : []
      const stats = {
        runsPlayed: Number(body.stats?.runsPlayed) || 0,
        totalHits: Number(body.stats?.totalHits) || 0,
        bestProbability:
          typeof body.stats?.bestProbability === 'number' ? body.stats.bestProbability : null,
        totalMoves: Math.max(0, Number(body.stats?.totalMoves) || 0),
        sumStepProbability: Math.max(0, Number(body.stats?.sumStepProbability) || 0),
      }
      const cosmetics = {
        theme: typeof body.cosmetics?.theme === 'string' ? body.cosmetics.theme : 'vintage-rose',
        coinSkin:
          typeof body.cosmetics?.coinSkin === 'string' ? body.cosmetics.coinSkin : 'brushed-rose',
        diceSkin:
          typeof body.cosmetics?.diceSkin === 'string' ? body.cosmetics.diceSkin : 'studio-glass',
        cardBack:
          typeof body.cosmetics?.cardBack === 'string' ? body.cosmetics.cardBack : 'minimal-52',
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
      }

      await pool.query(
        `INSERT INTO wato.profiles (normalized_name, unlocked_ids, stats, cosmetics, updated_at)
         VALUES ($1, $2::jsonb, $3::jsonb, $4::jsonb, now())
         ON CONFLICT (normalized_name) DO UPDATE SET
           unlocked_ids = EXCLUDED.unlocked_ids,
           stats = EXCLUDED.stats,
           cosmetics = EXCLUDED.cosmetics,
           updated_at = now()`,
        [normalizedName, JSON.stringify(unlockedIds), JSON.stringify(stats), JSON.stringify(cosmetics)],
      )

      return sendJson(res, 200, {
        profile: {
          normalizedName,
          unlockedIds,
          stats,
          cosmetics,
        },
      })
    } catch {
      return sendJson(res, 400, { error: 'Profil konnte nicht gespeichert werden.' })
    }
  }

  return sendJson(res, 405, { error: 'Method not allowed.' })
}
