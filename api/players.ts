import { getPool, sendJson, type ApiRequest, type ApiResponse } from './_lib/db.ts'

export default async function handler(req: ApiRequest, res: ApiResponse) {
  if (req.method !== 'GET') {
    return sendJson(res, 405, { error: 'Method not allowed.' })
  }

  const urlObj = new URL(req.url || '/', 'http://localhost')
  const rawName = (urlObj.searchParams.get('name') ?? '').trim()
  if (!rawName) {
    return sendJson(res, 400, { error: 'Spielername fehlt.' })
  }

  const normalized = rawName.toLowerCase()
  const pool = getPool()

  const userRes = await pool.query<{ player_name: string }>(
    'SELECT player_name FROM wato.users WHERE normalized_name = $1 LIMIT 1',
    [normalized],
  )
  const profRes = await pool.query<{
    unlocked_ids: string[]
    stats: {
      runsPlayed?: number
      totalHits?: number
      bestProbability?: number | null
      totalMoves?: number
      sumStepProbability?: number
    }
    cosmetics: { badge?: string }
  }>('SELECT unlocked_ids, stats, cosmetics FROM wato.profiles WHERE normalized_name = $1 LIMIT 1', [
    normalized,
  ])

  const prof = profRes.rows[0]
  const totalMoves = Number(prof?.stats?.totalMoves) || 0
  const sumStepProb = Number(prof?.stats?.sumStepProbability) || 0
  const avgMoveProbability = totalMoves > 0 && sumStepProb > 0 ? sumStepProb / totalMoves : null

  return sendJson(res, 200, {
    player: {
      playerName: userRes.rows[0]?.player_name ?? rawName,
      badge: prof?.cosmetics?.badge ?? '',
      unlockedIds: prof?.unlocked_ids ?? [],
      runsPlayed: prof?.stats?.runsPlayed ?? 0,
      totalHits: prof?.stats?.totalHits ?? 0,
      bestProbability: prof?.stats?.bestProbability ?? null,
      avgMoveProbability,
    },
  })
}
