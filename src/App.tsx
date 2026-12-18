import { useCallback, useEffect, useRef, useState, type FormEvent } from 'react'
import { IdleCockpit } from './components/IdleCockpit'
import { Modal } from './components/Modal'
import {
  PixelAchievementBadge,
  PixelCoinSprite,
  PixelIcon,
  PixelOmiPortrait,
  PixelTrophySprite,
} from './components/PixelArt'
import { ASCENT_CHALLENGES, type AscentPerkId, type ChallengeId, type CompanionId } from './game/companions'
import { createFastRng, formatCompact } from './game/engine'
import { TRANSLATIONS, type Lang } from './game/i18n'
import {
  ALL_IDLE_ACHIEVEMENTS,
  IDLE_ACHIEVEMENT_CATEGORY_LABELS,
  type IdleAchievementCategory,
} from './game/idleAchievements'
import {
  abandonAscentChallenge,
  buyAscentPerk,
  buyIdleUpgradeBulk,
  buyShelfUpgrade,
  computeOfflineProgress,
  createInitialIdleState,
  getCurrentEra,
  MECHANIC_POPUPS,
  performManualIdlePlay,
  performPrestige,
  restartManualIdleRun,
  settlePaparazziCrisisWithShards,
  settleTaxCrisisWithShards,
  startAscentChallenge,
  tickIdleState,
  toggleEquipCompanion,
  TROPHY_DEFS,
  type BotStrategy,
  type IdleState,
  type IdleUpgradeId,
  type TowerId,
  type TrophyId,
} from './game/idleEngine'
import {
  authenticatePlayer,
  loadSavedSession,
  saveSession,
  type PlayerSession,
} from './game/leaderboard'
import { soundEngine, type SoundSettings } from './game/soundEngine'
import type { CharmId, GameId } from './game/types'

const REDUCED_MOTION_KEY = 'wato_reduced_motion'
const LANG_KEY = 'wato_lang'
const IDLE_CHARM_KEY = 'wato_omi_charm_v2'

/** Fresh v2 save namespace so old test unlocks do not pollute the clean reboot. */
function getIdleStorageKey(playerName?: string | null): string {
  return `wato_omi_save_v2_${playerName ? playerName.toLowerCase() : 'guest'}`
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
      manual: { ...base.manual, ...(parsed.manual ?? {}) },
      upgrades: { ...base.upgrades, ...(parsed.upgrades ?? {}) },
      purchasedShelfUpgrades: Array.isArray(parsed.purchasedShelfUpgrades)
        ? parsed.purchasedShelfUpgrades
        : [],
      bots: {
        coin: { ...base.bots.coin, ...(parsed.bots?.coin ?? {}) },
        dice: { ...base.bots.dice, ...(parsed.bots?.dice ?? {}) },
        card: { ...base.bots.card, ...(parsed.bots?.card ?? {}) },
        roulette: { ...base.bots.roulette, ...(parsed.bots?.roulette ?? {}) },
        lotto: { ...base.bots.lotto, ...(parsed.bots?.lotto ?? {}) },
        oracle: { ...base.bots.oracle, ...(parsed.bots?.oracle ?? {}) },
      },
      taxCrisis: {
        ...base.taxCrisis,
        ...(parsed.taxCrisis ?? {}),
        proofs:
          Array.isArray(parsed.taxCrisis?.proofs) && parsed.taxCrisis.proofs.length === 3
            ? parsed.taxCrisis.proofs
            : base.taxCrisis.proofs,
      },
      paparazziCrisis: {
        ...base.paparazziCrisis,
        ...(parsed.paparazziCrisis ?? {}),
        proofs:
          Array.isArray(parsed.paparazziCrisis?.proofs) && parsed.paparazziCrisis.proofs.length === 3
            ? parsed.paparazziCrisis.proofs
            : base.paparazziCrisis.proofs,
      },
      ascentPerks: { ...base.ascentPerks, ...(parsed.ascentPerks ?? {}) },
      lifetimeCoresClaimed:
        typeof parsed.lifetimeCoresClaimed === 'number'
          ? parsed.lifetimeCoresClaimed
          : typeof parsed.paradoxCores === 'number'
            ? parsed.paradoxCores
            : 0,
      activeChallengeId: parsed.activeChallengeId ?? null,
      completedChallenges: Array.isArray(parsed.completedChallenges)
        ? parsed.completedChallenges
        : [],
      equippedCompanions: Array.isArray(parsed.equippedCompanions)
        ? parsed.equippedCompanions
        : [],
      heat: typeof parsed.heat === 'number' ? parsed.heat : 0,
      auditPenaltyLeft: typeof parsed.auditPenaltyLeft === 'number' ? parsed.auditPenaltyLeft : 0,
      everDefeatedTax: Boolean(parsed.everDefeatedTax),
      everDefeatedPaparazzi: Boolean(parsed.everDefeatedPaparazzi),
      checkedBucketIds: Array.isArray(parsed.checkedBucketIds) ? parsed.checkedBucketIds : [],
      unlockedTrophies: Array.isArray(parsed.unlockedTrophies) ? parsed.unlockedTrophies : [],
      unlockedAchievements: Array.isArray(parsed.unlockedAchievements)
        ? parsed.unlockedAchievements
        : [],
      seenPopups: Array.isArray(parsed.seenPopups) ? parsed.seenPopups : [],
    }
  } catch {
    return createInitialIdleState()
  }
}

export function App() {
  const [session, setSession] = useState<PlayerSession | null>(() => loadSavedSession())
  const [authMode, setAuthMode] = useState<'register' | 'login'>('register')
  const [nameInput, setNameInput] = useState('')
  const [passwordInput, setPasswordInput] = useState('')
  const [authError, setAuthError] = useState<string | null>(null)
  const [authLoading, setAuthLoading] = useState(false)

  const [lang, setLang] = useState<Lang>(() => {
    try {
      return localStorage.getItem(LANG_KEY) === 'en' ? 'en' : 'de'
    } catch {
      return 'de'
    }
  })
  const [reducedMotion, setReducedMotion] = useState<boolean>(() => {
    try {
      return localStorage.getItem(REDUCED_MOTION_KEY) === 'true'
    } catch {
      return false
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
  const idleStateRef = useRef<IdleState>(idleState)
  useEffect(() => {
    idleStateRef.current = idleState
  }, [idleState])

  const [activeMechanicPopupId, setActiveMechanicPopupId] = useState<string | null>(null)
  const [optionsOpen, setOptionsOpen] = useState(false)
  const [achievementsOpen, setAchievementsOpen] = useState(false)
  const [achFilter, setAchFilter] = useState<'all' | IdleAchievementCategory>('all')
  const [importText, setImportText] = useState('')
  const [toasts, setToasts] = useState<{ id: string; title: string; reward?: string }[]>([])
  const [soundSettings, setSoundSettings] = useState<SoundSettings>(() =>
    soundEngine.getSettings(),
  )

  const updateSound = useCallback((partial: Partial<SoundSettings>) => {
    soundEngine.unlock()
    setSoundSettings(soundEngine.updateSettings(partial))
  }, [])

  const t = TRANSLATIONS[lang]
  const isEn = lang === 'en'
  const era = session ? getCurrentEra(idleState) : 'kitchen'

  const pushToast = useCallback((title: string, reward?: string) => {
    const id = `${Date.now()}-${Math.random().toString(36).slice(2, 6)}`
    setToasts((prev) => [...prev.slice(-3), { id, title, reward }])
    window.setTimeout(() => {
      setToasts((prev) => prev.filter((item) => item.id !== id))
    }, 4200)
  }, [])

  // Sync Era, Language, Reduced Motion & Audio Engine
  useEffect(() => {
    document.documentElement.dataset.idleEra = era
    soundEngine.setEra(era)
  }, [era])

  // Unlock Web Audio cleanly on first user gesture
  useEffect(() => {
    const onFirstGesture = () => {
      soundEngine.unlock()
    }
    window.addEventListener('pointerdown', onFirstGesture, { once: true })
    window.addEventListener('keydown', onFirstGesture, { once: true })
    return () => {
      window.removeEventListener('pointerdown', onFirstGesture)
      window.removeEventListener('keydown', onFirstGesture)
    }
  }, [])

  // Sync Rate Surge state & play Surge power-up SFX on trigger
  const prevSurgeActiveRef = useRef<boolean>(idleState.rateSurgeActiveLeft > 0)
  useEffect(() => {
    const isSurge = idleState.rateSurgeActiveLeft > 0
    soundEngine.setSurgeActive(isSurge)
    if (isSurge && !prevSurgeActiveRef.current) {
      soundEngine.playSurgeStart()
    }
    prevSurgeActiveRef.current = isSurge
  }, [idleState.rateSurgeActiveLeft])

  useEffect(() => {
    document.documentElement.dataset.reducedMotion = reducedMotion ? 'true' : 'false'
    try {
      localStorage.setItem(REDUCED_MOTION_KEY, String(reducedMotion))
    } catch {
      // ignore
    }
  }, [reducedMotion])

  useEffect(() => {
    document.documentElement.lang = lang
    try {
      localStorage.setItem(LANG_KEY, lang)
    } catch {
      // ignore
    }
  }, [lang])

  useEffect(() => {
    try {
      localStorage.setItem(IDLE_CHARM_KEY, idleCharm)
    } catch {
      // ignore
    }
  }, [idleCharm])

  // Load account-specific v2 Idle save + Offline progress + Welcome popup
  useEffect(() => {
    if (!session) return
    const loaded = loadIdleStateFromStorage(session.playerName)
    const offline = computeOfflineProgress(loaded, Date.now(), idleCharm, fastRngRef.current)
    setIdleState(offline.nextState)

    if (!offline.nextState.seenPopups.includes('welcome_idle')) {
      setIdleState((prev) =>
        prev.seenPopups.includes('welcome_idle')
          ? prev
          : { ...prev, seenPopups: [...prev.seenPopups, 'welcome_idle'] },
      )
      setActiveMechanicPopupId('welcome_idle')
    }

    if (offline.shardsEarned >= 1) {
      const mins = Math.max(1, Math.round(offline.elapsedSec / 60))
      pushToast(
        isEn ? `Offline Progress (${mins}m)` : `Offline-Fortschritt (${mins} Min.)`,
        `+${formatCompact(offline.shardsEarned, lang)} Odds-Shards`,
      )
    }
    // Only run on login/account change
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [session?.playerName])

  // Detect newly unlocked Idle Achievements and show crisp pixel toasts
  const prevAchCountRef = useRef<number>(idleState.unlockedAchievements.length)
  useEffect(() => {
    const prevCount = prevAchCountRef.current
    const curr = idleState.unlockedAchievements
    if (curr.length > prevCount) {
      soundEngine.playMilestoneFanfare()
      const newlyUnlocked = curr.slice(prevCount)
      for (const achId of newlyUnlocked) {
        const def = ALL_IDLE_ACHIEVEMENTS.find((a) => a.id === achId)
        if (def) {
          pushToast(
            isEn ? `Achievement: ${def.titleEn}` : `Erfolg: ${def.titleDe}`,
            isEn ? '+1 Omi Karma' : '+1 Omi-Karma',
          )
        }
      }
    }
    prevAchCountRef.current = curr.length
  }, [idleState.unlockedAchievements, isEn, pushToast])

  // Detect newly completed Ascent Challenges and celebrate with toast + fanfare!
  const prevChalCountRef = useRef<number>((idleState.completedChallenges ?? []).length)
  useEffect(() => {
    const curr = idleState.completedChallenges ?? []
    if (curr.length > prevChalCountRef.current) {
      soundEngine.playMilestoneFanfare()
      const newlyDone = curr.slice(prevChalCountRef.current)
      for (const cid of newlyDone) {
        const def = ASCENT_CHALLENGES.find((c) => c.id === cid)
        if (def) {
          pushToast(
            isEn ? `Challenge Cleared: ${def.nameEn}` : `Challenge gemeistert: ${def.nameDe}`,
            isEn ? def.rewardEn : def.rewardDe,
          )
        }
      }
    }
    prevChalCountRef.current = curr.length
  }, [idleState.completedChallenges, isEn, pushToast])

  // Detect Tax Office & Paparazzi Crisis start & victory for automatic info popups
  const prevTaxActiveRef = useRef<boolean>(idleState.taxCrisis.active)
  const prevTaxDefeatedRef = useRef<boolean>(idleState.taxCrisis.defeated)
  const prevPapActiveRef = useRef<boolean>(idleState.paparazziCrisis.active)
  const prevPapDefeatedRef = useRef<boolean>(idleState.paparazziCrisis.defeated)
  useEffect(() => {
    if (idleState.taxCrisis.active && !prevTaxActiveRef.current) {
      setActiveMechanicPopupId('tax_crisis_start')
      soundEngine.playCrisisAlert()
    }
    if (idleState.taxCrisis.defeated && !prevTaxDefeatedRef.current) {
      setActiveMechanicPopupId('tax_crisis_won')
      soundEngine.playMilestoneFanfare()
    }
    if (idleState.paparazziCrisis.active && !prevPapActiveRef.current) {
      setActiveMechanicPopupId('paparazzi_crisis_start')
      soundEngine.playCrisisAlert()
    }
    if (idleState.paparazziCrisis.defeated && !prevPapDefeatedRef.current) {
      setActiveMechanicPopupId('paparazzi_crisis_won')
      soundEngine.playMilestoneFanfare()
    }
    prevTaxActiveRef.current = idleState.taxCrisis.active
    prevTaxDefeatedRef.current = idleState.taxCrisis.defeated
    prevPapActiveRef.current = idleState.paparazziCrisis.active
    prevPapDefeatedRef.current = idleState.paparazziCrisis.defeated
  }, [
    idleState.taxCrisis.active,
    idleState.taxCrisis.defeated,
    idleState.paparazziCrisis.active,
    idleState.paparazziCrisis.defeated,
  ])

  // 10 Hz headless Idle tick loop + 5s throttled localStorage save
  useEffect(() => {
    if (!session) return
    const tickTimer = window.setInterval(() => {
      setIdleState((prev) => {
        const next = tickIdleState(prev, 0.1, idleCharm, fastRngRef.current)
        // Subtle, strictly throttled background coin ping ONLY for special bot events (CRIT or 3+ streak)
        for (const key of ['coin', 'dice', 'card', 'roulette', 'lotto', 'oracle'] as TowerId[]) {
          const bPrev = prev.bots[key]
          const bNext = next.bots[key]
          if (bNext && bPrev && bNext.lastPulseAt > bPrev.lastPulseAt && bNext.lastHit) {
            if (bNext.lastOutcome === 'CRIT!') {
              soundEngine.playBackgroundCoinPing(true)
              break
            } else if (bNext.currentHits >= 3) {
              soundEngine.playBackgroundCoinPing(false)
              break
            }
          }
        }
        return next
      })
    }, 100)

    const saveNow = () => {
      try {
        localStorage.setItem(
          getIdleStorageKey(session.playerName),
          JSON.stringify(idleStateRef.current),
        )
      } catch {
        // ignore quota errors
      }
    }
    const saveTimer = window.setInterval(saveNow, 5000)
    window.addEventListener('beforeunload', saveNow)

    return () => {
      window.clearInterval(tickTimer)
      window.clearInterval(saveTimer)
      window.removeEventListener('beforeunload', saveNow)
      saveNow()
    }
  }, [session, idleCharm])

  const handleAuthSubmit = async (e: FormEvent) => {
    e.preventDefault()
    setAuthError(null)
    setAuthLoading(true)
    const result = await authenticatePlayer(authMode, nameInput, passwordInput)
    setAuthLoading(false)
    if (!result.session) {
      setAuthError(result.error ?? (isEn ? 'Authentication failed.' : 'Anmeldung fehlgeschlagen.'))
      return
    }
    saveSession(result.session)
    setSession(result.session)
    setPasswordInput('')
  }

  const handleLogout = () => {
    if (session) {
      try {
        localStorage.setItem(
          getIdleStorageKey(session.playerName),
          JSON.stringify(idleStateRef.current),
        )
      } catch {
        // ignore
      }
    }
    saveSession(null)
    setSession(null)
    setNameInput('')
    setPasswordInput('')
    setAuthError(null)
  }

  const handleManualIdlePlay = (res: {
    game: GameId
    predictionLabel: string
    outcomeLabel: string
    stepProbability: number
    hit: boolean
  }) => {
    soundEngine.playTableAction(res.game)
    setIdleState((prev) => {
      const { nextState, shielded, crit } = performManualIdlePlay(
        prev,
        res.stepProbability,
        res.hit,
        idleCharm,
        res.outcomeLabel,
      )
      if (shielded) {
        soundEngine.playShieldBlock()
      } else if (res.hit) {
        soundEngine.playManualHit(nextState.manual.hits, crit)
      } else {
        soundEngine.playManualMiss()
      }
      return nextState
    })
  }

  const handleManualIdleRestart = () => {
    setIdleState((prev) => restartManualIdleRun(prev))
  }

  const handleBuyIdleUpgrade = (id: IdleUpgradeId, amount: 1 | 5 | 'max' = 1) => {
    setIdleState((prev) => {
      const next = buyIdleUpgradeBulk(prev, id, amount)
      if (next !== prev) {
        soundEngine.playBuyUpgrade()
        if (
          (id === 'autoRestart' || id === 'coinBot' || id === 'rateTuner') &&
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

  const handleBuyShelfUpgrade = (shelfId: string) => {
    setIdleState((prev) => {
      const next = buyShelfUpgrade(prev, shelfId)
      if (next !== prev) soundEngine.playBuyUpgrade()
      return next
    })
  }

  const handleToggleIdleBot = (tower: TowerId) => {
    setIdleState((prev) => ({
      ...prev,
      bots: {
        ...prev.bots,
        [tower]: { ...prev.bots[tower], enabled: !prev.bots[tower].enabled },
      },
    }))
  }

  const handleSetIdleBotStrategy = (tower: TowerId, strategy: BotStrategy) => {
    setIdleState((prev) => ({
      ...prev,
      bots: {
        ...prev.bots,
        [tower]: { ...prev.bots[tower], strategy },
      },
    }))
  }

  const handleIdlePrestige = () => {
    setIdleState((prev) => {
      const next = performPrestige(prev, idleCharm)
      if (next !== prev) soundEngine.playAscentChord()
      if (next.ascentsCount === 1 && !next.seenPopups.includes('ascent_1_companions')) {
        next.seenPopups = [...next.seenPopups, 'ascent_1_companions']
        window.setTimeout(() => setActiveMechanicPopupId('ascent_1_companions'), 120)
      }
      return next
    })
    pushToast(isEn ? 'Paradox Ascent complete!' : 'Paradox-Ascent abgeschlossen!')
  }

  const handleToggleCompanion = (id: CompanionId) => {
    setIdleState((prev) => toggleEquipCompanion(prev, id))
  }

  const handleBuyAscentPerk = (id: AscentPerkId) => {
    setIdleState((prev) => {
      const next = buyAscentPerk(prev, id)
      if (next !== prev) soundEngine.playBuyUpgrade()
      return next
    })
  }

  const handleStartChallenge = (id: ChallengeId) => {
    setIdleState((prev) => {
      const next = startAscentChallenge(prev, id)
      if (next !== prev) soundEngine.playAscentChord()
      return next
    })
    const def = ASCENT_CHALLENGES.find((c) => c.id === id)
    if (def) {
      pushToast(
        isEn ? `Challenge Started: ${def.nameEn}` : `Challenge gestartet: ${def.nameDe}`,
        isEn ? def.ruleEn : def.ruleDe,
      )
    }
  }

  const handleAbandonChallenge = () => {
    setIdleState((prev) => abandonAscentChallenge(prev))
    pushToast(isEn ? 'Challenge abandoned.' : 'Challenge abgebrochen.')
  }

  const handleSettleTaxCrisis = () => {
    setIdleState((prev) => settleTaxCrisisWithShards(prev))
  }

  const handleSettlePaparazziCrisis = () => {
    setIdleState((prev) => settlePaparazziCrisisWithShards(prev))
  }

  const handleHardReset = () => {
    const fresh = createInitialIdleState(Date.now())
    setIdleState(fresh)
    if (session) {
      try {
        localStorage.setItem(getIdleStorageKey(session.playerName), JSON.stringify(fresh))
      } catch {
        // ignore
      }
    }
    setOptionsOpen(false)
    pushToast(isEn ? 'Save reset to Stage 0!' : 'Spielstand auf Stufe 0 zurückgesetzt!')
  }

  const handleExportSave = () => {
    const encoded = btoa(unescape(encodeURIComponent(JSON.stringify(idleState))))
    void navigator.clipboard?.writeText(encoded)
    setImportText(encoded)
    pushToast(isEn ? 'Save copied to clipboard!' : 'Spielstand in Zwischenablage kopiert!')
  }

  const handleImportSave = () => {
    try {
      const json = decodeURIComponent(escape(atob(importText.trim())))
      const parsed = JSON.parse(json) as Partial<IdleState>
      const base = createInitialIdleState()
      const merged: IdleState = {
        ...base,
        ...parsed,
        manual: { ...base.manual, ...(parsed.manual ?? {}) },
        upgrades: { ...base.upgrades, ...(parsed.upgrades ?? {}) },
        purchasedShelfUpgrades: Array.isArray(parsed.purchasedShelfUpgrades)
          ? parsed.purchasedShelfUpgrades
          : [],
        bots: {
          coin: { ...base.bots.coin, ...(parsed.bots?.coin ?? {}) },
          dice: { ...base.bots.dice, ...(parsed.bots?.dice ?? {}) },
          card: { ...base.bots.card, ...(parsed.bots?.card ?? {}) },
          roulette: { ...base.bots.roulette, ...(parsed.bots?.roulette ?? {}) },
          lotto: { ...base.bots.lotto, ...(parsed.bots?.lotto ?? {}) },
          oracle: { ...base.bots.oracle, ...(parsed.bots?.oracle ?? {}) },
        },
        ascentPerks: { ...base.ascentPerks, ...(parsed.ascentPerks ?? {}) },
        lifetimeCoresClaimed:
          typeof parsed.lifetimeCoresClaimed === 'number'
            ? parsed.lifetimeCoresClaimed
            : typeof parsed.paradoxCores === 'number'
              ? parsed.paradoxCores
              : 0,
        activeChallengeId: parsed.activeChallengeId ?? null,
        completedChallenges: Array.isArray(parsed.completedChallenges)
          ? parsed.completedChallenges
          : [],
      }
      setIdleState(merged)
      setOptionsOpen(false)
      pushToast(isEn ? 'Save imported!' : 'Spielstand importiert!')
    } catch {
      pushToast(isEn ? 'Invalid save code!' : 'Ungültiger Save-Code!')
    }
  }

  // Unlock Idle charms progressively via Omi's Achievements
  const unlockedCharms: CharmId[] = [
    'none',
    ...(idleState.unlockedAchievements.includes('croissant_done') ? (['lucky-cat'] as CharmId[]) : []),
    ...(idleState.unlockedAchievements.includes('dice_unlocked') ? (['horseshoe'] as CharmId[]) : []),
    ...(idleState.unlockedAchievements.includes('streak_4') ? (['clover'] as CharmId[]) : []),
    ...(idleState.unlockedAchievements.includes('shards_1k') ? (['fortune-coin'] as CharmId[]) : []),
    ...(idleState.unlockedAchievements.includes('first_ascent') ? (['rabbit-foot'] as CharmId[]) : []),
  ]

  return (
    <div className={`px-shell ${session ? 'px-shell-cockpit' : ''}`}>
      {/* Pixel-Art Topbar with Pokémon-Style Trophy Badge Case */}
      <header className="px-topbar">
        <div className="px-brand">
          <PixelCoinSprite side="Kopf" size={30} era={era} />
          <div>
            <div className="px-brand-title">WATO · OMI ERNA</div>
            <div className="px-brand-sub">
              {isEn ? 'What Are The Odds — Pixel Autoclicker' : 'What Are The Odds — Pixel-Autoklicker'}
            </div>
          </div>
        </div>

        {session && (
          <div
            className="px-badge-case"
            aria-label={isEn ? 'Trophy Badges' : 'Trophäen-Orden'}
          >
            {(
              [
                'croissant',
                'coin_gold',
                'ticket',
                'dollar',
                'camera',
                'crown',
                'crystal',
              ] as TrophyId[]
            ).map((tid) => {
              const owned = idleState.unlockedTrophies.includes(tid)
              const def = TROPHY_DEFS[tid]
              return (
                <div
                  key={tid}
                  className={`px-badge-slot ${owned ? 'owned' : 'silhouette'}`}
                  title={
                    owned
                      ? `${isEn ? def.nameEn : def.nameDe} — ${isEn ? def.descEn : def.descDe}`
                      : `${isEn ? 'Locked Trophy' : 'Gesperrte Trophäe'}: ${isEn ? def.descEn : def.descDe}`
                  }
                >
                  <PixelTrophySprite id={tid} size={22} />
                </div>
              )
            })}
          </div>
        )}

        <div className="stack-row">
          {session && (
            <span className="px-player-badge">
              <PixelIcon name="star" size={11} color="var(--accent-hover)" />
              <span>{session.playerName}</span>
            </span>
          )}
          <button
            type="button"
            className={`btn ${soundSettings.bgmEnabled ? 'btn-secondary' : 'btn-ghost'}`}
            style={{ padding: '7px 10px' }}
            title={
              soundSettings.bgmEnabled
                ? isEn
                  ? 'Mute background music'
                  : 'Hintergrundmusik stumm schalten'
                : isEn
                  ? 'Unmute background music'
                  : 'Hintergrundmusik einschalten'
            }
            aria-label={isEn ? 'Toggle background music' : 'Hintergrundmusik umschalten'}
            onClick={() => updateSound({ bgmEnabled: !soundSettings.bgmEnabled })}
          >
            <PixelIcon
              name={soundSettings.bgmEnabled ? 'soundOn' : 'soundOff'}
              size={13}
              color={soundSettings.bgmEnabled ? 'var(--accent-hover)' : 'var(--text-muted)'}
            />
            <span>{isEn ? 'BGM' : 'Musik'}</span>
          </button>
          <button
            type="button"
            className="btn btn-secondary"
            onClick={() => setLang((prev) => (prev === 'de' ? 'en' : 'de'))}
          >
            {lang.toUpperCase()}
          </button>
          {session && (
            <>
              <button
                type="button"
                className="btn btn-secondary"
                onClick={() => setAchievementsOpen(true)}
              >
                <PixelIcon name="star" size={12} color="var(--accent-hover)" />
                <span>
                  {idleState.unlockedAchievements.length}/{ALL_IDLE_ACHIEVEMENTS.length}
                </span>
              </button>
              <button
                type="button"
                className="btn btn-secondary"
                onClick={() => setOptionsOpen(true)}
              >
                {t.options}
              </button>
              <button type="button" className="btn btn-secondary" onClick={handleLogout}>
                {t.logout}
              </button>
            </>
          )}
        </div>
      </header>

      {/* Achievement & Event Toasts */}
      {toasts.length > 0 && (
        <div className="toast-stack" aria-live="polite">
          {toasts.map((item) => (
            <div key={item.id} className="achievement-toast">
              <div className="px-section-title" style={{ marginBottom: 2 }}>
                {item.title}
              </div>
              {item.reward && (
                <div className="mono" style={{ fontSize: 11, color: 'var(--text-muted)' }}>
                  {item.reward}
                </div>
              )}
            </div>
          ))}
        </div>
      )}

      {/* Pixel-Art Login / Register Screen */}
      {!session ? (
        <main className="px-login-wrap">
          <section className="px-card px-login-card">
            <div className="px-login-hero">
              <div className="omi-portrait-frame">
                <PixelOmiPortrait era="kitchen" size={72} />
              </div>
              <div>
                <div className="px-era-pill">
                  {isEn ? 'New Pixel-Art Edition' : 'Neue Pixel-Art-Edition'}
                </div>
                <h1 className="h1" style={{ fontSize: 18, marginBottom: 4 }}>
                  {isEn ? 'Omi Erna Breaks the Odds' : 'Omi Erna sprengt die Statistik'}
                </h1>
                <p style={{ margin: 0, fontSize: 12, color: 'var(--text-muted)' }}>
                  {isEn
                    ? 'Help broke Omi conquer her Bucket List from a warm croissant all the way to Planet Earth.'
                    : 'Hilf Omi Erna vom warmen Croissant bis zur kompletten Erde – mit Risiko, Maschinen & Ascents.'}
                </p>
              </div>
            </div>

            <div className="stack-row" style={{ justifyContent: 'space-between' }}>
              <h2 className="h2" style={{ fontSize: 14 }}>
                {authMode === 'register' ? t.registerTitle : t.loginTitle}
              </h2>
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

            <form
              onSubmit={handleAuthSubmit}
              style={{ display: 'flex', flexDirection: 'column', gap: 12 }}
            >
              <div>
                <label className="field-label" htmlFor="px-player-name">
                  {t.playerName}
                </label>
                <input
                  id="px-player-name"
                  className="text-input"
                  type="text"
                  maxLength={24}
                  autoComplete="username"
                  placeholder={t.playerPlaceholder}
                  value={nameInput}
                  onChange={(e) => setNameInput(e.target.value)}
                />
              </div>

              <div>
                <label className="field-label" htmlFor="px-player-pass">
                  {t.password}
                </label>
                <input
                  id="px-player-pass"
                  className="text-input"
                  type="password"
                  autoComplete={authMode === 'register' ? 'new-password' : 'current-password'}
                  placeholder={t.passwordPlaceholder}
                  value={passwordInput}
                  onChange={(e) => setPasswordInput(e.target.value)}
                />
              </div>

              {authError && (
                <div className="px-error-box" role="alert">
                  {authError}
                </div>
              )}

              <div className="stack-row" style={{ justifyContent: 'flex-end', marginTop: 4 }}>
                <button
                  type="submit"
                  className="btn btn-primary"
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
        </main>
      ) : (
        <IdleCockpit
          state={idleState}
          equippedCharm={idleCharm}
          unlockedCharms={unlockedCharms}
          lang={lang}
          reducedMotion={reducedMotion}
          quickRestartLabel={t.quickRestart}
          onManualPlay={handleManualIdlePlay}
          onManualRestart={handleManualIdleRestart}
          onBuyUpgrade={handleBuyIdleUpgrade}
          onBuyShelfUpgrade={handleBuyShelfUpgrade}
          onToggleBot={handleToggleIdleBot}
          onSetBotStrategy={handleSetIdleBotStrategy}
          onSelectCharm={setIdleCharm}
          onToggleCompanion={handleToggleCompanion}
          onBuyAscentPerk={handleBuyAscentPerk}
          onPrestige={handleIdlePrestige}
          onStartChallenge={handleStartChallenge}
          onAbandonChallenge={handleAbandonChallenge}
          onSettleTaxCrisis={handleSettleTaxCrisis}
          onSettlePaparazziCrisis={handleSettlePaparazziCrisis}
          onOpenAchievements={() => setAchievementsOpen(true)}
          onOpenHelp={() => setActiveMechanicPopupId('welcome_idle')}
        />
      )}

      {/* Options / Save Management Modal */}
      <Modal
        open={optionsOpen}
        title={t.optionsTitle}
        onClose={() => setOptionsOpen(false)}
        closeLabel={t.close}
      >
        <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
          {/* Pixel Audio Controls (BGM + SFX) */}
          <div className="px-audio-settings">
            <div className="stack-row" style={{ justifyContent: 'space-between' }}>
              <div>
                <div className="px-section-title">
                  {isEn ? 'Background Music (Era BGM)' : 'Hintergrundmusik (Ären-Sound)'}
                </div>
                <div style={{ fontSize: 11, color: 'var(--text-muted)' }}>
                  {isEn
                    ? 'Subtle pixel chiptune that adapts to your current Era.'
                    : 'Dezenter Pixel-Soundtrack, der sich deiner aktuellen Ära anpasst.'}
                </div>
              </div>
              <button
                type="button"
                className={`btn ${soundSettings.bgmEnabled ? 'btn-primary' : 'btn-secondary'}`}
                onClick={() => updateSound({ bgmEnabled: !soundSettings.bgmEnabled })}
              >
                {soundSettings.bgmEnabled ? t.on : t.off}
              </button>
            </div>
            <div className="px-slider-row">
              <span className="mono" style={{ fontSize: 11, color: 'var(--text-muted)' }}>
                {isEn ? 'Volume' : 'Lautstärke'}
              </span>
              <input
                type="range"
                className="px-range"
                min={0}
                max={100}
                value={Math.round(soundSettings.bgmVolume * 100)}
                disabled={!soundSettings.bgmEnabled}
                onChange={(e) => updateSound({ bgmVolume: Number(e.target.value) / 100 })}
              />
              <span className="mono" style={{ fontSize: 11, width: 34, textAlign: 'right' }}>
                {Math.round(soundSettings.bgmVolume * 100)}%
              </span>
            </div>

            <div
              className="stack-row"
              style={{ justifyContent: 'space-between', marginTop: 8, paddingTop: 10, borderTop: '1px solid var(--border)' }}
            >
              <div>
                <div className="px-section-title">
                  {isEn ? 'Sound Effects (SFX)' : 'Sound-Effekte (SFX)'}
                </div>
                <div style={{ fontSize: 11, color: 'var(--text-muted)' }}>
                  {isEn
                    ? 'In-key table flips, climbing streaks & subtle machine pings.'
                    : 'Harmonische Tisch-Sounds, steigende Streaks & dezente Automaten-Pings.'}
                </div>
              </div>
              <button
                type="button"
                className={`btn ${soundSettings.sfxEnabled ? 'btn-primary' : 'btn-secondary'}`}
                onClick={() => updateSound({ sfxEnabled: !soundSettings.sfxEnabled })}
              >
                {soundSettings.sfxEnabled ? t.on : t.off}
              </button>
            </div>
            <div className="px-slider-row">
              <span className="mono" style={{ fontSize: 11, color: 'var(--text-muted)' }}>
                {isEn ? 'Volume' : 'Lautstärke'}
              </span>
              <input
                type="range"
                className="px-range"
                min={0}
                max={100}
                value={Math.round(soundSettings.sfxVolume * 100)}
                disabled={!soundSettings.sfxEnabled}
                onChange={(e) => updateSound({ sfxVolume: Number(e.target.value) / 100 })}
              />
              <span className="mono" style={{ fontSize: 11, width: 34, textAlign: 'right' }}>
                {Math.round(soundSettings.sfxVolume * 100)}%
              </span>
            </div>
          </div>

          <div
            className="stack-row"
            style={{ justifyContent: 'space-between', borderTop: '2px solid var(--border)', paddingTop: 12 }}
          >
            <div>
              <div className="px-section-title">{t.reducedMotionTitle}</div>
              <div style={{ fontSize: 11, color: 'var(--text-muted)' }}>
                {isEn ? 'Disables pixel flip/roll animations.' : 'Deaktiviert Pixel-Animationen.'}
              </div>
            </div>
            <button
              type="button"
              className={`btn ${reducedMotion ? 'btn-primary' : 'btn-secondary'}`}
              onClick={() => setReducedMotion((v) => !v)}
            >
              {reducedMotion ? t.on : t.off}
            </button>
          </div>

          <div style={{ borderTop: '2px solid var(--border)', paddingTop: 12 }}>
            <div className="px-section-title" style={{ marginBottom: 6 }}>
              {isEn ? 'Savegame Export / Import' : 'Spielstand Export / Import'}
            </div>
            <textarea
              className="text-input"
              rows={3}
              placeholder={isEn ? 'Paste save code here...' : 'Save-Code hier einfügen...'}
              value={importText}
              onChange={(e) => setImportText(e.target.value)}
            />
            <div className="stack-row" style={{ marginTop: 8, justifyContent: 'space-between' }}>
              <div className="stack-row">
                <button type="button" className="btn btn-secondary" onClick={handleExportSave}>
                  {isEn ? 'Export' : 'Exportieren'}
                </button>
                <button
                  type="button"
                  className="btn btn-primary"
                  disabled={!importText.trim()}
                  onClick={handleImportSave}
                >
                  {isEn ? 'Import' : 'Importieren'}
                </button>
              </div>
              <button type="button" className="btn btn-secondary" onClick={handleHardReset}>
                {isEn ? 'Hard Reset' : 'Neustart (0)'}
              </button>
            </div>
          </div>
        </div>
      </Modal>

      {/* Pixel-Art Achievements Book Modal (105 Achievements) */}
      <Modal
        open={achievementsOpen}
        title={`${isEn ? "Omi's Achievements" : 'Omis Errungenschaften'} (${idleState.unlockedAchievements.length}/${ALL_IDLE_ACHIEVEMENTS.length})`}
        onClose={() => setAchievementsOpen(false)}
        closeLabel={t.close}
      >
        <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
          <div className="choice-grid" style={{ gap: 5 }}>
            <button
              type="button"
              className={`choice-btn ${achFilter === 'all' ? 'selected' : ''}`}
              style={{ minHeight: 30, padding: '4px 8px', fontSize: 10 }}
              onClick={() => setAchFilter('all')}
            >
              {isEn ? 'All' : 'Alle'}
            </button>
            {(Object.keys(IDLE_ACHIEVEMENT_CATEGORY_LABELS) as IdleAchievementCategory[]).map(
              (cat) => (
                <button
                  key={cat}
                  type="button"
                  className={`choice-btn ${achFilter === cat ? 'selected' : ''}`}
                  style={{ minHeight: 30, padding: '4px 8px', fontSize: 10 }}
                  onClick={() => setAchFilter(cat)}
                >
                  {isEn
                    ? IDLE_ACHIEVEMENT_CATEGORY_LABELS[cat].en
                    : IDLE_ACHIEVEMENT_CATEGORY_LABELS[cat].de}
                </button>
              ),
            )}
          </div>

          <div
            style={{
              maxHeight: 380,
              overflowY: 'auto',
              display: 'flex',
              flexDirection: 'column',
              gap: 6,
              paddingRight: 4,
            }}
          >
            {ALL_IDLE_ACHIEVEMENTS.filter(
              (a) => achFilter === 'all' || a.category === achFilter,
            ).map((ach) => {
              const done = idleState.unlockedAchievements.includes(ach.id)
              return (
                <div
                  key={ach.id}
                  className={`idle-upgrade-item ${done ? '' : 'idle-upgrade-locked'}`}
                  style={{
                    borderColor: done ? '#22c55e' : undefined,
                    background: done ? 'var(--mint-bg)' : undefined,
                  }}
                >
                  <PixelAchievementBadge
                    category={ach.category}
                    tier={ach.tier}
                    unlocked={done}
                    size={32}
                  />
                  <div className="idle-upgrade-info">
                    <div className="idle-upgrade-title">
                      <span>{isEn ? ach.titleEn : ach.titleDe}</span>
                      <span className="idle-lvl-badge">T{ach.tier}</span>
                    </div>
                    <p className="idle-upgrade-desc">{isEn ? ach.descEn : ach.descDe}</p>
                  </div>
                </div>
              )
            })}
          </div>
        </div>
      </Modal>

      {/* Mechanic Unlock Info Modal */}
      <Modal
        open={Boolean(activeMechanicPopupId && MECHANIC_POPUPS[activeMechanicPopupId])}
        title={
          activeMechanicPopupId && MECHANIC_POPUPS[activeMechanicPopupId]
            ? isEn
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
              {isEn
                ? MECHANIC_POPUPS[activeMechanicPopupId].badgeEn
                : MECHANIC_POPUPS[activeMechanicPopupId].badgeDe}
            </span>
            <p style={{ margin: 0, lineHeight: 1.5, color: 'var(--text)' }}>
              {isEn
                ? MECHANIC_POPUPS[activeMechanicPopupId].bodyEn
                : MECHANIC_POPUPS[activeMechanicPopupId].bodyDe}
            </p>
            <div className="idle-inspector" style={{ minHeight: 'auto' }}>
              <div className="idle-inspector-body" style={{ color: 'var(--text)' }}>
                {isEn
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
                {isEn ? 'Let’s go!' : 'Los geht’s!'}
              </button>
            </div>
          </div>
        )}
      </Modal>
    </div>
  )
}

export default App
