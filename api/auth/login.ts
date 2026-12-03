import {
  getPool,
  readJsonBody,
  sendJson,
  signToken,
  verifyPassword,
  type ApiRequest,
  type ApiResponse,
} from '../_lib/db.ts'

export default async function handler(req: ApiRequest, res: ApiResponse) {
  if (req.method !== 'POST') {
    return sendJson(res, 405, { error: 'Method not allowed.' })
  }

  try {
    const body = await readJsonBody<{ playerName?: unknown; password?: unknown }>(req)
    const playerName =
      typeof body.playerName === 'string' ? body.playerName.trim().slice(0, 24) : ''
    const password = typeof body.password === 'string' ? body.password : ''

    const normalizedName = playerName.toLowerCase()
    const pool = getPool()
    const result = await pool.query<{
      player_name: string
      salt: string
      password_hash: string
    }>(
      'SELECT player_name, salt, password_hash FROM wato.users WHERE normalized_name = $1 LIMIT 1',
      [normalizedName],
    )

    const user = result.rows[0]
    if (!user || !verifyPassword(password, user.salt, user.password_hash)) {
      return sendJson(res, 401, { error: 'Spielername oder Passwort falsch.' })
    }

    return sendJson(res, 200, {
      playerName: user.player_name,
      token: signToken(user.player_name),
    })
  } catch {
    return sendJson(res, 400, { error: 'Ungültige Login-Daten.' })
  }
}
