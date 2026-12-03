import { DEFAULT_PROFILE } from './progression'
import type {
  LeaderboardEntry,
  LeaderboardStepDetail,
  PlayerProfile,
  PublicPlayerProfile,
} from './types'

const LOCAL_STORAGE_KEY = 'wato_leaderboard_v1'
const LOCAL_PROFILE_KEY_PREFIX = 'wato_profile_v1_'
const SESSION_STORAGE_KEY = 'wato_session_v1'
export const LEADERBOARD_CAP = 5000
export const MIN_PROBABILITY_EXCLUSIVE = 0.5
export const DEFAULT_PAGE_SIZE = 100

export interface PlayerSession {
  playerName: string
  token: string
}

export interface LeaderboardPage {
  entries: LeaderboardEntry[]
  page: number
  pageSize: number
  totalCount: number
  totalPages: number
}

export function loadSavedSession(): PlayerSession | null {
  try {
    const raw = localStorage.getItem(SESSION_STORAGE_KEY)
    if (!raw) return null
    const parsed = JSON.parse(raw) as Partial<PlayerSession>
    if (typeof parsed.playerName === 'string' && typeof parsed.token === 'string') {
      return { playerName: parsed.playerName, token: parsed.token }
    }
    return null
  } catch {
    return null
  }
}

export function saveSession(session: PlayerSession | null): void {
  try {
    if (!session) {
      localStorage.removeItem(SESSION_STORAGE_KEY)
    } else {
      localStorage.setItem(SESSION_STORAGE_KEY, JSON.stringify(session))
    }
  } catch {
    // ignore storage errors
  }
}

export async function authenticatePlayer(
  mode: 'register' | 'login',
  playerName: string,
  password: string,
): Promise<{ session?: PlayerSession; error?: string }> {
  const endpoint = mode === 'register' ? '/api/auth/register' : '/api/auth/login'
  try {
    const res = await fetch(endpoint, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ playerName, password }),
    })
    const data = (await res.json()) as { playerName?: string; token?: string; error?: string }
    if (!res.ok || !data.playerName || !data.token) {
      return { error: data.error ?? 'Anmeldung fehlgeschlagen.' }
    }
    const session: PlayerSession = { playerName: data.playerName, token: data.token }
    saveSession(session)
    return { session }
  } catch {
    return { error: 'Server nicht erreichbar.' }
  }
}

function readLocalLeaderboard(): LeaderboardEntry[] {
  try {
    const raw = localStorage.getItem(LOCAL_STORAGE_KEY)
    if (!raw) return []
    const parsed = JSON.parse(raw)
    return Array.isArray(parsed) ? parsed : []
  } catch {
    return []
  }
}

function writeLocalLeaderboard(entries: LeaderboardEntry[]): void {
  try {
    localStorage.setItem(LOCAL_STORAGE_KEY, JSON.stringify(entries))
  } catch {
    // ignore storage quota errors
  }
}

function sortEntries(entries: LeaderboardEntry[]): LeaderboardEntry[] {
  return [...entries].sort((a, b) => {
    if (a.probability !== b.probability) return a.probability - b.probability
    if (b.steps !== a.steps) return b.steps - a.steps
    return new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime()
  })
}

export async function fetchLeaderboard(
  page = 1,
  pageSize = DEFAULT_PAGE_SIZE,
): Promise<LeaderboardPage> {
  try {
    const res = await fetch(`/api/leaderboard?page=${page}&pageSize=${pageSize}`)
    if (res.ok) {
      const data = (await res.json()) as LeaderboardPage
      if (Array.isArray(data.entries)) {
        return {
          entries: data.entries,
          page: data.page ?? page,
          pageSize: data.pageSize ?? pageSize,
          totalCount: data.totalCount ?? data.entries.length,
          totalPages: data.totalPages ?? 1,
        }
      }
    }
  } catch {
    // fallback to localStorage
  }

  const all = sortEntries(readLocalLeaderboard()).slice(0, LEADERBOARD_CAP)
  const totalCount = all.length
  const totalPages = Math.max(1, Math.ceil(totalCount / pageSize))
  const safePage = Math.max(1, Math.min(totalPages, page))
  const start = (safePage - 1) * pageSize

  return {
    entries: all.slice(start, start + pageSize),
    page: safePage,
    pageSize,
    totalCount,
    totalPages,
  }
}

export async function fetchPlayerProfile(
  token: string,
  playerName: string,
): Promise<PlayerProfile> {
  const localKey = `${LOCAL_PROFILE_KEY_PREFIX}${playerName.toLowerCase()}`
  try {
    const res = await fetch('/api/profile', {
      headers: { Authorization: `Bearer ${token}` },
    })
    if (res.ok) {
      const data = (await res.json()) as { profile: PlayerProfile | null }
      if (data.profile) {
        const merged: PlayerProfile = {
          unlockedIds: data.profile.unlockedIds ?? [],
          stats: { ...DEFAULT_PROFILE.stats, ...data.profile.stats },
          cosmetics: {
            ...DEFAULT_PROFILE.cosmetics,
            ...data.profile.cosmetics,
            customStudio: {
              ...DEFAULT_PROFILE.cosmetics.customStudio,
              ...data.profile.cosmetics?.customStudio,
            },
          },
        }
        try {
          localStorage.setItem(localKey, JSON.stringify(merged))
        } catch {
          // ignore
        }
        return merged
      }
    }
  } catch {
    // fallback to localStorage
  }

  try {
    const raw = localStorage.getItem(localKey)
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<PlayerProfile>
      return {
        unlockedIds: parsed.unlockedIds ?? [],
        stats: { ...DEFAULT_PROFILE.stats, ...parsed.stats },
        cosmetics: {
          ...DEFAULT_PROFILE.cosmetics,
          ...parsed.cosmetics,
          customStudio: {
            ...DEFAULT_PROFILE.cosmetics.customStudio,
            ...parsed.cosmetics?.customStudio,
          },
        },
      }
    }
  } catch {
    // ignore
  }
  return DEFAULT_PROFILE
}

export async function fetchPublicPlayerProfile(
  playerName: string,
): Promise<PublicPlayerProfile | null> {
  const trimmed = playerName.trim()
  if (!trimmed) return null
  try {
    const res = await fetch(`/api/players?name=${encodeURIComponent(trimmed)}`)
    if (res.ok) {
      const data = (await res.json()) as { player?: PublicPlayerProfile }
      if (data.player) return data.player
    }
  } catch {
    // fallback to localStorage
  }

  try {
    const raw = localStorage.getItem(`${LOCAL_PROFILE_KEY_PREFIX}${trimmed.toLowerCase()}`)
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<PlayerProfile>
      const totalMoves = parsed.stats?.totalMoves ?? 0
      const sumStepProb = parsed.stats?.sumStepProbability ?? 0
      return {
        playerName: trimmed,
        badge: parsed.cosmetics?.badge ?? '',
        unlockedIds: parsed.unlockedIds ?? [],
        runsPlayed: parsed.stats?.runsPlayed ?? 0,
        totalHits: parsed.stats?.totalHits ?? 0,
        bestProbability: parsed.stats?.bestProbability ?? null,
        avgMoveProbability: totalMoves > 0 && sumStepProb > 0 ? sumStepProb / totalMoves : null,
      }
    }
  } catch {
    // ignore
  }
  return null
}

export async function savePlayerProfile(
  token: string,
  playerName: string,
  profile: PlayerProfile,
): Promise<void> {
  const localKey = `${LOCAL_PROFILE_KEY_PREFIX}${playerName.toLowerCase()}`
  try {
    localStorage.setItem(localKey, JSON.stringify(profile))
  } catch {
    // ignore
  }

  try {
    await fetch('/api/profile', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify(profile),
    })
  } catch {
    // offline fallback already persisted locally
  }
}

export async function submitLeaderboardRun(payload: {
  token: string
  playerName: string
  badge?: string
  probability: number
  steps: number
  summary: string
  details?: LeaderboardStepDetail[]
}): Promise<{
  pageData: LeaderboardPage
  rank: number | null
  entryId: string | null
  qualified: boolean
  cutoffProbability: number | null
}> {
  if (payload.probability >= MIN_PROBABILITY_EXCLUSIVE) {
    const pageData = await fetchLeaderboard(1, DEFAULT_PAGE_SIZE)
    return {
      pageData,
      rank: null,
      entryId: null,
      qualified: false,
      cutoffProbability: null,
    }
  }

  try {
    const res = await fetch('/api/leaderboard', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${payload.token}`,
      },
      body: JSON.stringify({
        probability: payload.probability,
        steps: payload.steps,
        summary: payload.summary,
        badge: payload.badge,
        details: payload.details,
      }),
    })
    if (res.ok) {
      const data = (await res.json()) as {
        rank: number | null
        entry: LeaderboardEntry | null
        qualified: boolean
        cutoffProbability: number | null
      }
      const targetPage = data.rank ? Math.ceil(data.rank / DEFAULT_PAGE_SIZE) : 1
      const pageData = await fetchLeaderboard(targetPage, DEFAULT_PAGE_SIZE)
      return {
        pageData,
        rank: data.rank,
        entryId: data.entry?.id ?? null,
        qualified: data.qualified,
        cutoffProbability: data.cutoffProbability ?? null,
      }
    }
  } catch {
    // fallback to localStorage
  }

  const current = sortEntries(readLocalLeaderboard()).slice(0, LEADERBOARD_CAP)
  const cutoffBefore =
    current.length >= LEADERBOARD_CAP ? current[current.length - 1].probability : null

  if (cutoffBefore !== null && payload.probability >= cutoffBefore) {
    return {
      pageData: await fetchLeaderboard(1, DEFAULT_PAGE_SIZE),
      rank: null,
      entryId: null,
      qualified: false,
      cutoffProbability: cutoffBefore,
    }
  }

  const entry: LeaderboardEntry = {
    id: `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
    playerName: payload.playerName,
    badge: payload.badge || undefined,
    probability: payload.probability,
    steps: payload.steps,
    summary: payload.summary,
    details: payload.details,
    createdAt: new Date().toISOString(),
  }
  const merged = sortEntries([...current, entry]).slice(0, LEADERBOARD_CAP)
  writeLocalLeaderboard(merged)
  const idx = merged.findIndex((e) => e.id === entry.id)
  const rank = idx >= 0 ? idx + 1 : null
  const cutoffProbability =
    merged.length >= LEADERBOARD_CAP ? merged[merged.length - 1].probability : null
  const targetPage = rank ? Math.ceil(rank / DEFAULT_PAGE_SIZE) : 1
  const start = (targetPage - 1) * DEFAULT_PAGE_SIZE

  return {
    pageData: {
      entries: merged.slice(start, start + DEFAULT_PAGE_SIZE),
      page: targetPage,
      pageSize: DEFAULT_PAGE_SIZE,
      totalCount: merged.length,
      totalPages: Math.max(1, Math.ceil(merged.length / DEFAULT_PAGE_SIZE)),
    },
    rank,
    entryId: entry.id,
    qualified: rank !== null,
    cutoffProbability,
  }
}
