import { useState } from 'react'
import {
  ASCENT_CHALLENGES,
  COMPANIONS,
  getActiveSynergies,
  type AscentPerkId,
  type ChallengeId,
  type CompanionId,
} from '../game/companions'
import {
  CARD_SUITS,
  evaluateCardDraw,
  evaluateCoinSequence,
  evaluateDiceRoll,
  formatCompact,
  formatOdds,
  formatPercent,
  getCardPredictionProbability,
} from '../game/engine'
import type { Lang } from '../game/i18n'
import { ALL_IDLE_ACHIEVEMENTS } from '../game/idleAchievements'
import {
  BUCKET_LIST_ITEMS,
  getCurrentEra,
  getDiceMaxSidesForIdle,
  getExpectedTotalSps,
  getKarmaMultiplier,
  getMaxCompanionSlots,
  getMultiplierBreakdown,
  getOddsAuraMultiplier,
  getTowerStats,
  TOWER_DEFS,
  type BotStrategy,
  type IdleEra,
  type IdleState,
  type IdleUpgradeId,
  type TowerId,
} from '../game/idleEngine'
import type {
  CardColor,
  CardSuit,
  CharmId,
  CoinSide,
  DiceSides,
  GameId,
  RunStep,
} from '../game/types'
import { GameActionButton } from './GameActionButton'
import { IdlePanel, type IdlePanelTab } from './IdlePanel'
import {
  PixelCardSprite,
  PixelCoinSprite,
  PixelCompanionSprite,
  PixelDiceSprite,
  PixelIcon,
  PixelOmiPortrait,
  PixelTowerSprite,
} from './PixelArt'
import { ProbabilityBar } from './ProbabilityBar'

interface IdleCockpitProps {
  state: IdleState
  equippedCharm: CharmId
  unlockedCharms: CharmId[]
  lang: Lang
  reducedMotion: boolean
  quickRestartLabel: string
  onManualPlay: (res: {
    game: GameId
    predictionLabel: string
    outcomeLabel: string
    stepProbability: number
    hit: boolean
  }) => void
  onManualRestart: () => void
  onBuyUpgrade: (id: IdleUpgradeId, amount?: 1 | 5 | 'max') => void
  onBuyShelfUpgrade: (shelfId: string) => void
  onToggleBot: (tower: TowerId) => void
  onSetBotStrategy: (tower: TowerId, strategy: BotStrategy) => void
  onSelectCharm: (charm: CharmId) => void
  onToggleCompanion: (id: CompanionId) => void
  onBuyAscentPerk: (id: AscentPerkId) => void
  onPrestige: () => void
  onStartChallenge: (id: ChallengeId) => void
  onAbandonChallenge: () => void
  onSettleTaxCrisis: () => void
  onSettlePaparazziCrisis: () => void
  onOpenAchievements: () => void
  onOpenHelp: () => void
}

const ERA_META: Record<IdleEra, { de: string; en: string }> = {
  kitchen: {
    de: 'Ära 1 · Küchentisch',
    en: 'Era 1 · Kitchen Table',
  },
  velvet: {
    de: 'Ära 2 · Samt-Salon',
    en: 'Era 2 · Velvet Salon',
  },
  gold: {
    de: 'Ära 3 · Gold-Tresor',
    en: 'Era 3 · Gold Vault',
  },
  cosmic: {
    de: 'Ära 4 · Kosmos-Labor',
    en: 'Era 4 · Cosmic Lab',
  },
}

export function IdleCockpit({
  state,
  equippedCharm,
  unlockedCharms,
  lang,
  reducedMotion,
  quickRestartLabel,
  onManualPlay,
  onManualRestart,
  onBuyUpgrade,
  onBuyShelfUpgrade,
  onToggleBot,
  onSetBotStrategy,
  onSelectCharm,
  onToggleCompanion,
  onBuyAscentPerk,
  onPrestige,
  onStartChallenge,
  onAbandonChallenge,
  onSettleTaxCrisis,
  onSettlePaparazziCrisis,
  onOpenAchievements,
  onOpenHelp,
}: IdleCockpitProps) {
  const isEn = lang === 'en'
  const era = getCurrentEra(state)
  const eraMeta = ERA_META[era]

  const [activeTable, setActiveTable] = useState<GameId>('coin')
  const [manualHistory, setManualHistory] = useState<RunStep[]>([])
  const [animating, setAnimating] = useState(false)

  // Coin table state
  const [coinSides, setCoinSides] = useState<CoinSide[]>(['Kopf'])
  const [coinCount, setCoinCount] = useState<1 | 2 | 3>(1)
  const [lastCoinFace, setLastCoinFace] = useState<CoinSide | null>(null)

  // Dice table state
  const [diceSides, setDiceSides] = useState<DiceSides>(6)
  const [diceSelected, setDiceSelected] = useState<number[]>([6])
  const [lastDiceFace, setLastDiceFace] = useState<number | null>(null)

  // Card table state
  const [cardMode, setCardMode] = useState<'color' | 'suit'>('color')
  const [cardColors, setCardColors] = useState<CardColor[]>(['Rot'])
  const [cardSuits, setCardSuits] = useState<CardSuit[]>(['Herz'])
  const [lastCardVisual, setLastCardVisual] = useState<{ label: string; isRed: boolean }>({
    label: 'A♥',
    isRed: true,
  })

  const [hoveredCompSlot, setHoveredCompSlot] = useState<number | null>(null)
  const [panelTab, setPanelTab] = useState<IdlePanelTab>('shop')
  const [showMultBreakdown, setShowMultBreakdown] = useState(false)
  const [showFullBucket, setShowFullBucket] = useState(false)

  const diceUnlocked = state.upgrades.unlockDice > 0
  const cardUnlocked = state.upgrades.unlockCard > 0
  const effectiveTable: GameId =
    activeTable === 'card' && !cardUnlocked
      ? diceUnlocked
        ? 'dice'
        : 'coin'
      : activeTable === 'dice' && !diceUnlocked
        ? 'coin'
        : activeTable

  const triggerAnim = () => {
    if (reducedMotion) return
    setAnimating(true)
    window.setTimeout(() => setAnimating(false), 260)
  }

  const handlePlayCoin = () => {
    if (state.manual.runEnded || coinSides.length === 0) return
    triggerAnim()
    const seq = Array.from({ length: state.upgrades.unlockMultiFlip > 0 ? coinCount : 1 }, () => coinSides)
    const res = evaluateCoinSequence(seq)
    setLastCoinFace(res.outcomes[res.outcomes.length - 1] ?? 'Kopf')
    const step: RunStep = {
      id: `${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      game: 'coin',
      predictionLabel: res.predictionLabel,
      outcomeLabel: res.outcomeLabel,
      stepProbability: res.probability,
      cumulativeProbability: res.hit ? state.manual.probability * res.probability : state.manual.probability,
      hit: res.hit,
    }
    setManualHistory((prev) => (res.hit ? [...prev.slice(-23), step] : [step]))
    onManualPlay({
      game: 'coin',
      predictionLabel: res.predictionLabel,
      outcomeLabel: res.outcomeLabel,
      stepProbability: res.probability,
      hit: res.hit,
    })
  }

  const handlePlayDice = () => {
    if (state.manual.runEnded || diceSelected.length === 0) return
    triggerAnim()
    const res = evaluateDiceRoll(diceSides, diceSelected)
    setLastDiceFace(res.outcome)
    const step: RunStep = {
      id: `${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      game: 'dice',
      predictionLabel: res.predictionLabel,
      outcomeLabel: res.outcomeLabel,
      stepProbability: res.probability,
      cumulativeProbability: res.hit ? state.manual.probability * res.probability : state.manual.probability,
      hit: res.hit,
    }
    setManualHistory((prev) => (res.hit ? [...prev.slice(-23), step] : [step]))
    onManualPlay({
      game: 'dice',
      predictionLabel: res.predictionLabel,
      outcomeLabel: res.outcomeLabel,
      stepProbability: res.probability,
      hit: res.hit,
    })
  }

  const handlePlayCard = () => {
    if (state.manual.runEnded) return
    const pred = {
      type: cardMode,
      colors: cardColors,
      categories: [],
      suits: cardSuits,
      ranks: [],
    }
    if (getCardPredictionProbability(pred) <= 0) return
    triggerAnim()
    const res = evaluateCardDraw(pred)
    const suitGlyph =
      res.card.suit === 'Herz'
        ? '♥'
        : res.card.suit === 'Karo'
          ? '♦'
          : res.card.suit === 'Pik'
            ? '♠'
            : '♣'
    const shortRank =
      res.card.rank === 'Ass'
        ? 'A'
        : res.card.rank === 'König'
          ? 'K'
          : res.card.rank === 'Dame'
            ? 'D'
            : res.card.rank === 'Bube'
              ? 'B'
              : res.card.rank
    setLastCardVisual({
      label: `${shortRank}${suitGlyph}`,
      isRed: res.card.color === 'Rot',
    })
    const step: RunStep = {
      id: `${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      game: 'card',
      predictionLabel: res.predictionLabel,
      outcomeLabel: res.outcomeLabel,
      stepProbability: res.probability,
      cumulativeProbability: res.hit ? state.manual.probability * res.probability : state.manual.probability,
      hit: res.hit,
    }
    setManualHistory((prev) => (res.hit ? [...prev.slice(-23), step] : [step]))
    onManualPlay({
      game: 'card',
      predictionLabel: res.predictionLabel,
      outcomeLabel: res.outcomeLabel,
      stepProbability: res.probability,
      hit: res.hit,
    })
  }

  const handleManualRestartClick = () => {
    setManualHistory([])
    onManualRestart()
  }

  const multiFlipUnlocked = state.upgrades.unlockMultiFlip > 0
  const effectiveCoinCount: 1 | 2 | 3 = multiFlipUnlocked ? coinCount : 1
  const coinPreviewProb = Math.pow(coinSides.length / 2, effectiveCoinCount)
  const dicePreviewProb = diceSelected.length / diceSides
  const cardPreviewProb = getCardPredictionProbability({
    type: cardMode,
    colors: cardColors,
    categories: [],
    suits: cardSuits,
    ranks: [],
  })

  // Story & Bucket List calculations
  const latestCheckedBucket = [...BUCKET_LIST_ITEMS]
    .reverse()
    .find((b) => state.checkedBucketIds.includes(b.id))
  const nextBucket = BUCKET_LIST_ITEMS.find((b) => !state.checkedBucketIds.includes(b.id))
  const nextBucketPct = nextBucket
    ? Math.min(100, Math.round((state.totalShardsThisPrestige / nextBucket.costShards) * 100))
    : 100

  const unlockedMachines = TOWER_DEFS.filter((t) => state.upgrades[t.upgradeId] > 0).map((t) => ({
    id: t.id,
    title: isEn ? t.nameEn : t.nameDe,
    level: state.upgrades[t.upgradeId],
    stats: getTowerStats(state, t.id, equippedCharm),
  }))

  const expectedTotalSps = getExpectedTotalSps(state, equippedCharm)
  const multBreakdown = getMultiplierBreakdown(state, equippedCharm)
  const oddsAuraMult = getOddsAuraMultiplier(state)
  const activeChallengeDef = state.activeChallengeId
    ? ASCENT_CHALLENGES.find((c) => c.id === state.activeChallengeId) ?? null
    : null
  const activeChallengePct = activeChallengeDef
    ? Math.min(100, Math.round((state.totalShardsThisPrestige / activeChallengeDef.goalShards) * 100))
    : 0

  const availableDiceSizes = getDiceMaxSidesForIdle(state)
  const calc = state.manual.lastCalc
  const maxCompSlots = getMaxCompanionSlots(state)
  const activeSynergies = getActiveSynergies(state.equippedCompanions)

  // Show at most 1 priority crisis banner at a time to avoid visual overload
  const activeCrisis: 'tax' | 'paparazzi' | 'heat' | null =
    state.taxCrisis.active && !state.taxCrisis.defeated
      ? 'tax'
      : state.paparazziCrisis.active && !state.paparazziCrisis.defeated
        ? 'paparazzi'
        : state.equippedCompanions.includes('schnurri') || state.heat > 0 || state.auditPenaltyLeft > 0
          ? 'heat'
          : null

  return (
    <div className="wato-cockpit" data-idle-era={era}>
      {/* LEFT COLUMN: Omi Erna Story, Bucket List & Pixel-Art Trophy Shelf */}
      <section className="cockpit-col cockpit-story-col" aria-label="Omi Erna & Ruhmregal">
        <div className="px-card omi-header-card">
          <div className="omi-portrait-frame">
            <PixelOmiPortrait era={era} size={64} />
          </div>
          <div style={{ minWidth: 0, flex: 1 }}>
            <div className="px-era-pill">{isEn ? eraMeta.en : eraMeta.de}</div>
            <h2 className="omi-name">Omi Erna</h2>
            <p className="omi-quote">
              {latestCheckedBucket
                ? isEn
                  ? latestCheckedBucket.quoteEn
                  : latestCheckedBucket.quoteDe
                : isEn
                  ? '"Statistics are just an excuse—let’s flip!"'
                  : '„Statistik ist nur eine Ausrede – wirf die Münze!“'}
            </p>
          </div>
        </div>

        {/* Primary Economy & Multiplier Breakdown Card */}
        <div className="px-card px-econ-card">
          <div className="stack-row" style={{ justifyContent: 'space-between', alignItems: 'baseline' }}>
            <span className="px-section-title">Odds-Shards</span>
            <span className="mono px-econ-sps">
              Ø +{formatCompact(expectedTotalSps > 0 ? expectedTotalSps : state.shardsPerSecond, lang)}/s
            </span>
          </div>
          <div className="px-econ-big mono">{formatCompact(state.shards, lang)}</div>
          <button
            type="button"
            className={`px-mult-toggle ${showMultBreakdown ? 'open' : ''}`}
            onClick={() => setShowMultBreakdown((v) => !v)}
          >
            <span>
              {isEn ? 'Total Multiplier' : 'Gesamt-Bonus'}:{' '}
              <strong className="mono">
                ×{multBreakdown.total.toFixed(2).replace('.', isEn ? '.' : ',')}
              </strong>
            </span>
            <span className="mono" style={{ fontSize: 10, opacity: 0.78 }}>
              {showMultBreakdown ? '▲' : '▼'} {isEn ? 'Details' : 'Details'}
            </span>
          </button>

          {showMultBreakdown && (
            <div className="px-mult-breakdown">
              {multBreakdown.items.map((item) => (
                <div
                  key={item.id}
                  className={`px-mult-row ${item.isPenalty ? 'penalty' : ''}`}
                >
                  <span>{isEn ? item.labelEn : item.labelDe}</span>
                  <span className="mono">
                    ×{item.value.toFixed(2).replace('.', isEn ? '.' : ',')}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Focused Next Goal (Bucket List) */}
        <div className={`px-card bucket-card ${showFullBucket ? 'expanded' : 'compact'}`}>
          <div className="stack-row" style={{ justifyContent: 'space-between', marginBottom: 8 }}>
            <span className="px-section-title">
              {isEn ? 'Next Goal' : 'Nächstes Ziel'}
            </span>
            <button
              type="button"
              className="px-mini-link mono"
              onClick={() => setShowFullBucket((v) => !v)}
            >
              {state.checkedBucketIds.length}/{BUCKET_LIST_ITEMS.length}{' '}
              {showFullBucket ? '▲' : '▼'}
            </button>
          </div>

          {nextBucket ? (
            <div className="bucket-next-box" style={{ marginBottom: showFullBucket ? 8 : 0 }}>
              <div className="stack-row" style={{ justifyContent: 'space-between', fontSize: 12 }}>
                <strong>{isEn ? nextBucket.titleEn : nextBucket.titleDe}</strong>
                <span className="mono">{nextBucketPct}%</span>
              </div>
              <div className="idle-progress-track" style={{ marginTop: 6 }}>
                <div className="idle-progress-fill" style={{ width: `${nextBucketPct}%` }} />
              </div>
              <div className="mono" style={{ fontSize: 11, color: 'var(--text-muted)', marginTop: 4 }}>
                {formatCompact(state.totalShardsThisPrestige, lang)} /{' '}
                {formatCompact(nextBucket.costShards, lang)} Shards
              </div>
            </div>
          ) : (
            <div className="bucket-next-box" style={{ marginBottom: showFullBucket ? 8 : 0 }}>
              <strong style={{ color: 'var(--mint)', fontSize: 12 }}>
                {isEn ? 'All Bucket List Goals Complete!' : 'Alle Bucket-List-Ziele erreicht!'}
              </strong>
            </div>
          )}

          {showFullBucket && (
            <div className="bucket-list-scroll">
              {BUCKET_LIST_ITEMS.map((item) => {
                const done = state.checkedBucketIds.includes(item.id)
                return (
                  <div key={item.id} className={`bucket-row ${done ? 'done' : ''}`}>
                    <PixelIcon name={done ? 'check' : 'box'} size={12} />
                    <span style={{ flex: 1 }}>{isEn ? item.titleEn : item.titleDe}</span>
                    <span className="mono" style={{ fontSize: 11, opacity: 0.75 }}>
                      {formatCompact(item.costShards, lang)}
                    </span>
                  </div>
                )
              })}
            </div>
          )}
        </div>

        {/* Omi's Companion Team Slots (Replaces Trophy Shelf in Left Column!) */}
        <div className="px-card companion-deck">
          <div className="stack-row" style={{ justifyContent: 'space-between', marginBottom: 8 }}>
            <span className="px-section-title">
              {isEn ? "Omi's Companions" : 'Omis Begleiter'}
            </span>
            <span className="mono" style={{ fontSize: 11, color: 'var(--text-muted)' }}>
              {state.equippedCompanions.length}/{maxCompSlots}
            </span>
          </div>

          <div className="companion-slot-grid">
            {[0, 1, 2].map((slotIdx) => {
              const unlocked = slotIdx < maxCompSlots
              const compId = state.equippedCompanions[slotIdx]
              const compDef = compId ? COMPANIONS.find((c) => c.id === compId) : null
              return (
                <button
                  key={slotIdx}
                  type="button"
                  className={`companion-slot-btn ${compDef ? 'filled' : unlocked ? 'open' : 'locked'}`}
                  onClick={() => setPanelTab('team')}
                  onMouseEnter={() => setHoveredCompSlot(slotIdx)}
                  onMouseLeave={() => setHoveredCompSlot(null)}
                >
                  {compDef ? (
                    <>
                      <PixelCompanionSprite id={compDef.id} size={42} />
                      <span className="companion-slot-name">
                        {isEn
                          ? compDef.nameEn.split(' ').slice(-1)[0]
                          : compDef.nameDe.split(' ').slice(-1)[0]}
                      </span>
                    </>
                  ) : unlocked ? (
                    <>
                      <span className="mono" style={{ fontSize: 18, color: 'var(--accent-hover)' }}>
                        +
                      </span>
                      <span className="companion-slot-name">
                        {isEn ? 'Equip' : 'Wählen'}
                      </span>
                    </>
                  ) : (
                    <>
                      <PixelIcon name="lock" size={18} color="var(--text-dim)" />
                      <span className="companion-slot-name">
                        {slotIdx === 0 ? 'Ascent 1' : slotIdx === 1 ? 'Ascent-Tree' : 'Endgame'}
                      </span>
                    </>
                  )}
                </button>
              )
            })}
          </div>

          <div className="trophy-caption">
            {hoveredCompSlot !== null ? (
              (() => {
                const cId = state.equippedCompanions[hoveredCompSlot]
                const def = cId ? COMPANIONS.find((c) => c.id === cId) : null
                if (def) {
                  return (
                    <>
                      <strong>{isEn ? def.nameEn : def.nameDe}</strong>
                      <span>{isEn ? def.effectEn : def.effectDe}</span>
                    </>
                  )
                }
                return hoveredCompSlot < maxCompSlots ? (
                  <>
                    <strong>{isEn ? 'Open Slot' : 'Freier Begleiter-Slot'}</strong>
                    <span>
                      {isEn
                        ? 'Click to open the Team tab and equip a Companion.'
                        : 'Klicken, um im Tab „Team“ einen Begleiter auszurüsten.'}
                    </span>
                  </>
                ) : (
                  <>
                    <strong>{isEn ? 'Locked Slot' : 'Gesperrter Slot'}</strong>
                    <span>
                      {hoveredCompSlot === 0
                        ? isEn
                          ? 'Unlocks after your 1st Ascent.'
                          : 'Wird ab dem 1. Ascent freigeschaltet.'
                        : isEn
                          ? 'Unlock in the Ascension Skill Tree.'
                          : 'Im Ascension-Skill-Tree (Tab „Ascent“) freischaltbar.'}
                    </span>
                  </>
                )
              })()
            ) : activeSynergies.length > 0 ? (
              <>
                <strong style={{ color: 'var(--mint)' }}>
                  {isEn ? 'Synergy Active:' : 'Synergie aktiv:'}{' '}
                  {isEn ? activeSynergies[0].nameEn : activeSynergies[0].nameDe}
                </strong>
                <span>{isEn ? activeSynergies[0].descEn : activeSynergies[0].descDe}</span>
              </>
            ) : (
              <span>
                {state.ascentsCount < 1
                  ? isEn
                    ? 'Unlock Companions at Ascent 1 to build synergies.'
                    : 'Schalte Begleiter ab Ascent 1 frei für starke Synergien.'
                  : isEn
                    ? 'Click a slot to manage Omi’s Companions.'
                    : 'Klicke auf einen Slot, um Omis Begleiter zu verwalten.'}
              </span>
            )}
          </div>
        </div>

        {/* Karma & Idle Achievements Bar (opens 105-Achievement Book) */}
        <button
          type="button"
          className="px-card"
          style={{
            padding: '12px 14px',
            width: '100%',
            cursor: 'pointer',
            textAlign: 'left',
            color: 'var(--text)',
          }}
          onClick={onOpenAchievements}
        >
          <div className="stack-row" style={{ justifyContent: 'space-between', fontSize: 12 }}>
            <span className="px-section-title stack-row" style={{ gap: 6 }}>
              <PixelIcon name="star" size={13} color="var(--accent-hover)" />
              <span>{isEn ? "Omi's Karma" : 'Omis Karma'}</span>
            </span>
            <span className="mono">
              {state.unlockedAchievements.length}/{ALL_IDLE_ACHIEVEMENTS.length} ·{' '}
              {getKarmaMultiplier(state).toFixed(2)}×
            </span>
          </div>
        </button>
      </section>

      {/* CENTER COLUMN: Manual Pixel-Art Stage + Independent Machine Rack */}
      <section className="cockpit-col cockpit-stage-col" aria-label={isEn ? 'Play Table' : 'Spieltisch'}>
        {activeChallengeDef && (
          <div className="px-card px-challenge-banner" role="status">
            <div className="stack-row" style={{ justifyContent: 'space-between', marginBottom: 4 }}>
              <span className="px-section-title stack-row" style={{ color: 'var(--accent-hover)', gap: 6 }}>
                <PixelIcon name="star" size={12} color="var(--accent-hover)" />
                <span>
                  {isEn ? 'CHALLENGE' : 'CHALLENGE'}:{' '}
                  {isEn ? activeChallengeDef.nameEn : activeChallengeDef.nameDe} ({activeChallengePct}%)
                </span>
              </span>
              <button
                type="button"
                className="btn btn-secondary"
                style={{ padding: '3px 8px', fontSize: 10 }}
                onClick={onAbandonChallenge}
              >
                {isEn ? 'Abandon' : 'Abbrechen'}
              </button>
            </div>
            <div style={{ fontSize: 11, color: 'var(--text-muted)', marginBottom: 5 }}>
              {isEn ? activeChallengeDef.ruleEn : activeChallengeDef.ruleDe} ·{' '}
              <span className="mono" style={{ color: 'var(--text)' }}>
                {formatCompact(state.totalShardsThisPrestige, lang)} /{' '}
                {formatCompact(activeChallengeDef.goalShards, lang)}
              </span>
            </div>
            <div className="idle-progress-track" style={{ height: 7 }}>
              <div className="idle-progress-fill" style={{ width: `${activeChallengePct}%` }} />
            </div>
          </div>
        )}

        {activeCrisis === 'tax' && (
          <div className="px-card px-crisis-banner" role="alert">
            <div className="stack-row" style={{ justifyContent: 'space-between', marginBottom: 6 }}>
              <span className="px-section-title stack-row" style={{ color: '#fda4af', gap: 6 }}>
                <PixelIcon name="alert" size={13} color="#fda4af" />
                <span>
                  {isEn ? 'TAX AUDIT ACTIVE' : 'FINANZAMT-PRÜFUNG AKTIV'} (
                  -{state.taxCrisis.proofs.filter((p) => !p).length * 10} % Shards)
                </span>
              </span>
              <button
                type="button"
                className="btn btn-secondary"
                style={{ padding: '4px 9px', fontSize: 10 }}
                disabled={state.shards < 900}
                onClick={onSettleTaxCrisis}
              >
                Offshore (900)
              </button>
            </div>
            <div className="px-crisis-proofs">
              <span className={`history-chip stack-row ${state.taxCrisis.proofs[0] ? 'hit' : 'miss'}`}>
                <PixelIcon name={state.taxCrisis.proofs[0] ? 'check' : 'box'} size={11} />
                <span>{isEn ? 'Hit ≤25% bet' : 'Treffer ≤25 %'}</span>
              </span>
              <span className={`history-chip stack-row ${state.taxCrisis.proofs[1] ? 'hit' : 'miss'}`}>
                <PixelIcon name={state.taxCrisis.proofs[1] ? 'check' : 'box'} size={11} />
                <span>{isEn ? 'Risk ≥2.0 (2+ hits)' : 'Risiko ≥2,0 (2+ Hits)'}</span>
              </span>
              <span className={`history-chip stack-row ${state.taxCrisis.proofs[2] ? 'hit' : 'miss'}`}>
                <PixelIcon name={state.taxCrisis.proofs[2] ? 'check' : 'box'} size={11} />
                <span>{isEn ? 'Hit ≤17% bet' : 'Treffer ≤17 %'}</span>
              </span>
            </div>
          </div>
        )}

        {activeCrisis === 'paparazzi' && (
          <div className="px-card px-crisis-banner" role="alert">
            <div className="stack-row" style={{ justifyContent: 'space-between', marginBottom: 6 }}>
              <span className="px-section-title stack-row" style={{ color: '#fda4af', gap: 6 }}>
                <PixelIcon name="camera" size={13} color="#fda4af" />
                <span>
                  {isEn ? 'PAPARAZZI SIEGE ACTIVE' : 'PAPARAZZI-BELAGERUNG AKTIV'} (
                  -{Math.round(state.paparazziCrisis.proofs.filter((p) => !p).length * 11.6)} % Bonus)
                </span>
              </span>
              <button
                type="button"
                className="btn btn-secondary"
                style={{ padding: '4px 9px', fontSize: 10 }}
                disabled={state.shards < 15000}
                onClick={onSettlePaparazziCrisis}
              >
                Bodyguards (15K)
              </button>
            </div>
            <div className="px-crisis-proofs">
              <span className={`history-chip stack-row ${state.paparazziCrisis.proofs[0] ? 'hit' : 'miss'}`}>
                <PixelIcon name={state.paparazziCrisis.proofs[0] ? 'check' : 'box'} size={11} />
                <span>{isEn ? '3+ Hit Streak' : '3er-Serie'}</span>
              </span>
              <span className={`history-chip stack-row ${state.paparazziCrisis.proofs[1] ? 'hit' : 'miss'}`}>
                <PixelIcon name={state.paparazziCrisis.proofs[1] ? 'check' : 'box'} size={11} />
                <span>{isEn ? 'Run ≤ 1% (1:100)' : 'Run ≤ 1 % (1:100)'}</span>
              </span>
              <span className={`history-chip stack-row ${state.paparazziCrisis.proofs[2] ? 'hit' : 'miss'}`}>
                <PixelIcon name={state.paparazziCrisis.proofs[2] ? 'check' : 'box'} size={11} />
                <span>{isEn ? 'Trigger Rate Surge' : 'Rate-Surge zünden'}</span>
              </span>
            </div>
          </div>
        )}

        {activeCrisis === 'heat' && (
          <div className="px-card px-crisis-banner" style={{ padding: '8px 12px' }}>
            <div className="stack-row" style={{ justifyContent: 'space-between', marginBottom: 4 }}>
              <span className="px-section-title stack-row" style={{ color: '#fde047', gap: 6 }}>
                <PixelIcon name="alert" size={13} color="#fde047" />
                <span>
                  {state.auditPenaltyLeft > 0
                    ? `${isEn ? 'AUDIT PENALTY (-50% Shards)' : 'BETRIEBSPRÜFUNG (-50 % Shards)'} · ${state.auditPenaltyLeft.toFixed(1)}s`
                    : `${isEn ? 'Smuggle Heat (Schnurri)' : 'Verdachts-Pegel (Schnurri)'}`}
                </span>
              </span>
              <span className="mono" style={{ fontSize: 11 }}>
                {Math.round(state.heat)}%
              </span>
            </div>
            <div className="idle-progress-track">
              <div
                className="idle-progress-fill"
                style={{
                  width: `${Math.min(100, Math.round(state.heat))}%`,
                }}
              />
            </div>
          </div>
        )}

        <div className="px-card cockpit-manual-card">
          {/* Stable Header — never shifts! */}
          <div className="stack-row" style={{ justifyContent: 'space-between', marginBottom: 14 }}>
            <div className="segmented" role="tablist" aria-label={isEn ? 'Table' : 'Spieltisch'}>
              <button
                type="button"
                role="tab"
                aria-selected={effectiveTable === 'coin'}
                className={`segmented-btn ${effectiveTable === 'coin' ? 'active' : ''}`}
                onClick={() => setActiveTable('coin')}
              >
                {isEn ? 'Coin' : 'Münze'}
              </button>
              {diceUnlocked && (
                <button
                  type="button"
                  role="tab"
                  aria-selected={effectiveTable === 'dice'}
                  className={`segmented-btn ${effectiveTable === 'dice' ? 'active' : ''}`}
                  onClick={() => setActiveTable('dice')}
                >
                  {isEn ? 'Dice' : 'Würfel'}
                </button>
              )}
              {cardUnlocked && (
                <button
                  type="button"
                  role="tab"
                  aria-selected={effectiveTable === 'card'}
                  className={`segmented-btn ${effectiveTable === 'card' ? 'active' : ''}`}
                  onClick={() => setActiveTable('card')}
                >
                  {isEn ? 'Cards' : 'Karten'}
                </button>
              )}
            </div>

            <div className="mono stack-row" style={{ fontSize: 12, color: 'var(--text-muted)', gap: 5 }}>
              {state.upgrades.autoRestart > 0 ? (
                <>
                  <PixelIcon name="bolt" size={12} color="var(--accent-hover)" />
                  <span>
                    {isEn ? 'Instant Flow' : 'Sofort-Flow'} · {isEn ? 'Streak' : 'Serie'}:{' '}
                    {state.manual.hits}
                  </span>
                </>
              ) : (
                <span>
                  {isEn ? 'Manual Streak' : 'Tisch-Serie'}: {state.manual.hits}
                </span>
              )}
            </div>
          </div>

          {/* Pixel-Art Stage Box + Math-as-Spectacle Breakdown */}
          <div className={`px-stage-arena px-stage-${era}`}>
            <div className="px-stage-visual">
              {effectiveTable === 'coin' && (
                <PixelCoinSprite side={lastCoinFace} flipping={animating} size={96} era={era} />
              )}
              {effectiveTable === 'dice' && (
                <PixelDiceSprite
                  value={lastDiceFace}
                  sides={diceSides}
                  rolling={animating}
                  size={96}
                  era={era}
                />
              )}
              {effectiveTable === 'card' && (
                <PixelCardSprite
                  label={lastCardVisual.label}
                  isRed={lastCardVisual.isRed}
                  flipping={animating}
                  size={96}
                />
              )}
            </div>

            <div className="px-calc-readout" aria-live="polite">
              {calc ? (
                calc.shielded ? (
                  <div className="px-calc-pill hit">
                    <span className="stack-row" style={{ gap: 5 }}>
                      <PixelIcon name="shield" size={13} color="var(--mint)" />
                      <span>
                        {isEn ? 'Shield absorbed miss!' : 'Schild hat Miss abgefangen!'} ({calc.label})
                      </span>
                    </span>
                  </div>
                ) : calc.hit ? (
                  <div className="px-calc-pill hit">
                    <span className="stack-row" style={{ gap: 5 }}>
                      {calc.crit && <PixelIcon name="bolt" size={13} color="var(--accent-hover)" />}
                      <strong>
                        {calc.crit ? 'CRIT! ' : ''}+{formatCompact(calc.totalShards, lang)} Shards
                      </strong>
                    </span>
                    <span className="mono" style={{ fontSize: 11, opacity: 0.85 }}>
                      {calc.baseBits === 0
                        ? isEn
                          ? '100% Bet = 0 Shards!'
                          : '100 %-Wette = 0 Shards!'
                        : `×${calc.rateMult.toFixed(2)} ${isEn ? 'Risk' : 'Risiko'} · ×${calc.streakMult.toFixed(2)} ${isEn ? 'Streak' : 'Serie'}`}
                    </span>
                  </div>
                ) : (
                  <div className="px-calc-pill miss">
                    <span>
                      {isEn ? 'Miss' : 'Daneben'} ({calc.label})
                    </span>
                    {calc.totalShards > 0 && (
                      <span className="mono" style={{ fontSize: 11 }}>
                        +{formatCompact(calc.totalShards, lang)} {isEn ? 'Consolation' : 'Trost'}
                      </span>
                    )}
                  </div>
                )
              ) : (
                <div className="px-calc-pill">
                  <span>
                    {isEn
                      ? 'Pick your odds and play — bots never interrupt this table.'
                      : 'Wähle dein Risiko und spiele — Automaten stören diesen Tisch nie.'}
                  </span>
                </div>
              )}
            </div>
          </div>

          {/* Controls per Table */}
          {effectiveTable === 'coin' && (
            <div className="cockpit-controls">
              <div className="stack-row" style={{ justifyContent: 'space-between' }}>
                <div className="choice-grid">
                  {([1, 2, 3] as const).map((n) => {
                    const locked = n > 1 && !multiFlipUnlocked
                    return (
                      <button
                        key={n}
                        type="button"
                        className={`choice-btn ${effectiveCoinCount === n ? 'selected' : ''}`}
                        disabled={state.manual.runEnded || locked}
                        title={
                          locked
                            ? isEn
                              ? 'Unlock "2× & 3× Coin Combo" in Shop'
                              : '„2× & 3× Münz-Kombo“ im Shop freischalten'
                            : undefined
                        }
                        onClick={() => setCoinCount(n)}
                      >
                        {locked ? (
                          <span className="stack-row" style={{ gap: 4 }}>
                            <PixelIcon name="lock" size={11} />
                            <span>{n}×</span>
                          </span>
                        ) : (
                          `${n}× ${isEn ? 'Flip' : 'Wurf'}`
                        )}
                      </button>
                    )
                  })}
                </div>
                <div className="choice-grid">
                  {(['Kopf', 'Zahl'] as CoinSide[]).map((side) => {
                    const selected = coinSides.includes(side)
                    return (
                      <button
                        key={side}
                        type="button"
                        className={`choice-btn ${selected ? 'selected' : ''}`}
                        disabled={state.manual.runEnded}
                        onClick={() =>
                          setCoinSides((prev) =>
                            prev.includes(side)
                              ? prev.filter((s) => s !== side)
                              : [...prev, side],
                          )
                        }
                      >
                        {isEn ? (side === 'Kopf' ? 'Heads' : 'Tails') : side}
                      </button>
                    )
                  })}
                </div>
              </div>

              <div className="stack-row" style={{ justifyContent: 'space-between', marginTop: 14 }}>
                <span className="mono" style={{ fontSize: 13, color: 'var(--text-muted)' }}>
                  {coinSides.length === 0
                    ? isEn
                      ? 'Pick at least 1 side'
                      : 'Mindestens 1 Seite wählen'
                    : `${formatPercent(coinPreviewProb)} (${formatOdds(coinPreviewProb)})`}
                </span>
                <GameActionButton
                  playLabel={isEn ? 'Flip Coin' : 'Münze werfen'}
                  restartLabel={quickRestartLabel}
                  isRestart={state.manual.runEnded}
                  disabled={state.manual.runEnded || coinSides.length === 0}
                  onPlay={handlePlayCoin}
                  onRestart={handleManualRestartClick}
                />
              </div>
            </div>
          )}

          {effectiveTable === 'dice' && (
            <div className="cockpit-controls">
              <div className="choice-grid" style={{ marginBottom: 10 }}>
                {availableDiceSizes.map((s) => (
                  <button
                    key={s}
                    type="button"
                    className={`choice-btn ${diceSides === s ? 'selected' : ''}`}
                    disabled={state.manual.runEnded}
                    onClick={() => {
                      setDiceSides(s)
                      setDiceSelected([s])
                    }}
                  >
                    {isEn ? `d${s}` : `W${s}`}
                  </button>
                ))}
              </div>
              <div className="choice-grid">
                {Array.from({ length: diceSides }, (_, i) => i + 1).map((v) => {
                  const selected = diceSelected.includes(v)
                  return (
                    <button
                      key={v}
                      type="button"
                      className={`choice-btn mono ${selected ? 'selected' : ''}`}
                      style={{ minWidth: 40, padding: '6px 8px' }}
                      disabled={state.manual.runEnded}
                      onClick={() =>
                        setDiceSelected((prev) =>
                          prev.includes(v) ? prev.filter((x) => x !== v) : [...prev, v],
                        )
                      }
                    >
                      {v}
                    </button>
                  )
                })}
              </div>
              <div className="stack-row" style={{ justifyContent: 'space-between', marginTop: 14 }}>
                <span className="mono" style={{ fontSize: 13, color: 'var(--text-muted)' }}>
                  {diceSelected.length === 0
                    ? isEn
                      ? 'Pick at least 1 number'
                      : 'Mindestens 1 Zahl wählen'
                    : `${formatPercent(dicePreviewProb)} (${formatOdds(dicePreviewProb)})`}
                </span>
                <GameActionButton
                  playLabel={isEn ? 'Roll Dice' : 'Würfeln'}
                  restartLabel={quickRestartLabel}
                  isRestart={state.manual.runEnded}
                  disabled={state.manual.runEnded || diceSelected.length === 0}
                  onPlay={handlePlayDice}
                  onRestart={handleManualRestartClick}
                />
              </div>
            </div>
          )}

          {effectiveTable === 'card' && (
            <div className="cockpit-controls">
              <div className="choice-grid" style={{ marginBottom: 10 }}>
                <button
                  type="button"
                  className={`choice-btn ${cardMode === 'color' ? 'selected' : ''}`}
                  disabled={state.manual.runEnded}
                  onClick={() => setCardMode('color')}
                >
                  {isEn ? 'Color (50%)' : 'Farbe (50 %)'}
                </button>
                <button
                  type="button"
                  className={`choice-btn ${cardMode === 'suit' ? 'selected' : ''}`}
                  disabled={state.manual.runEnded}
                  onClick={() => setCardMode('suit')}
                >
                  {isEn ? 'Suit (25%)' : 'Symbol (25 %)'}
                </button>
              </div>
              {cardMode === 'color' ? (
                <div className="choice-grid">
                  {(['Rot', 'Schwarz'] as CardColor[]).map((c) => {
                    const selected = cardColors.includes(c)
                    return (
                      <button
                        key={c}
                        type="button"
                        className={`choice-btn ${selected ? 'selected' : ''}`}
                        disabled={state.manual.runEnded}
                        onClick={() =>
                          setCardColors((prev) =>
                            prev.includes(c) ? prev.filter((x) => x !== c) : [...prev, c],
                          )
                        }
                      >
                        {isEn ? (c === 'Rot' ? 'Red' : 'Black') : c}
                      </button>
                    )
                  })}
                </div>
              ) : (
                <div className="choice-grid">
                  {CARD_SUITS.map((s) => {
                    const selected = cardSuits.includes(s)
                    return (
                      <button
                        key={s}
                        type="button"
                        className={`choice-btn ${selected ? 'selected' : ''}`}
                        disabled={state.manual.runEnded}
                        onClick={() =>
                          setCardSuits((prev) =>
                            prev.includes(s) ? prev.filter((x) => x !== s) : [...prev, s],
                          )
                        }
                      >
                        {s}
                      </button>
                    )
                  })}
                </div>
              )}
              <div className="stack-row" style={{ justifyContent: 'space-between', marginTop: 14 }}>
                <span className="mono" style={{ fontSize: 13, color: 'var(--text-muted)' }}>
                  {cardPreviewProb <= 0
                    ? isEn
                      ? 'Pick at least 1 option'
                      : 'Mindestens 1 Option wählen'
                    : `${formatPercent(cardPreviewProb)} (${formatOdds(cardPreviewProb)})`}
                </span>
                <GameActionButton
                  playLabel={isEn ? 'Draw Card' : 'Karte ziehen'}
                  restartLabel={quickRestartLabel}
                  isRestart={state.manual.runEnded}
                  disabled={state.manual.runEnded || cardPreviewProb <= 0}
                  onPlay={handlePlayCard}
                  onRestart={handleManualRestartClick}
                />
              </div>
            </div>
          )}
        </div>

        {/* Manual Table Probability, Risk Bonus & Global Odds-Aura Bar */}
        <ProbabilityBar
          probability={state.manual.probability}
          history={manualHistory}
          lang={lang}
          hitCountOverride={state.manual.hits}
          oddsAuraMult={oddsAuraMult}
          shieldReady={
            state.upgrades.missShield > 0 &&
            state.shieldReady &&
            state.activeChallengeId !== 'no_shield'
          }
        />

        {/* Visual Background Machine Rack (Clean CRT Display — Controls live in the Workshop Ladder!) */}
        {unlockedMachines.length > 0 && (
          <div className="px-card cockpit-rack">
            <div className="stack-row" style={{ justifyContent: 'space-between', marginBottom: 10 }}>
              <span className="px-section-title">
                {isEn ? 'Live Machine Floor' : 'Automaten-Halle (Live)'}
              </span>
              <span className="mono" style={{ fontSize: 11, color: 'var(--accent-hover)' }}>
                {unlockedMachines.filter((m) => state.bots[m.id]?.enabled).length}/{TOWER_DEFS.length}{' '}
                {isEn ? 'Online' : 'Aktiv'} · Ø +{formatCompact(expectedTotalSps, lang)}/s
              </span>
            </div>

            <div className="machine-rack-grid">
              {unlockedMachines.map(({ id, title, level, stats }) => {
                const bot = state.bots[id]
                const activePulse =
                  !reducedMotion && bot && bot.lastPulseAt > 0 && state.lastTickAt - bot.lastPulseAt < 240
                return (
                  <div
                    key={id}
                    className={`machine-unit ${bot?.enabled ? 'online' : 'paused'} ${
                      activePulse ? 'pulse' : ''
                    }`}
                  >
                    <div className="stack-row" style={{ justifyContent: 'space-between', gap: 4 }}>
                      <strong className="px-rack-title">{title}</strong>
                      <span className="mono" style={{ fontSize: 10, color: 'var(--accent-hover)' }}>
                        +{formatCompact(stats.expectedSps, lang)}/s
                      </span>
                    </div>

                    <div className="machine-screen">
                      <PixelTowerSprite
                        id={id}
                        era={era}
                        size={40}
                        animating={Boolean(activePulse && bot?.enabled)}
                        face={bot?.lastFace}
                      />
                      <div className="machine-screen-readout">
                        <div className="mono" style={{ fontSize: 12, fontWeight: 700 }}>
                          {bot?.lastFace || '—'}
                        </div>
                        <div
                          className={`history-chip ${
                            bot && bot.resetCooldownLeft > 0 ? 'miss' : bot?.lastHit ? 'hit' : 'miss'
                          }`}
                          style={{ padding: '1px 5px', fontSize: 10 }}
                        >
                          {!bot?.enabled
                            ? 'PAUSED'
                            : bot.resetCooldownLeft > 0
                              ? `Reset ${bot.resetCooldownLeft.toFixed(1)}s`
                              : bot.lastOutcome || (isEn ? 'Idle' : 'Bereit')}
                        </div>
                      </div>
                    </div>

                    <div className="stack-row" style={{ justifyContent: 'space-between', fontSize: 10 }}>
                      <span className="mono" style={{ color: 'var(--text-muted)' }}>
                        Lv.{level}
                      </span>
                      <span className="mono" style={{ color: 'var(--text-muted)' }}>
                        {isEn ? 'Streak' : 'Serie'}: {bot?.currentHits ?? 0}
                      </span>
                    </div>
                  </div>
                )
              })}
            </div>
          </div>
        )}
      </section>

      {/* RIGHT COLUMN: Workshop (Upgrade Shelf + Tower Ladder), Team & Ascent */}
      <div className="cockpit-col cockpit-shop-col">
        <IdlePanel
          state={state}
          equippedCharm={equippedCharm}
          unlockedCharms={unlockedCharms}
          lang={lang}
          activeTab={panelTab}
          onTabChange={setPanelTab}
          onBuyUpgrade={onBuyUpgrade}
          onBuyShelfUpgrade={onBuyShelfUpgrade}
          onToggleBot={onToggleBot}
          onSetBotStrategy={onSetBotStrategy}
          onSelectCharm={onSelectCharm}
          onToggleCompanion={onToggleCompanion}
          onBuyAscentPerk={onBuyAscentPerk}
          onPrestige={onPrestige}
          onStartChallenge={onStartChallenge}
          onAbandonChallenge={onAbandonChallenge}
          onOpenHelp={onOpenHelp}
        />
      </div>
    </div>
  )
}
