import crypto from 'node:crypto'
import {
  getPool,
  hashPassword,
  readJsonBody,
  sendJson,
  signToken,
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

    if (playerName.length < 2) {
      return sendJson(res, 400, { error: 'Spielername muss mindestens 2 Zeichen lang sein.' })
    }
    if (password.length < 4) {
      return sendJson(res, 400, { error: 'Passwort muss mindestens 4 Zeichen lang sein.' })
    }

    const normalizedName = playerName.toLowerCase()
    const pool = getPool()

    const existing = await pool.query<{ normalized_name: string }>(
      'SELECT normalized_name FROM wato.users WHERE normalized_name = $1 LIMIT 1',
      [normalizedName],
    )
    if (existing.rows.length > 0) {
      return sendJson(res, 409, { error: 'Dieser Spielername ist bereits vergeben.' })
    }

    const salt = crypto.randomBytes(16).toString('hex')
    const passwordHash = hashPassword(password, salt)

    await pool.query(
      'INSERT INTO wato.users (normalized_name, player_name, salt, password_hash) VALUES ($1, $2, $3, $4)',
      [normalizedName, playerName, salt, passwordHash],
    )

    return sendJson(res, 201, {
      playerName,
      token: signToken(playerName),
    })
  } catch {
    return sendJson(res, 400, { error: 'Ungültige Registrierungsdaten.' })
  }
}
