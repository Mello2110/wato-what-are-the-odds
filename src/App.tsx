import { useCallback, useEffect, useRef, useState, type FormEvent } from 'react'
import { CardGame } from './components/CardGame'
import { CharmCursor } from './components/CharmCursor'
import { CoinGame } from './components/CoinGame'
import { DiceGame } from './components/DiceGame'
import {
  CardDeckIcon,
  CoinIcon,
  DiceIcon,
  RulesIcon,
  SettingsIcon,
} from './components/GameIcons'
import { IdlePanel } from './components/IdlePanel'
import { LeaderboardTable } from './components/LeaderboardTable'
import { MellowFooter } from './components/MellowFooter'
import { Modal } from './components/Modal'
import { ProbabilityBar } from './components/ProbabilityBar'
import { ProgressionModal } from './components/ProgressionModal'
import { TwitchOverlay } from './components/TwitchOverlay'
import { createFastRng, formatCompact, formatOdds, formatPercent } from './game/engine'
import {
  buyIdleUpgrade,
  computeOfflineProgress,
  createInitialIdleState,
  MECHANIC_POPUPS,
  performManualIdlePlay,
  performPrestige,
  restartIdleRun,
  tickIdleState,
  type BotStrategy,
  type IdleState,
  type IdleUpgradeId,
} from './game/idleEngine'
import { TRANSLATIONS, type Lang } from './game/i18n'
import {
  authenticatePlayer,
  DEFAULT_PAGE_SIZE,
  fetchLeaderboard,
  fetchPlayerProfile,
  fetchPublicPlayerProfile,
  LEADERBOARD_CAP,
  loadSavedSession,
  MIN_PROBABILITY_EXCLUSIVE,
  savePlayerProfile,
  saveSession,
  submitLeaderboardRun,
  type PlayerSession,
} from './game/leaderboard'
import {
  ACHIEVEMENTS,
  CHARM_OPTIONS,
  DEFAULT_PROFILE,
  evaluateRunEndAchievements,
  evaluateTurnAchievements,
  getCardUnlockState,
  getCoinUnlockState,
  getDiceUnlockState,
} from './game/progression'
import type {
  CharmId,
  GameId,
  LeaderboardEntry,
  PlayerCosmetics,
  PlayerProfile,
  PublicPlayerProfile,
  RunStep,
} from './game/types'

type Screen = 'login' | 'hub' | 'game' | 'end'

const GAME_TITLES: Record<Lang, Record<GameId, string>> = {
  de: {
    coin: 'Münzwurf',
    dice: 'Würfelwurf',
    card: 'Kartenziehen',
  },
  en: {
    coin: 'Coin Flip',
    dice: 'Dice Roll',
    card: 'Card Draw',
  },
}

function inferGameTitleFromSummary(part: string, lang: Lang): string {
  if (/^W(4|6|20):/i.test(part) || /^d(4|6|20):/i.test(part)) return GAME_TITLES[lang].dice
  if (/(Kopf|Zahl|Heads|Tails)/i.test(part)) return GAME_TITLES[lang].coin
  if (/(Herz|Karo|Pik|Kreuz|Hearts|Diamonds|Spades|Clubs)\b/i.test(part)) return GAME_TITLES[lang].card
  return lang === 'de' ? 'Zug' : 'Move'
}

const REDUCED_MOTION_KEY = 'wato_reduced_motion'
const LANG_KEY = 'wato_lang'
const PLAY_MODE_KEY = 'wato_play_mode'
const IDLE_CHARM_KEY = 'wato_idle_charm'

function getIdleStorageKey(playerName?: string | null): string {
  return `wato_idle_state_${playerName ? playerName.toLowerCase() : 'guest'}`
}

function loadIdleStateFromStorage(playerName?: string | null): IdleState {
  try {
    const raw = localStorage.getItem(getIdleStorageKey(playerName))
    if (!raw) return createInitialIdleState()
    const parsed = JSON.parse(raw) as Partial<IdleState>
    const base = createInitialIdleState()
    return {
      ...base,
      ...parsed,
      upgrades: { ...base.upgrades, ...(parsed.upgrades ?? {}) },
      bots: { ...base.bots, ...(parsed.bots ?? {}) },
    }
  } catch {
    return createInitialIdleState()
  }
}

function readInitialStreamParams(): {
  streamMode: boolean
  channel: string
  transparent: boolean
} {
  const params = new URLSearchParams(window.location.search)
  return {
    streamMode: params.get('mode') === 'twitch',
    channel: params.get('channel') ?? '',
    transparent: params.get('transparent') === '1',
  }
}

export function App() {
  const initialStream = readInitialStreamParams()
  const [streamMode, setStreamMode] = useState<boolean>(initialStream.streamMode)
  const [streamChannel] = useState<string>(initialStream.channel)
  const [streamTransparent] = useState<boolean>(initialStream.transparent)

  const [session, setSession] = useState<PlayerSession | null>(() => loadSavedSession())
  const [screen, setScreen] = useState<Screen>(() => (loadSavedSession() ? 'hub' : 'login'))
  const [profile, setProfile] = useState<PlayerProfile>(DEFAULT_PROFILE)

  const [authMode, setAuthMode] = useState<'register' | 'login'>('register')
  const [nameInput, setNameInput] = useState<string>('')
  const [passwordInput, setPasswordInput] = useState<string>('')
  const [authError, setAuthError] = useState<string | null>(null)
  const [authLoading, setAuthLoading] = useState<boolean>(false)

  const [activeGame, setActiveGame] = useState<GameId>('coin')
  const [probability, setProbability] = useState<number>(1)
  const [history, setHistory] = useState<RunStep[]>([])
  const [lastTurnFeedback, setLastTurnFeedback] = useState<{
    hit: boolean
    predictionLabel: string
    outcomeLabel: string
  } | null>(null)
  const [runEnded, setRunEnded] = useState<boolean>(false)

  const [leaderboard, setLeaderboard] = useState<LeaderboardEntry[]>([])
  const [lbPage, setLbPage] = useState<number>(1)
  const [lbTotalPages, setLbTotalPages] = useState<number>(1)
  const [lbTotalCount, setLbTotalCount] = useState<number>(0)
  const [lbLoading, setLbLoading] = useState<boolean>(true)
  const [lbError, setLbError] = useState<string | null>(null)
  const [lastRank, setLastRank] = useState<number | null>(null)
  const [lastEntryId, setLastEntryId] = useState<string | null>(null)
  const [lastQualified, setLastQualified] = useState<boolean>(true)
  const [cutoffProbability, setCutoffProbability] = useState<number | null>(null)
  const [showHubLeaderboard, setShowHubLeaderboard] = useState<boolean>(false)
  const [selectedEntry, setSelectedEntry] = useState<LeaderboardEntry | null>(null)
  const [selectedPlayerName, setSelectedPlayerName] = useState<string | null>(null)
  const [selectedPlayerProfile, setSelectedPlayerProfile] =
    useState<PublicPlayerProfile | null>(null)
  const [loadingPlayerProfile, setLoadingPlayerProfile] = useState<boolean>(false)

  const [rulesOpen, setRulesOpen] = useState<boolean>(false)
  const [settingsOpen, setSettingsOpen] = useState<boolean>(false)
  const [progressionOpen, setProgressionOpen] = useState<boolean>(false)
  const [toasts, setToasts] = useState<{ id: string; title: string; reward?: string }[]>([])
  const [reducedMotion, setReducedMotion] = useState<boolean>(() => {
    try {
      return localStorage.getItem(REDUCED_MOTION_KEY) === 'true'
    } catch {
      return false
    }
  })
  const [lang, setLang] = useState<Lang>(() => {
    try {
      return localStorage.getItem(LANG_KEY) === 'de' ? 'de' : 'en'
    } catch {
      return 'en'
    }
  })
  const [playMode, setPlayMode] = useState<'classic' | 'idle'>(() => {
    try {
      return localStorage.getItem(PLAY_MODE_KEY) === 'idle' ? 'idle' : 'classic'
    } catch {
      return 'classic'
    }
  })
  const [idleCharm, setIdleCharm] = useState<CharmId>(() => {
    try {
      return (localStorage.getItem(IDLE_CHARM_KEY) as CharmId) || 'none'
    } catch {
      return 'none'
    }
  })
  const fastRngRef = useRef<() => number>(createFastRng())
  const [idleState, setIdleState] = useState<IdleState>(() =>
    loadIdleStateFromStorage(loadSavedSession()?.playerName),
  )
  const [activeMechanicPopupId, setActiveMechanicPopupId] = useState<string | null>(null)
  const idleStateRef = useRef<IdleState>(idleState)
  useEffect(() => {
    idleStateRef.current = idleState
  }, [idleState])
  const t = TRANSLATIONS[lang]

  const pushUnlockToasts = useCallback((ids: string[]) => {
    if (ids.length === 0) return
    const items = ids
      .map((id) => ACHIEVEMENTS.find((a) => a.id === id))
      .filter((a): a is NonNullable<typeof a> => Boolean(a))
      .map((a) => ({
        id: `${a.id}-${Date.now()}`,
        title: a.title,
        reward: a.rewardLabel,
      }))
    setToasts((prev) => [...prev, ...items])
    window.setTimeout(() => {
      setToasts((prev) => prev.slice(items.length))
    }, 4500)
  }, [])

  const loadLeaderboardData = useCallback(async (targetPage = 1) => {
    setLbLoading(true)
    setLbError(null)
    try {
      const data = await fetchLeaderboard(targetPage, DEFAULT_PAGE_SIZE)
      setLeaderboard(data.entries)
      setLbPage(data.page)
      setLbTotalPages(data.totalPages)
      setLbTotalCount(data.totalCount)
    } catch {
      setLbError('Bestenliste konnte nicht geladen werden.')
    } finally {
      setLbLoading(false)
    }
  }, [])

  useEffect(() => {
    let active = true
    fetchLeaderboard(1, DEFAULT_PAGE_SIZE)
      .then((data) => {
        if (active) {
          setLeaderboard(data.entries)
          setLbPage(data.page)
          setLbTotalPages(data.totalPages)
          setLbTotalCount(data.totalCount)
        }
      })
      .catch(() => {
        if (active) setLbError('Bestenliste konnte nicht geladen werden.')
      })
      .finally(() => {
        if (active) setLbLoading(false)
      })
    return () => {
      active = false
    }
  }, [])

  useEffect(() => {
    if (!session) return
    let active = true
    fetchPlayerProfile(session.token, session.playerName).then((loaded) => {
      if (active) setProfile(loaded)
    })
    return () => {
      active = false
    }
  }, [session])

  useEffect(() => {
    document.documentElement.dataset.reducedMotion = reducedMotion ? 'true' : 'false'
    try {
      localStorage.setItem(REDUCED_MOTION_KEY, String(reducedMotion))
    } catch {
      // ignore storage errors
    }
  }, [reducedMotion])

  useEffect(() => {
    document.documentElement.lang = lang
    try {
      localStorage.setItem(LANG_KEY, lang)
    } catch {
      // ignore storage errors
    }
  }, [lang])

  useEffect(() => {
    try {
      localStorage.setItem(PLAY_MODE_KEY, playMode)
    } catch {
      // ignore storage errors
    }
  }, [playMode])

  useEffect(() => {
    try {
      localStorage.setItem(IDLE_CHARM_KEY, idleCharm)
    } catch {
      // ignore storage errors
    }
  }, [idleCharm])

  // Load player-specific Idle state and apply offline progress
  useEffect(() => {
    const loaded = loadIdleStateFromStorage(session?.playerName)
    const offline = computeOfflineProgress(loaded, Date.now(), idleCharm, fastRngRef.current)
    setIdleState(offline.nextState)
    if (offline.shardsEarned >= 1) {
      const mins = Math.max(1, Math.round(offline.elapsedSec / 60))
      setToasts((prev) => [
        ...prev,
        {
          id: `offline-${Date.now()}`,
          title: lang === 'en' ? `Offline Progress (${mins}m)` : `Offline-Fortschritt (${mins} Min.)`,
          reward: `+${formatCompact(offline.shardsEarned, lang)} Odds-Shards`,
        },
      ])
    }
    // Only run on session change
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [session?.playerName])

  // 10 Hz headless Idle tick loop + 5s throttled localStorage save
  useEffect(() => {
    if (playMode !== 'idle') return
    const tickTimer = window.setInterval(() => {
      setIdleState((prev) => tickIdleState(prev, 0.1, idleCharm, fastRngRef.current))
    }, 100)

    const saveIdleNow = () => {
      try {
        localStorage.setItem(
          getIdleStorageKey(session?.playerName),
          JSON.stringify(idleStateRef.current),
        )
      } catch {
        // ignore quota errors
      }
    }
    const saveTimer = window.setInterval(saveIdleNow, 5000)
    window.addEventListener('beforeunload', saveIdleNow)

    return () => {
      window.clearInterval(tickTimer)
      window.clearInterval(saveTimer)
      window.removeEventListener('beforeunload', saveIdleNow)
      saveIdleNow()
    }
  }, [playMode, idleCharm, session?.playerName])

  useEffect(() => {
    if (streamTransparent) {
      document.body.classList.add('obs-transparent')
    } else {
      document.body.classList.remove('obs-transparent')
    }
  }, [streamTransparent])

  useEffect(() => {
    const root = document.documentElement
    const { theme, customStudio } = profile.cosmetics
    root.dataset.theme = theme
    root.dataset.studioGlass = customStudio.enabled ? 'true' : 'false'
    if (customStudio.enabled) {
      root.style.setProperty('--accent', customStudio.accentHex)
      root.style.setProperty('--accent-hover', customStudio.accentHex)
      root.style.setProperty('--accent-deep', customStudio.accentHex)
      root.style.setProperty('--glass-alpha', String(customStudio.glassOpacity))
      root.style.setProperty('--glass-blur', `${customStudio.glassBlur}px`)
    } else {
      root.style.removeProperty('--accent')
      root.style.removeProperty('--accent-hover')
      root.style.removeProperty('--accent-deep')
      root.style.removeProperty('--glass-alpha')
      root.style.removeProperty('--glass-blur')
    }
  }, [profile.cosmetics])

  useEffect(() => {
    const onHashChange = () => {
      const hash = window.location.hash.replace('#', '') as Screen
      if (!session) {
        if (screen !== 'login') setScreen('login')
        return
      }
      if (hash === 'hub' || hash === 'game' || hash === 'end') {
        setScreen(hash)
      }
    }
    window.addEventListener('hashchange', onHashChange)
    return () => window.removeEventListener('hashchange', onHashChange)
  }, [session, screen])

  const navigateTo = (next: Screen) => {
    setScreen(next)
    const targetHash = `#${next}`
    if (window.location.hash !== targetHash) {
      window.history.pushState(null, '', targetHash)
    }
  }

  const persistProfile = useCallback(
    (nextProfile: PlayerProfile) => {
      setProfile(nextProfile)
      if (session) {
        void savePlayerProfile(session.token, session.playerName, nextProfile)
      }
    },
    [session],
  )

  const handleUpdateCosmetics = (nextCosmetics: PlayerCosmetics) => {
    persistProfile({ ...profile, cosmetics: nextCosmetics })
  }

  const resetRunState = () => {
    setProbability(1)
    setHistory([])
    setLastTurnFeedback(null)
    setRunEnded(false)
    setLastRank(null)
    setLastEntryId(null)
    setLastQualified(true)
    setCutoffProbability(null)
    setShowHubLeaderboard(false)
  }

  const handleAuthSubmit = async (e: FormEvent) => {
    e.preventDefault()
    if (authLoading) return
    setAuthError(null)
    setAuthLoading(true)

    const result = await authenticatePlayer(authMode, nameInput.trim(), passwordInput)
    setAuthLoading(false)

    if (result.error || !result.session) {
      setAuthError(result.error ?? 'Anmeldung fehlgeschlagen.')
      return
    }

    setSession(result.session)
    setPasswordInput('')
    resetRunState()
    navigateTo('hub')
  }

  const handleSelectGame = (game: GameId) => {
    setActiveGame(game)
    setLastTurnFeedback(null)
    navigateTo('game')
  }

  const handleGameResult = async (res: {
    predictionLabel: string
    outcomeLabel: string
    stepProbability: number
    hit: boolean
  }) => {
    if (playMode === 'idle') {
      const { nextState, shardsGained, shielded, crit } = performManualIdlePlay(
        idleState,
        res.stepProbability,
        res.hit,
        idleCharm,
      )
      setIdleState(nextState)
      const step: RunStep = {
        id: `${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        game: activeGame,
        predictionLabel: res.predictionLabel,
        outcomeLabel: res.outcomeLabel,
        stepProbability: res.stepProbability,
        cumulativeProbability: nextState.currentProbability,
        hit: res.hit || shielded,
      }
      setHistory((prev) => {
        const next = res.hit || shielded ? [...prev, step] : [step]
        return next.length > 40 ? next.slice(-40) : next
      })
      setLastTurnFeedback({
        hit: res.hit || shielded,
        predictionLabel: res.predictionLabel,
        outcomeLabel: shielded
          ? `${res.outcomeLabel} (🛡️ ${lang === 'en' ? 'Shield saved!' : 'Schild gerettet!'})`
          : shardsGained > 0
            ? `${res.outcomeLabel} (${crit ? '⚡ CRIT! ' : ''}+${formatCompact(shardsGained, lang)} Shards)`
            : res.outcomeLabel,
      })
      return
    }

    const nextProb = res.hit ? probability * res.stepProbability : probability
    const step: RunStep = {
      id: `${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      game: activeGame,
      predictionLabel: res.predictionLabel,
      outcomeLabel: res.outcomeLabel,
      stepProbability: res.stepProbability,
      cumulativeProbability: nextProb,
      hit: res.hit,
    }

    const updatedHistory = [...history, step]
    setHistory(updatedHistory)
    setLastTurnFeedback({
      hit: res.hit,
      predictionLabel: res.predictionLabel,
      outcomeLabel: res.outcomeLabel,
    })

    const nextTotalMoves = (profile.stats.totalMoves ?? 0) + 1
    const nextSumStepProb = (profile.stats.sumStepProbability ?? 0) + res.stepProbability

    if (res.hit) {
      setProbability(nextProb)
      const hitsInRun = updatedHistory.filter((s) => s.hit)
      const newUnlocks = evaluateTurnAchievements(profile, hitsInRun, step, nextProb)
      const nextBest =
        profile.stats.bestProbability === null
          ? nextProb
          : Math.min(profile.stats.bestProbability, nextProb)
      const updatedProfile: PlayerProfile = {
        ...profile,
        unlockedIds: Array.from(new Set([...profile.unlockedIds, ...newUnlocks])),
        stats: {
          ...profile.stats,
          totalHits: profile.stats.totalHits + 1,
          bestProbability: nextBest,
          totalMoves: nextTotalMoves,
          sumStepProbability: nextSumStepProb,
        },
      }
      persistProfile(updatedProfile)
      pushUnlockToasts(newUnlocks)
      return
    }

    setRunEnded(true)
    const successfulSteps = updatedHistory.filter((s) => s.hit)
    let achievedRank: number | null = null

    if (session && successfulSteps.length >= 1 && probability < MIN_PROBABILITY_EXCLUSIVE) {
      const summary = successfulSteps.map((s) => s.outcomeLabel).join(' | ')
      const details = successfulSteps.map((s) => ({
        game: s.game,
        predictionLabel: s.predictionLabel,
        outcomeLabel: s.outcomeLabel,
        stepProbability: s.stepProbability,
      }))
      const submitted = await submitLeaderboardRun({
        token: session.token,
        playerName: session.playerName,
        badge: profile.cosmetics.badge,
        probability,
        steps: successfulSteps.length,
        summary,
        details,
      })
      achievedRank = submitted.rank
      setLeaderboard(submitted.pageData.entries)
      setLbPage(submitted.pageData.page)
      setLbTotalPages(submitted.pageData.totalPages)
      setLbTotalCount(submitted.pageData.totalCount)
      setLastRank(submitted.rank)
      setLastEntryId(submitted.entryId)
      setLastQualified(submitted.qualified)
      setCutoffProbability(submitted.cutoffProbability)
    } else {
      setLastQualified(false)
    }

    const statsAfterRun: PlayerProfile = {
      ...profile,
      stats: {
        ...profile.stats,
        runsPlayed: profile.stats.runsPlayed + 1,
        totalMoves: nextTotalMoves,
        sumStepProbability: nextSumStepProb,
      },
    }
    const endUnlocks = evaluateRunEndAchievements(statsAfterRun, achievedRank)
    const finalProfile: PlayerProfile = {
      ...statsAfterRun,
      unlockedIds: Array.from(new Set([...statsAfterRun.unlockedIds, ...endUnlocks])),
    }
    persistProfile(finalProfile)
    pushUnlockToasts(endUnlocks)
  }

  const handleStartNewRun = () => {
    resetRunState()
    navigateTo('hub')
  }

  const handleQuickRestartInGame = () => {
    if (playMode === 'idle') {
      setIdleState((prev) => restartIdleRun(prev))
      setHistory([])
      setLastTurnFeedback(null)
      return
    }
    resetRunState()
  }

  const maybeShowMechanicPopup = useCallback((popupId: string, seenPopups: string[]) => {
    if (seenPopups.includes(popupId) || !MECHANIC_POPUPS[popupId]) return
    setIdleState((prev) =>
      prev.seenPopups.includes(popupId)
        ? prev
        : { ...prev, seenPopups: [...prev.seenPopups, popupId] },
    )
    setActiveMechanicPopupId(popupId)
  }, [])

  const handleSwitchPlayMode = (mode: 'classic' | 'idle') => {
    setPlayMode(mode)
    if (mode === 'idle') {
      maybeShowMechanicPopup('welcome_idle', idleStateRef.current.seenPopups)
    }
  }

  const handleBuyIdleUpgrade = (id: IdleUpgradeId) => {
    setIdleState((prev) => {
      const next = buyIdleUpgrade(prev, id)
      if (next !== prev) {
        if (
          (id === 'autoRestart' || id === 'coinBot' || id === 'missShield' || id === 'rateTuner') &&
          !next.seenPopups.includes(id)
        ) {
          next.seenPopups = [...next.seenPopups, id]
          window.setTimeout(() => setActiveMechanicPopupId(id), 120)
        } else if (
          id === 'cardBot' &&
          next.upgrades.cardBot >= 1 &&
          !next.seenPopups.includes('prestige')
        ) {
          next.seenPopups = [...next.seenPopups, 'prestige']
          window.setTimeout(() => setActiveMechanicPopupId('prestige'), 120)
        }
      }
      return next
    })
  }

  const handleToggleIdleBot = (game: GameId) => {
    setIdleState((prev) => ({
      ...prev,
      bots: {
        ...prev.bots,
        [game]: { ...prev.bots[game], enabled: !prev.bots[game].enabled },
      },
    }))
  }

  const handleSetIdleBotStrategy = (game: GameId, strategy: BotStrategy) => {
    setIdleState((prev) => ({
      ...prev,
      bots: {
        ...prev.bots,
        [game]: { ...prev.bots[game], strategy },
      },
    }))
  }

  const handleIdlePrestige = () => {
    setIdleState((prev) => performPrestige(prev, idleCharm))
    setHistory([])
    setLastTurnFeedback(null)
  }

  const handleSelectPlayer = async (playerName: string) => {
    setSelectedPlayerName(playerName)
    setSelectedPlayerProfile(null)
    setLoadingPlayerProfile(true)
    const data = await fetchPublicPlayerProfile(playerName)
    setSelectedPlayerProfile(data)
    setLoadingPlayerProfile(false)
  }

  const handleLogout = () => {
    resetRunState()
    saveSession(null)
    setSession(null)
    setProfile(DEFAULT_PROFILE)
    setNameInput('')
    setPasswordInput('')
    setAuthError(null)
    navigateTo('login')
  }

  if (streamMode) {
    return (
      <TwitchOverlay
        initialChannel={streamChannel}
        transparent={streamTransparent}
        reducedMotion={reducedMotion}
        lang={lang}
        onExitStreamMode={() => setStreamMode(false)}
      />
    )
  }

  const successfulCount = history.filter((s) => s.hit).length

  return (
    <div className={`app-shell ${playMode === 'idle' && screen === 'game' ? 'app-shell-wide' : ''}`}>
      <CharmCursor charm={profile.cosmetics.charm} reducedMotion={reducedMotion} />
      <a href="#main-content" className="skip-link">
        {t.skipToMain}
      </a>

      {toasts.length > 0 && (
        <div className="toast-stack" role="status" aria-live="polite">
          {toasts.map((toast) => (
            <div key={toast.id} className="achievement-toast">
              <div style={{ fontSize: 12, color: 'var(--accent)', fontWeight: 700 }}>
                {t.unlockedToast}
              </div>
              <div style={{ fontWeight: 600, fontSize: 14 }}>{toast.title}</div>
              {toast.reward && (
                <div style={{ fontSize: 12, color: 'var(--mint)', marginTop: 2 }}>{toast.reward}</div>
              )}
            </div>
          ))}
        </div>
      )}

      <header className="topbar">
        <button
          type="button"
          className="brand-link"
          onClick={() => {
            if (session && !runEnded) navigateTo('hub')
          }}
          aria-label="WATO – What Are The Odds"
        >
          <img src="/logo-mark.svg" alt="" width={34} height={34} />
          <span>
            <span className="brand-title">WATO</span>
            <span className="brand-sub">What Are The Odds</span>
          </span>
        </button>

        <nav className="topbar-nav" aria-label="Hauptnavigation">
          <div className="topbar-actions">
            {session && (
              <button
                type="button"
                className="btn btn-ghost btn-nav-achievements"
                onClick={() => setProgressionOpen(true)}
                aria-haspopup="dialog"
              >
                <span>
                  {t.achievements} ({profile.unlockedIds.length}/{ACHIEVEMENTS.length})
                </span>
              </button>
            )}

            <button
              type="button"
              className="btn btn-ghost"
              onClick={() => setStreamMode(true)}
            >
              <span>{t.streamObs}</span>
            </button>

            <button
              type="button"
              className="btn btn-ghost btn-icon-only"
              onClick={() => setRulesOpen(true)}
              aria-haspopup="dialog"
              aria-label={t.rules}
              title={t.rules}
            >
              <RulesIcon />
            </button>

            <button
              type="button"
              className="btn btn-ghost btn-icon-only"
              onClick={() => setSettingsOpen(true)}
              aria-haspopup="dialog"
              aria-label={t.options}
              title={t.options}
            >
              <SettingsIcon />
            </button>

            <div className="segmented" role="group" aria-label={t.languageTitle}>
              <button
                type="button"
                className={`segmented-btn ${lang === 'de' ? 'active' : ''}`}
                style={{ minHeight: 34, padding: '4px 10px' }}
                onClick={() => setLang('de')}
              >
                DE
              </button>
              <button
                type="button"
                className={`segmented-btn ${lang === 'en' ? 'active' : ''}`}
                style={{ minHeight: 34, padding: '4px 10px' }}
                onClick={() => setLang('en')}
              >
                EN
              </button>
            </div>
          </div>

          {session && (
            <div className="player-pill">
              <span>
                <strong>{session.playerName}</strong>
              </span>
              {screen !== 'login' && (
                <button
                  type="button"
                  className="btn btn-ghost btn-nav-logout"
                  onClick={handleLogout}
                >
                  {t.logout}
                </button>
              )}
            </div>
          )}
        </nav>
      </header>

      <main id="main-content" className="main-content" tabIndex={-1}>
        {screen === 'login' && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 24 }}>
            <section className="panel auth-panel">
              <div>
                <div
                  className="stack-row"
                  style={{ justifyContent: 'space-between', marginBottom: 16 }}
                >
                  <h1 className="h1" style={{ marginBottom: 0 }}>
                    {authMode === 'register' ? t.registerTitle : t.loginTitle}
                  </h1>
                  <div className="segmented" role="tablist" aria-label="Auth">
                    <button
                      type="button"
                      role="tab"
                      aria-selected={authMode === 'register'}
                      className={`segmented-btn ${authMode === 'register' ? 'active' : ''}`}
                      onClick={() => {
                        setAuthMode('register')
                        setAuthError(null)
                      }}
                    >
                      {t.registerTab}
                    </button>
                    <button
                      type="button"
                      role="tab"
                      aria-selected={authMode === 'login'}
                      className={`segmented-btn ${authMode === 'login' ? 'active' : ''}`}
                      onClick={() => {
                        setAuthMode('login')
                        setAuthError(null)
                      }}
                    >
                      {t.loginTab}
                    </button>
                  </div>
                </div>

                <p className="subtitle auth-subtitle" style={{ marginBottom: 18 }}>
                  {authMode === 'register' ? t.registerSubtitle : t.loginSubtitle}
                </p>
              </div>

              <form
                onSubmit={handleAuthSubmit}
                style={{ display: 'flex', flexDirection: 'column', gap: 14 }}
              >
                <div className="stack-row" style={{ gap: 12 }}>
                  <div style={{ flex: '1 1 220px' }}>
                    <label className="field-label" htmlFor="player-name-input">
                      {t.playerName}
                    </label>
                    <input
                      id="player-name-input"
                      className="text-input"
                      type="text"
                      placeholder={t.playerPlaceholder}
                      maxLength={24}
                      autoComplete="username"
                      value={nameInput}
                      onChange={(e) => setNameInput(e.target.value)}
                      autoFocus
                    />
                  </div>
                  <div style={{ flex: '1 1 220px' }}>
                    <label className="field-label" htmlFor="player-password-input">
                      {t.password}
                    </label>
                    <input
                      id="player-password-input"
                      className="text-input"
                      type="password"
                      placeholder={t.passwordPlaceholder}
                      autoComplete={authMode === 'register' ? 'new-password' : 'current-password'}
                      value={passwordInput}
                      onChange={(e) => setPasswordInput(e.target.value)}
                    />
                  </div>
                </div>

                {authError && (
                  <div className="result-banner miss" role="alert" style={{ marginBottom: 0 }}>
                    <span>{authError}</span>
                  </div>
                )}

                <div className="stack-row" style={{ justifyContent: 'flex-end', marginTop: 4 }}>
                  <button
                    type="submit"
                    className="btn btn-primary auth-submit-btn"
                    disabled={
                      authLoading || nameInput.trim().length < 2 || passwordInput.length < 4
                    }
                  >
                    {authLoading
                      ? t.checking
                      : authMode === 'register'
                        ? t.registerBtn
                        : t.loginBtn}
                  </button>
                </div>
              </form>
            </section>

            <section className="panel panel-compact">
              <h2 className="h2">{t.top10Title}</h2>
              <p className="subtitle" style={{ marginBottom: 12 }}>
                {t.top10Subtitle}
              </p>
              <LeaderboardTable
                entries={leaderboard}
                limit={10}
                lang={lang}
                loading={lbLoading}
                error={lbError}
                onRetry={() => loadLeaderboardData(1)}
                onSelectEntry={setSelectedEntry}
                onSelectPlayer={(name) => void handleSelectPlayer(name)}
              />
            </section>
          </div>
        )}

        {screen === 'hub' && (
          <div>
            <section className="panel">
              <div className="stack-row" style={{ justifyContent: 'space-between' }}>
                <div>
                  <h1 className="h1" style={{ fontSize: 25 }}>
                    {t.chooseGame}
                  </h1>
                  <p className="subtitle">
                    {successfulCount === 0
                      ? t.chooseFirstGame
                      : t.streakActive(successfulCount)}
                  </p>
                </div>
                <div className="stack-row">
                  <div className="segmented" role="group" aria-label={lang === 'en' ? 'Game Mode' : 'Spielmodus'}>
                    <button
                      type="button"
                      className={`segmented-btn ${playMode === 'classic' ? 'active' : ''}`}
                      onClick={() => handleSwitchPlayMode('classic')}
                    >
                      Classic
                    </button>
                    <button
                      type="button"
                      className={`segmented-btn ${playMode === 'idle' ? 'active' : ''}`}
                      onClick={() => handleSwitchPlayMode('idle')}
                    >
                      Idle
                    </button>
                  </div>
                  <button
                    type="button"
                    className="btn btn-secondary"
                    aria-expanded={showHubLeaderboard}
                    onClick={() => setShowHubLeaderboard((v) => !v)}
                  >
                    {showHubLeaderboard ? t.hideLeaderboard : t.showLeaderboard}
                  </button>
                </div>
              </div>

              <div className="game-grid">
                <button
                  type="button"
                  className="game-card"
                  onClick={() => handleSelectGame('coin')}
                >
                  <div className="game-card-header">
                    <span className="game-card-title">{t.coinTitle}</span>
                    <CoinIcon />
                  </div>
                  <div className="game-card-desc">{t.coinDesc}</div>
                  <div className="game-card-odds">1 : 2 – 1 : 33M</div>
                </button>

                <button
                  type="button"
                  className="game-card"
                  onClick={() => handleSelectGame('dice')}
                >
                  <div className="game-card-header">
                    <span className="game-card-title">{t.diceTitle}</span>
                    <DiceIcon />
                  </div>
                  <div className="game-card-desc">{t.diceDesc}</div>
                  <div className="game-card-odds">1 : 4 – 1 : 20</div>
                </button>

                <button
                  type="button"
                  className="game-card"
                  onClick={() => handleSelectGame('card')}
                >
                  <div className="game-card-header">
                    <span className="game-card-title">{t.cardTitle}</span>
                    <CardDeckIcon />
                  </div>
                  <div className="game-card-desc">{t.cardDesc}</div>
                  <div className="game-card-odds">1 : 1,44 – 1 : 52</div>
                </button>
              </div>

              {showHubLeaderboard && (
                <div style={{ marginTop: 24, paddingTop: 20, borderTop: '1px solid var(--border)' }}>
                  <h2 className="h2" style={{ marginBottom: 12 }}>
                    {t.globalLeaderboard}
                  </h2>
                  <LeaderboardTable
                    entries={leaderboard}
                    page={lbPage}
                    pageSize={DEFAULT_PAGE_SIZE}
                    totalPages={lbTotalPages}
                    totalCount={lbTotalCount}
                    lang={lang}
                    onPageChange={(nextPage) => void loadLeaderboardData(nextPage)}
                    loading={lbLoading}
                    error={lbError}
                    onRetry={() => loadLeaderboardData(lbPage)}
                    onSelectEntry={setSelectedEntry}
                    onSelectPlayer={(name) => void handleSelectPlayer(name)}
                  />
                </div>
              )}
            </section>

            <ProbabilityBar probability={probability} history={history} lang={lang} />
          </div>
        )}

        {screen === 'game' && (() => {
          const isIdle = playMode === 'idle'
          const effectiveRunEnded = isIdle ? idleState.runEnded : runEnded
          const effectiveProb = isIdle ? idleState.currentProbability : probability
          const effectiveMoveCount = isIdle
            ? idleState.currentHits + (effectiveRunEnded ? 0 : 1)
            : history.length + (effectiveRunEnded ? 0 : 1)
          const endScreenBtn =
            !isIdle && effectiveRunEnded ? (
              <button
                type="button"
                className="btn btn-secondary"
                onClick={() => navigateTo('end')}
              >
                {t.endScreen}
              </button>
            ) : undefined

          const unlockedCharms: CharmId[] = CHARM_OPTIONS.filter(
            (c) => !c.unlockBy || profile.unlockedIds.includes(c.unlockBy),
          ).map((c) => c.id)

          return (
            <div className={isIdle ? 'idle-layout' : undefined}>
              <div className={isIdle ? 'idle-main-col' : undefined}>
                <section className="panel">
                  <div
                    className="stack-row"
                    style={{ justifyContent: 'space-between', marginBottom: 18 }}
                  >
                    <div>
                      <h1 className="h1" style={{ fontSize: 23, marginBottom: 2 }}>
                        {GAME_TITLES[lang][activeGame]}
                      </h1>
                      <p className="subtitle">
                        {t.moveLabel(effectiveMoveCount)}
                        {isIdle && effectiveRunEnded && idleState.upgrades.autoRestart > 0
                          ? ` · Auto-Restart in ${idleState.autoRestartTimerLeft.toFixed(1)}s`
                          : ''}
                      </p>
                    </div>
                    <div className="stack-row">
                      <div
                        className="segmented"
                        role="group"
                        aria-label={lang === 'en' ? 'Game Mode' : 'Spielmodus'}
                      >
                        <button
                          type="button"
                          className={`segmented-btn ${playMode === 'classic' ? 'active' : ''}`}
                          onClick={() => handleSwitchPlayMode('classic')}
                        >
                          Classic
                        </button>
                        <button
                          type="button"
                          className={`segmented-btn ${playMode === 'idle' ? 'active' : ''}`}
                          onClick={() => handleSwitchPlayMode('idle')}
                        >
                          Idle
                        </button>
                      </div>
                      {!effectiveRunEnded && (
                        <button
                          type="button"
                          className="btn btn-secondary"
                          onClick={() => navigateTo('hub')}
                        >
                          {t.otherGame}
                        </button>
                      )}
                    </div>
                  </div>

                  <div
                    className={`result-slot ${
                      lastTurnFeedback ? (lastTurnFeedback.hit ? 'hit' : 'miss') : ''
                    }`}
                    role="status"
                    aria-live="polite"
                  >
                    {lastTurnFeedback ? (
                      <div>
                        <strong>{lastTurnFeedback.hit ? t.hitLabel : t.missLabel}</strong>
                        <span style={{ marginLeft: 10, opacity: 0.92 }}>
                          {t.tipLabel}: {lastTurnFeedback.predictionLabel} | {t.resultLabel}:{' '}
                          {lastTurnFeedback.outcomeLabel}
                        </span>
                      </div>
                    ) : (
                      <span>{t.readyPrompt}</span>
                    )}
                  </div>

                  {activeGame === 'coin' && (
                    <CoinGame
                      disabled={effectiveRunEnded}
                      currentProbability={effectiveProb}
                      reducedMotion={reducedMotion}
                      coinSkin={profile.cosmetics.coinSkin}
                      unlocks={getCoinUnlockState(profile.unlockedIds)}
                      lang={lang}
                      onQuickRestart={effectiveRunEnded ? handleQuickRestartInGame : undefined}
                      quickRestartLabel={t.quickRestart}
                      runEndedControls={endScreenBtn}
                      onResult={handleGameResult}
                    />
                  )}
                  {activeGame === 'dice' && (
                    <DiceGame
                      disabled={effectiveRunEnded}
                      currentProbability={effectiveProb}
                      reducedMotion={reducedMotion}
                      diceSkin={profile.cosmetics.diceSkin}
                      unlocks={getDiceUnlockState(profile.unlockedIds)}
                      lang={lang}
                      onQuickRestart={effectiveRunEnded ? handleQuickRestartInGame : undefined}
                      quickRestartLabel={t.quickRestart}
                      runEndedControls={endScreenBtn}
                      onResult={handleGameResult}
                    />
                  )}
                  {activeGame === 'card' && (
                    <CardGame
                      disabled={effectiveRunEnded}
                      currentProbability={effectiveProb}
                      reducedMotion={reducedMotion}
                      cardBack={profile.cosmetics.cardBack}
                      unlocks={getCardUnlockState(profile.unlockedIds)}
                      lang={lang}
                      onQuickRestart={effectiveRunEnded ? handleQuickRestartInGame : undefined}
                      quickRestartLabel={t.quickRestart}
                      runEndedControls={endScreenBtn}
                      onResult={handleGameResult}
                    />
                  )}
                </section>

                <ProbabilityBar
                  probability={effectiveProb}
                  history={history}
                  lang={lang}
                  hitCountOverride={isIdle ? idleState.currentHits : undefined}
                />
              </div>

              {isIdle && (
                <IdlePanel
                  state={idleState}
                  equippedCharm={idleCharm}
                  unlockedCharms={unlockedCharms}
                  lang={lang}
                  onBuyUpgrade={handleBuyIdleUpgrade}
                  onToggleBot={handleToggleIdleBot}
                  onSetBotStrategy={handleSetIdleBotStrategy}
                  onSelectCharm={setIdleCharm}
                  onPrestige={handleIdlePrestige}
                  onOpenHelp={() => setActiveMechanicPopupId('welcome_idle')}
                />
              )}
            </div>
          )
        })()}

        {screen === 'end' && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
            <section className="panel">
              <h1 className="h1" style={{ marginBottom: 8 }}>
                {successfulCount > 0 ? t.runEndedScore(formatPercent(probability)) : t.runEndedNoHit}
              </h1>
              <p className="subtitle" style={{ marginBottom: 18 }}>
                {successfulCount === 0 && t.runEndedFirstMiss}
                {successfulCount > 0 &&
                  probability >= MIN_PROBABILITY_EXCLUSIVE &&
                  t.runEndedUnder50(successfulCount, formatPercent(probability))}
                {successfulCount > 0 &&
                  probability < MIN_PROBABILITY_EXCLUSIVE &&
                  lastQualified &&
                  t.runEndedSummary(successfulCount, formatOdds(probability), lastRank)}
                {successfulCount > 0 &&
                  probability < MIN_PROBABILITY_EXCLUSIVE &&
                  !lastQualified &&
                  cutoffProbability !== null &&
                  t.runEndedNotTop(
                    LEADERBOARD_CAP.toLocaleString('de-DE'),
                    formatPercent(cutoffProbability),
                  )}
              </p>

              {history.length > 0 && (
                <div
                  className="history-strip"
                  style={{ marginTop: 0, paddingTop: 0, borderTop: 'none', marginBottom: 20 }}
                >
                  {history.map((step, index) => (
                    <span key={step.id} className={`history-chip ${step.hit ? 'hit' : 'miss'}`}>
                      #{index + 1} {step.predictionLabel} → {step.outcomeLabel}
                    </span>
                  ))}
                </div>
              )}

              <div className="stack-row">
                <button type="button" className="btn btn-primary" onClick={handleStartNewRun}>
                  {t.newRun}
                </button>
                <button type="button" className="btn btn-secondary" onClick={handleLogout}>
                  {t.logout}
                </button>
              </div>
            </section>

            <section className="panel panel-compact">
              <h2 className="h2" style={{ marginBottom: 12 }}>
                {t.leaderboardTitle}
              </h2>
              <LeaderboardTable
                entries={leaderboard}
                highlightId={lastEntryId}
                page={lbPage}
                pageSize={DEFAULT_PAGE_SIZE}
                totalPages={lbTotalPages}
                totalCount={lbTotalCount}
                lang={lang}
                onPageChange={(nextPage) => void loadLeaderboardData(nextPage)}
                loading={lbLoading}
                error={lbError}
                onRetry={() => loadLeaderboardData(lbPage)}
                onSelectEntry={setSelectedEntry}
                onSelectPlayer={(name) => void handleSelectPlayer(name)}
              />
            </section>
          </div>
        )}
      </main>

      <MellowFooter />

      <Modal open={rulesOpen} title={t.rulesTitle} closeLabel={t.close} onClose={() => setRulesOpen(false)}>
        <ul className="rules-list">
          <li>
            <strong>{lang === 'de' ? 'Ziel:' : 'Goal:'}</strong>{' '}
            {lang === 'de'
              ? 'Drücke deine kumulative Wahrscheinlichkeit so weit wie möglich nach unten, indem du Zufallsereignisse exakt vorhersagst.'
              : 'Push your cumulative probability as low as possible by predicting random outcomes accurately.'}
          </li>
          <li>
            <strong>Sudden Death:</strong>{' '}
            {lang === 'de'
              ? 'Jeder Zug multipliziert deine aktuelle Wahrscheinlichkeit mit der Zug-Chance. Der erste Fehlversuch beendet den Run sofort.'
              : 'Every move multiplies your current probability. The very first miss ends the run immediately.'}
          </li>
          <li>
            <strong>{lang === 'de' ? 'Mehrfachauswahl:' : 'Multi-Select:'}</strong>{' '}
            {lang === 'de'
              ? 'Du kannst bei Münze, Würfel und Karten mehrere Optionen kombinieren – die Wahrscheinlichkeit passt sich exakt an.'
              : 'Combine multiple outcomes across coin, dice, and cards – odds adjust mathematically in real time.'}
          </li>
          <li>
            <strong>{t.leaderboardTitle}:</strong>{' '}
            {lang === 'de'
              ? `Jeder Run mit einer Wahrscheinlichkeit unter 50 % wird als eigener Eintrag gewertet (auch mehrfach pro Spieler, maximal ${LEADERBOARD_CAP.toLocaleString('de-DE')} Plätze). Ein Klick auf einen Eintrag zeigt die genaue Gewinnsequenz.`
              : `Every run under 50% is recorded as its own entry (multiple entries per player allowed, up to ${LEADERBOARD_CAP.toLocaleString('en-US')} ranks). Click any entry to inspect its winning sequence.`}
          </li>
        </ul>
      </Modal>

      <Modal open={settingsOpen} title={t.optionsTitle} closeLabel={t.close} onClose={() => setSettingsOpen(false)}>
        <div className="setting-row">
          <div>
            <div style={{ fontWeight: 600, fontSize: 15 }}>{t.languageTitle}</div>
            <div className="subtitle">{t.languageDesc}</div>
          </div>
          <div className="segmented">
            <button
              type="button"
              className={`segmented-btn ${lang === 'de' ? 'active' : ''}`}
              onClick={() => setLang('de')}
            >
              Deutsch
            </button>
            <button
              type="button"
              className={`segmented-btn ${lang === 'en' ? 'active' : ''}`}
              onClick={() => setLang('en')}
            >
              English
            </button>
          </div>
        </div>
        <div className="setting-row">
          <div>
            <div style={{ fontWeight: 600, fontSize: 15 }}>{t.reducedMotionTitle}</div>
            <div className="subtitle">{t.reducedMotionDesc}</div>
          </div>
          <button
            type="button"
            role="switch"
            aria-checked={reducedMotion}
            className={`choice-btn ${reducedMotion ? 'selected' : ''}`}
            onClick={() => setReducedMotion((v) => !v)}
          >
            {reducedMotion ? t.on : t.off}
          </button>
        </div>
      </Modal>

      <ProgressionModal
        open={progressionOpen}
        profile={profile}
        lang={lang}
        onClose={() => setProgressionOpen(false)}
        onUpdateCosmetics={handleUpdateCosmetics}
      />

      <Modal
        open={selectedEntry !== null}
        title={
          selectedEntry
            ? lang === 'de'
              ? `Run von ${selectedEntry.playerName}`
              : `Run by ${selectedEntry.playerName}`
            : lang === 'de'
              ? 'Run-Details'
              : 'Run Details'
        }
        closeLabel={t.close}
        onClose={() => setSelectedEntry(null)}
      >
        {selectedEntry && (
          <div>
            <div className="stack-row" style={{ justifyContent: 'space-between', marginBottom: 8 }}>
              <span
                className="mono"
                style={{ fontSize: 22, fontWeight: 700, color: 'var(--accent-hover)' }}
              >
                {formatPercent(selectedEntry.probability)}
              </span>
              <span className="mono" style={{ fontSize: 14, color: 'var(--mint)' }}>
                {formatOdds(selectedEntry.probability)} · {selectedEntry.steps}{' '}
                {lang === 'de'
                  ? selectedEntry.steps === 1
                    ? 'Zug'
                    : 'Züge'
                  : selectedEntry.steps === 1
                    ? 'Move'
                    : 'Moves'}
              </span>
            </div>

            {selectedEntry.details && selectedEntry.details.length > 0 ? (
              <div className="sequence-list">
                {selectedEntry.details.map((step, idx) => (
                  <div key={idx} className="sequence-item">
                    <div>
                      <div style={{ fontWeight: 600 }}>
                        #{idx + 1} {GAME_TITLES[lang][step.game]}
                      </div>
                      <div className="subtitle" style={{ fontSize: 12 }}>
                        {t.tipLabel}: {step.predictionLabel} → {t.resultLabel}: {step.outcomeLabel}
                      </div>
                    </div>
                    <span className="mono" style={{ color: 'var(--mint)', whiteSpace: 'nowrap' }}>
                      {formatPercent(step.stepProbability)}
                    </span>
                  </div>
                ))}
              </div>
            ) : (
              <div className="sequence-list">
                {(selectedEntry.summary ||
                  (lang === 'de' ? 'Keine Detaildaten vorhanden' : 'No detailed sequence available'))
                  .split(' | ')
                  .map((part, idx) => (
                    <div key={idx} className="sequence-item">
                      <div>
                        <div style={{ fontWeight: 600 }}>
                          #{idx + 1} {inferGameTitleFromSummary(part, lang)}
                        </div>
                        <div className="subtitle" style={{ fontSize: 12 }}>
                          {t.resultLabel}: {part}
                        </div>
                      </div>
                    </div>
                  ))}
              </div>
            )}
          </div>
        )}
      </Modal>

      <Modal
        open={selectedPlayerName !== null}
        title={
          selectedPlayerName
            ? lang === 'de'
              ? `Spieler-Profil · ${selectedPlayerName}`
              : `Player Profile · ${selectedPlayerName}`
            : lang === 'de'
              ? 'Spieler-Profil'
              : 'Player Profile'
        }
        closeLabel={t.close}
        onClose={() => {
          setSelectedPlayerName(null)
          setSelectedPlayerProfile(null)
        }}
      >
        {loadingPlayerProfile && (
          <p className="subtitle" role="status">
            {lang === 'de' ? 'Lade Spielerdaten…' : 'Loading player profile…'}
          </p>
        )}
        {!loadingPlayerProfile && selectedPlayerProfile && (
          <div>
            <div className="stack-row" style={{ justifyContent: 'space-between', marginBottom: 14 }}>
              <div>
                <div style={{ fontSize: 18, fontWeight: 700 }}>
                  {selectedPlayerProfile.playerName}
                </div>
                <div className="subtitle" style={{ fontSize: 12 }}>
                  {selectedPlayerProfile.badge
                    ? `${lang === 'de' ? 'Titel' : 'Title'}: ${selectedPlayerProfile.badge}`
                    : lang === 'de'
                      ? 'Kein Titel ausgerüstet'
                      : 'No title equipped'}
                </div>
              </div>
              <span className="history-chip hit mono">
                {selectedPlayerProfile.unlockedIds.length}/{ACHIEVEMENTS.length}{' '}
                {lang === 'de' ? 'Erfolge' : 'Achievements'}
              </span>
            </div>

            <div className="player-card-grid">
              <div className="player-stat-card">
                <div className="player-stat-label">
                  {lang === 'de' ? 'Gespielte Runs' : 'Runs Played'}
                </div>
                <div className="player-stat-value mono">
                  {selectedPlayerProfile.runsPlayed.toLocaleString(lang === 'de' ? 'de-DE' : 'en-US')}
                </div>
              </div>

              <div className="player-stat-card">
                <div className="player-stat-label">
                  {lang === 'de' ? 'Ø Zug-Risiko' : 'Avg Move Risk'}
                </div>
                <div className="player-stat-value mono" style={{ color: 'var(--accent-hover)' }}>
                  {selectedPlayerProfile.avgMoveProbability !== null
                    ? formatPercent(selectedPlayerProfile.avgMoveProbability)
                    : '—'}
                </div>
              </div>

              <div className="player-stat-card">
                <div className="player-stat-label">
                  {lang === 'de' ? 'Treffer gesamt' : 'Total Hits'}
                </div>
                <div className="player-stat-value mono" style={{ color: 'var(--mint)' }}>
                  {selectedPlayerProfile.totalHits.toLocaleString(lang === 'de' ? 'de-DE' : 'en-US')}
                </div>
              </div>

              <div className="player-stat-card">
                <div className="player-stat-label">
                  {lang === 'de' ? 'Bester Run' : 'Best Run'}
                </div>
                <div className="player-stat-value mono">
                  {selectedPlayerProfile.bestProbability !== null
                    ? formatPercent(selectedPlayerProfile.bestProbability)
                    : '—'}
                </div>
              </div>
            </div>

            <div>
              <div className="field-label" style={{ marginBottom: 8 }}>
                {lang === 'de' ? 'Freigeschaltete Erfolge' : 'Unlocked Achievements'}
              </div>
              {selectedPlayerProfile.unlockedIds.length === 0 ? (
                <p className="subtitle" style={{ fontSize: 13 }}>
                  {lang === 'de'
                    ? 'Noch keine Erfolge freigeschaltet.'
                    : 'No achievements unlocked yet.'}
                </p>
              ) : (
                <div className="choice-grid">
                  {selectedPlayerProfile.unlockedIds.map((id) => {
                    const def = ACHIEVEMENTS.find((a) => a.id === id)
                    if (!def) return null
                    return (
                      <span key={id} className="history-chip hit">
                        {lang === 'en' ? def.titleEn : def.title}
                      </span>
                    )
                  })}
                </div>
              )}
            </div>
          </div>
        )}
      </Modal>

      <Modal
        open={Boolean(activeMechanicPopupId && MECHANIC_POPUPS[activeMechanicPopupId])}
        title={
          activeMechanicPopupId && MECHANIC_POPUPS[activeMechanicPopupId]
            ? lang === 'en'
              ? MECHANIC_POPUPS[activeMechanicPopupId].titleEn
              : MECHANIC_POPUPS[activeMechanicPopupId].titleDe
            : ''
        }
        onClose={() => setActiveMechanicPopupId(null)}
        closeLabel={t.close}
      >
        {activeMechanicPopupId && MECHANIC_POPUPS[activeMechanicPopupId] && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
            <span className="history-chip hit" style={{ alignSelf: 'flex-start' }}>
              {lang === 'en'
                ? MECHANIC_POPUPS[activeMechanicPopupId].badgeEn
                : MECHANIC_POPUPS[activeMechanicPopupId].badgeDe}
            </span>
            <p style={{ margin: 0, lineHeight: 1.55, color: 'var(--text)' }}>
              {lang === 'en'
                ? MECHANIC_POPUPS[activeMechanicPopupId].bodyEn
                : MECHANIC_POPUPS[activeMechanicPopupId].bodyDe}
            </p>
            <div
              className="idle-inspector"
              style={{ marginTop: 4 }}
            >
              <div className="idle-inspector-body" style={{ color: 'var(--text)' }}>
                {lang === 'en'
                  ? MECHANIC_POPUPS[activeMechanicPopupId].tipEn
                  : MECHANIC_POPUPS[activeMechanicPopupId].tipDe}
              </div>
            </div>
            <div className="stack-row" style={{ justifyContent: 'flex-end', marginTop: 4 }}>
              <button
                type="button"
                className="btn btn-primary"
                onClick={() => setActiveMechanicPopupId(null)}
              >
                {lang === 'en' ? 'Got it!' : 'Verstanden!'}
              </button>
            </div>
          </div>
        )}
      </Modal>
    </div>
  )
}

export default App
