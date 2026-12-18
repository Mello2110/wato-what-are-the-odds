import { useState } from 'react'
import {
  ASCENT_CHALLENGES,
  ASCENT_PERKS,
  COMPANION_SYNERGIES,
  COMPANIONS,
  getActiveSynergies,
  type AscentPerkId,
  type ChallengeId,
  type CompanionId,
} from '../game/companions'
import { formatCompact, formatPercent } from '../game/engine'
import type { Lang } from '../game/i18n'
import {
  getAutoRestartDelaySec,
  getBulkUpgradeCost,
  getCharmBonus,
  getCurrentEra,
  getExpectedTotalSps,
  getKarmaMultiplier,
  getMaxCompanionSlots,
  getNextCoreLifetimeShards,
  getPrestigeCoresAvailable,
  getPrestigeMultiplier,
  getTowerStats,
  IDLE_UPGRADES,
  isCompanionUnlocked,
  isUpgradeUnlocked,
  SHELF_UPGRADES,
  TOWER_DEFS,
  TOWER_UPGRADE_IDS,
  type BotStrategy,
  type IdleState,
  type IdleUpgradeDef,
  type IdleUpgradeId,
  type ShelfUpgradeDef,
  type TowerId,
} from '../game/idleEngine'
import type { CharmId } from '../game/types'
import {
  PixelCompanionSprite,
  PixelIcon,
  PixelTowerSprite,
} from './PixelArt'

export type IdlePanelTab = 'shop' | 'team' | 'prestige'

interface IdlePanelProps {
  state: IdleState
  equippedCharm: CharmId
  unlockedCharms: CharmId[]
  lang: Lang
  activeTab: IdlePanelTab
  onTabChange: (tab: IdlePanelTab) => void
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
  onOpenHelp?: () => void
}

interface InspectorInfo {
  category: string
  title: string
  body: string
  meta?: string
}

const CHARM_NAMES: Record<CharmId, { de: string; en: string; bonusDe: string; bonusEn: string }> = {
  none: {
    de: 'Kein Charm',
    en: 'No Charm',
    bonusDe: 'Kein aktiver Bonus. Schalte Charms über Erfolge frei.',
    bonusEn: 'No active bonus. Unlock charms via Achievements.',
  },
  'lucky-cat': {
    de: 'Glückskatze',
    en: 'Lucky Cat',
    bonusDe: '+25 % Automaten-Tempo, +15 % Odds-Shards',
    bonusEn: '+25% Machine speed, +15% Odds Shards',
  },
  horseshoe: {
    de: 'Hufeisen',
    en: 'Horseshoe',
    bonusDe: '+25 % Risiko-Bonus-Multiplikator',
    bonusEn: '+25% Risk Bonus multiplier',
  },
  clover: {
    de: 'Vierblatt-Klee',
    en: 'Four-Leaf Clover',
    bonusDe: '-25 % Schild-Cooldown, +10 % Odds-Shards',
    bonusEn: '-25% Shield cooldown, +10% Odds Shards',
  },
  'fortune-coin': {
    de: 'Glücksmünze',
    en: 'Fortune Coin',
    bonusDe: '+30 % Odds-Shards auf alle Züge',
    bonusEn: '+30% Odds Shards on all moves',
  },
  'rabbit-foot': {
    de: 'Hasenpfote',
    en: 'Rabbit Foot',
    bonusDe: '+25 % Ascent-Kerne, +10 % Tempo & Risiko-Bonus',
    bonusEn: '+25% Ascent cores, +10% Speed & Risk Bonus',
  },
}

const STRATEGY_SHORT: Record<
  BotStrategy,
  { shortDe: string; shortEn: string; fullDe: string; fullEn: string; descDe: string; descEn: string }
> = {
  safe: {
    shortDe: 'Sicher',
    shortEn: 'Safe',
    fullDe: 'Taktik: Sicher',
    fullEn: 'Tactic: Safe',
    descDe: 'Hohe Trefferchance, stabiler Shard-Fluss, geringe Pause.',
    descEn: 'High hit chance, steady Shard flow, minimal downtime.',
  },
  balanced: {
    shortDe: 'Mix',
    shortEn: 'Mix',
    fullDe: 'Taktik: Balance',
    fullEn: 'Tactic: Balanced',
    descDe: 'Ausgewogenes Risiko für guten Mix aus Tempo & Multiplikator.',
    descEn: 'Balanced risk for a strong mix of pace & multiplier.',
  },
  greedy: {
    shortDe: 'Risiko',
    shortEn: 'Risk',
    fullDe: 'Taktik: Risiko',
    fullEn: 'Tactic: High Risk',
    descDe: 'Seltene Treffer mit maximalem Risiko-Multiplikator & Jackpots.',
    descEn: 'Rare hits with maximum Risk Multiplier & huge jackpots.',
  },
  'rate-tuner': {
    shortDe: 'Tuner',
    shortEn: 'Tuner',
    fullDe: 'Taktik: Rate-Tuner',
    fullEn: 'Tactic: Rate Tuner',
    descDe: 'Wechselt automatisch auf Risiko, sobald Rate-Surge aktiv ist.',
    descEn: 'Automatically switches to High Risk while Rate Surge is active.',
  },
}

const ONE_TIME_UNLOCK_IDS: IdleUpgradeId[] = [
  'unlockMultiFlip',
  'autoRestart',
  'unlockDice',
  'unlockCard',
]

export function IdlePanel({
  state,
  equippedCharm,
  unlockedCharms,
  lang,
  activeTab: tab,
  onTabChange: setTab,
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
  onOpenHelp,
}: IdlePanelProps) {
  const isEn = lang === 'en'
  const era = getCurrentEra(state)
  const [hoveredInfo, setHoveredInfo] = useState<InspectorInfo | null>(null)
  const [justBoughtId, setJustBoughtId] = useState<string | null>(null)
  const [buyAmount, setBuyAmount] = useState<1 | 5 | 'max'>(1)

  const hasTeamTab =
    state.upgrades.coinBot > 0 ||
    unlockedCharms.length > 1 ||
    state.ascentsCount >= 1
  const prestigeAvailable = getPrestigeCoresAvailable(state, equippedCharm)
  const nextCoreTarget = getNextCoreLifetimeShards(state, equippedCharm)
  const nextCorePct = Math.min(100, Math.round((state.lifetimeShards / Math.max(1, nextCoreTarget)) * 100))
  const hasPrestigeTab =
    state.ascentsCount > 0 ||
    state.paradoxCores > 0 ||
    state.upgrades.cardBot > 0 ||
    state.lifetimeShards >= 40_000

  const maxCompanionSlots = getMaxCompanionSlots(state)
  const activeSynergies = getActiveSynergies(state.equippedCompanions)
  const karmaMult = getKarmaMultiplier(state)
  const prestigeMult = getPrestigeMultiplier(state.paradoxCores)
  const expectedTotalSps = getExpectedTotalSps(state, equippedCharm)
  const hasAnyTowerOwned = TOWER_DEFS.some((t) => state.upgrades[t.upgradeId] > 0)

  // 1. One-time Upgrade Shelf items (unpurchased 1-level unlocks + unpurchased milestone/synergy shelf upgrades)
  const oneTimeUnlocks = IDLE_UPGRADES.filter(
    (u) =>
      ONE_TIME_UNLOCK_IDS.includes(u.id) &&
      state.upgrades[u.id] === 0 &&
      isUpgradeUnlocked(state, u),
  )
  const ownedShelf = state.purchasedShelfUpgrades ?? []
  const availableShelf: ShelfUpgradeDef[] = SHELF_UPGRADES.filter(
    (s) => !ownedShelf.includes(s.id) && s.isUnlocked(state),
  )
  const totalShelfCount = oneTimeUnlocks.length + availableShelf.length

  // 2. Tower Ladder (unlocked towers + next locked tower silhouette)
  const unlockedTowers = TOWER_DEFS.filter((t) => {
    const def = IDLE_UPGRADES.find((u) => u.id === t.upgradeId)!
    return isUpgradeUnlocked(state, def)
  })
  const nextLockedTower = TOWER_DEFS.find((t) => {
    const def = IDLE_UPGRADES.find((u) => u.id === t.upgradeId)!
    return !isUpgradeUnlocked(state, def)
  })

  // 3. Core stackable research upgrades (excluding towers & 1-time unlocks)
  const coreUpgrades = IDLE_UPGRADES.filter(
    (u) =>
      !TOWER_UPGRADE_IDS.includes(u.id) &&
      !ONE_TIME_UNLOCK_IDS.includes(u.id) &&
      isUpgradeUnlocked(state, u),
  )

  const triggerBuyFlash = (id: string) => {
    setJustBoughtId(id)
    window.setTimeout(() => {
      setJustBoughtId((curr) => (curr === id ? null : curr))
    }, 400)
  }

  const formatReqLabel = (def: IdleUpgradeDef) => {
    return def.requires
      .map((req) => {
        const target = IDLE_UPGRADES.find((u) => u.id === req.id)
        const name = target ? (isEn ? target.nameEn : target.nameDe) : req.id
        return `${name} Lv.${req.minLevel}`
      })
      .join(' + ')
  }

  const defaultInspector: InspectorInfo = {
    category: isEn ? 'Inspector' : 'Erklärung',
    title: isEn ? 'Hover any tile or machine' : 'Über Kachel oder Automat fahren',
    body: isEn
      ? 'Buy one-time upgrades in the top shelf, then level up your Machine Ladder and tune each machine’s risk tactic.'
      : 'Kaufe einmalige Verbesserungen im Regal oben, level deine Automaten-Leiter hoch und stelle direkt die Risiko-Taktik ein.',
  }

  const activeInspector = hoveredInfo ?? defaultInspector

  const renderShelfTileIcon = (icon: ShelfUpgradeDef['icon']) => {
    if (
      icon === 'coin' ||
      icon === 'dice' ||
      icon === 'card' ||
      icon === 'roulette' ||
      icon === 'lotto' ||
      icon === 'oracle'
    ) {
      return <PixelTowerSprite id={icon} era={era} size={26} />
    }
    if (icon === 'synergy') {
      return <PixelIcon name="synergy" size={22} color="var(--mint)" />
    }
    return <PixelIcon name="bolt" size={22} color="var(--accent-hover)" />
  }

  const renderUnlockTileIcon = (id: IdleUpgradeId) => {
    if (id === 'unlockMultiFlip') return <PixelTowerSprite id="coin" era={era} size={26} />
    if (id === 'unlockDice') return <PixelTowerSprite id="dice" era={era} size={26} />
    if (id === 'unlockCard') return <PixelTowerSprite id="card" era={era} size={26} />
    return <PixelIcon name="bolt" size={22} color="var(--accent-hover)" />
  }

  const renderCoreResearchSection = () => {
    if (coreUpgrades.length === 0) return null
    return (
      <div className="px-shop-section">
        <div className="px-shop-section-head">
          <span className="px-section-title">
            {isEn ? 'Core Research' : 'Kern-Forschung'}
          </span>
          <span className="mono" style={{ fontSize: 10, color: 'var(--text-dim)' }}>
            {coreUpgrades.filter((u) => state.upgrades[u.id] >= u.maxLevel).length}/{coreUpgrades.length} MAX
          </span>
        </div>
        <div className="idle-upgrade-list">
          {coreUpgrades.map((def) => {
            const level = state.upgrades[def.id]
            const maxed = level >= def.maxLevel
            const { count, totalCost } = getBulkUpgradeCost(def, level, buyAmount, state.shards)
            const canAfford = !maxed && state.shards >= totalCost
            const extraMeta =
              def.id === 'restartSpeed'
                ? ` · ${isEn ? 'Reset' : 'Pause'}: ${getAutoRestartDelaySec(level).toFixed(2)}s`
                : ''
            return (
              <div
                key={def.id}
                className={`idle-upgrade-item compact ${maxed ? 'is-maxed' : ''} ${justBoughtId === def.id ? 'idle-unlock-pop' : ''}`}
                onMouseEnter={() =>
                  setHoveredInfo({
                    category: isEn ? 'Core Research' : 'Kern-Forschung',
                    title: isEn ? def.nameEn : def.nameDe,
                    body: isEn ? def.detailEn : def.detailDe,
                    meta: maxed
                      ? `MAX${extraMeta}`
                      : `Lv.${level}/${def.maxLevel} · +${count} = ${formatCompact(totalCost, lang)} Shards${extraMeta}`,
                  })
                }
                onMouseLeave={() => setHoveredInfo(null)}
              >
                <div className="idle-upgrade-info">
                  <div className="idle-upgrade-title">
                    <span>{isEn ? def.nameEn : def.nameDe}</span>
                    <span className="mono idle-lvl-badge">
                      {level}/{def.maxLevel}
                    </span>
                  </div>
                  <p className="idle-upgrade-desc">{isEn ? def.descEn : def.descDe}</p>
                </div>
                <button
                  type="button"
                  className={`btn ${canAfford ? 'btn-primary' : 'btn-secondary'} idle-buy-btn`}
                  disabled={!canAfford}
                  onClick={() => {
                    onBuyUpgrade(def.id, buyAmount)
                    triggerBuyFlash(def.id)
                  }}
                >
                  {maxed ? 'MAX' : formatCompact(totalCost, lang)}
                </button>
              </div>
            )
          })}
        </div>
      </div>
    )
  }

  return (
    <aside className="px-card idle-panel" aria-label={isEn ? 'Workshop' : 'Werkstatt'}>
      {/* Slim Workshop Header with Budget & Help */}
      <div className="stack-row" style={{ justifyContent: 'space-between' }}>
        <div className="stack-row" style={{ gap: 8 }}>
          <span className="px-section-title">{isEn ? 'Workshop' : 'Werkstatt'}</span>
          <span className="px-budget-pill mono">
            {formatCompact(state.shards, lang)}
            <span style={{ opacity: 0.72, marginLeft: 4 }}>
              (+{formatCompact(expectedTotalSps > 0 ? expectedTotalSps : state.shardsPerSecond, lang)}/s)
            </span>
          </span>
        </div>
        {onOpenHelp && (
          <button
            type="button"
            className="btn btn-ghost"
            style={{ padding: '3px 8px', fontSize: 11 }}
            onClick={onOpenHelp}
          >
            ?
          </button>
        )}
      </div>

      {/* Active Defense & Surge Strip (only when unlocked) */}
      {(state.upgrades.rateTuner > 0 || state.upgrades.missShield > 0) && (
        <div className="px-status-strip">
          {state.upgrades.missShield > 0 && (
            <div
              className={`px-mini-badge ${state.shieldReady ? 'ready' : ''}`}
              onMouseEnter={() =>
                setHoveredInfo({
                  category: isEn ? 'Table Defense' : 'Tisch-Schutz',
                  title: isEn ? 'Miss Shield' : 'Fehltritt-Schild',
                  body: isEn
                    ? 'Absorbs 1 miss on your manual table, then recharges.'
                    : 'Fängt 1 Miss am Haupttisch ab und lädt danach neu.',
                })
              }
              onMouseLeave={() => setHoveredInfo(null)}
            >
              <PixelIcon name="shield" size={11} color={state.shieldReady ? 'var(--mint)' : 'var(--text-muted)'} />
              <span className="mono">
                {state.shieldReady
                  ? isEn
                    ? 'SHIELD OK'
                    : 'SCHILD OK'
                  : `${Math.ceil(state.shieldCooldownLeft)}s`}
              </span>
            </div>
          )}

          {state.upgrades.rateTuner > 0 && (
            <div
              className="px-surge-inline"
              onMouseEnter={() =>
                setHoveredInfo({
                  category: 'Rate-Surge',
                  title: state.rateSurgeActiveLeft > 0 ? 'SURGE AKTIV!' : 'Rate-Surge',
                  body: isEn
                    ? 'Charges on risky hits. At 100%, boosts ALL machines and your table!'
                    : 'Lädt sich durch mutige Treffer auf. Bei 100 % erhalten ALLE Automaten & Tisch einen fetten Boost!',
                })
              }
              onMouseLeave={() => setHoveredInfo(null)}
            >
              <div className="stack-row" style={{ justifyContent: 'space-between', fontSize: 10 }}>
                <span className="mono" style={{ color: state.rateSurgeActiveLeft > 0 ? 'var(--accent-hover)' : 'var(--text-muted)' }}>
                  {state.rateSurgeActiveLeft > 0 ? 'SURGE!' : 'Rate-Surge'}
                </span>
                <span className="mono">
                  {state.rateSurgeActiveLeft > 0
                    ? `${state.rateSurgeActiveLeft.toFixed(1)}s`
                    : `${Math.round(state.rateSurgeCharge * 100)}%`}
                </span>
              </div>
              <div className="idle-progress-track" style={{ height: 7 }}>
                <div
                  className="idle-progress-fill"
                  style={{
                    width: `${
                      state.rateSurgeActiveLeft > 0 ? 100 : Math.round(state.rateSurgeCharge * 100)
                    }%`,
                  }}
                />
              </div>
            </div>
          )}
        </div>
      )}

      {/* Clean 3-Tab Navigation */}
      {(hasTeamTab || hasPrestigeTab) && (
        <div className="segmented idle-tabs" role="tablist">
          <button
            type="button"
            role="tab"
            aria-selected={tab === 'shop'}
            className={`segmented-btn ${tab === 'shop' ? 'active' : ''}`}
            onClick={() => setTab('shop')}
          >
            {isEn ? 'Workshop' : 'Werkstatt'}
            {totalShelfCount > 0 && <span className="px-tab-dot">{totalShelfCount}</span>}
          </button>
          {hasTeamTab && (
            <button
              type="button"
              role="tab"
              aria-selected={tab === 'team'}
              className={`segmented-btn ${tab === 'team' ? 'active' : ''}`}
              onClick={() => setTab('team')}
            >
              Team
            </button>
          )}
          {hasPrestigeTab && (
            <button
              type="button"
              role="tab"
              aria-selected={tab === 'prestige'}
              className={`segmented-btn ${tab === 'prestige' ? 'active' : ''}`}
              onClick={() => setTab('prestige')}
            >
              Ascent
              {prestigeAvailable > 0 && <span className="px-tab-dot">+{prestigeAvailable}</span>}
            </button>
          )}
        </div>
      )}

      {/* Tab Body */}
      <div className="idle-tab-body">
        {tab === 'shop' && (
          <div className="px-shop-stack">
            {/* 1. UPGRADE SHELF (One-time Unlocks, Tower Milestones & Synergies — vanish when bought!) */}
            {totalShelfCount > 0 && (
              <div className="px-shop-section">
                <div className="px-shop-section-head">
                  <span className="px-section-title">
                    {isEn ? 'Upgrades & Synergies' : 'Upgrades & Synergien'}
                  </span>
                  <span className="mono" style={{ fontSize: 10, color: 'var(--accent-hover)' }}>
                    {totalShelfCount} {isEn ? 'new' : 'offen'}
                  </span>
                </div>
                <div className="px-upgrade-shelf">
                  {oneTimeUnlocks.map((def) => {
                    const canAfford = state.shards >= def.baseCost
                    return (
                      <button
                        key={def.id}
                        type="button"
                        className={`px-shelf-tile ${canAfford ? 'affordable' : ''} ${justBoughtId === def.id ? 'idle-unlock-pop' : ''}`}
                        disabled={!canAfford}
                        onClick={() => {
                          onBuyUpgrade(def.id, 1)
                          triggerBuyFlash(def.id)
                        }}
                        onMouseEnter={() =>
                          setHoveredInfo({
                            category: isEn ? 'Unlock (One-Time)' : 'Freischaltung (Einmalig)',
                            title: isEn ? def.nameEn : def.nameDe,
                            body: isEn ? def.detailEn : def.detailDe,
                            meta: `${formatCompact(def.baseCost, lang)} Shards`,
                          })
                        }
                        onMouseLeave={() => setHoveredInfo(null)}
                      >
                        {renderUnlockTileIcon(def.id)}
                        <span className="px-shelf-price mono">{formatCompact(def.baseCost, lang)}</span>
                      </button>
                    )
                  })}
                  {availableShelf.map((s) => {
                    const canAfford = state.shards >= s.cost
                    return (
                      <button
                        key={s.id}
                        type="button"
                        className={`px-shelf-tile ${s.kind === 'synergy' ? 'synergy' : ''} ${canAfford ? 'affordable' : ''} ${justBoughtId === s.id ? 'idle-unlock-pop' : ''}`}
                        disabled={!canAfford}
                        onClick={() => {
                          onBuyShelfUpgrade(s.id)
                          triggerBuyFlash(s.id)
                        }}
                        onMouseEnter={() =>
                          setHoveredInfo({
                            category:
                              s.kind === 'synergy'
                                ? isEn
                                  ? 'Tower Synergy'
                                  : 'Automaten-Synergie'
                                : isEn
                                  ? 'Tower Milestone (×2)'
                                  : 'Automaten-Meilenstein (×2)',
                            title: isEn ? s.nameEn : s.nameDe,
                            body: isEn ? s.descEn : s.descDe,
                            meta: `${formatCompact(s.cost, lang)} Shards`,
                          })
                        }
                        onMouseLeave={() => setHoveredInfo(null)}
                      >
                        {renderShelfTileIcon(s.icon)}
                        <span className="px-shelf-price mono">{formatCompact(s.cost, lang)}</span>
                      </button>
                    )
                  })}
                </div>
              </div>
            )}

            {/* In early Stage 0/1 (before any machine is owned), show Core Research first */}
            {!hasAnyTowerOwned && renderCoreResearchSection()}

            {/* 2. TOWER LADDER (The Cookie-Clicker Hero List!) */}
            <div className="px-shop-section">
              <div className="px-shop-section-head">
                <span className="px-section-title">
                  {isEn ? 'Machine Ladder' : 'Automaten-Leiter'}
                </span>
                <div className="px-buy-mult-group" role="group" aria-label={isEn ? 'Buy amount' : 'Kaufmenge'}>
                  {([1, 5, 'max'] as const).map((amt) => (
                    <button
                      key={amt}
                      type="button"
                      className={`px-buy-mult-btn ${buyAmount === amt ? 'active' : ''}`}
                      onClick={() => setBuyAmount(amt)}
                    >
                      {amt === 'max' ? 'MAX' : `×${amt}`}
                    </button>
                  ))}
                </div>
              </div>

              <div className="px-tower-ladder">
                {unlockedTowers.map((tower) => {
                  const def = IDLE_UPGRADES.find((u) => u.id === tower.upgradeId)!
                  const stats = getTowerStats(state, tower.id, equippedCharm)
                  const bot = state.bots[tower.id]
                  const maxed = stats.level >= def.maxLevel
                  const { count, totalCost } = getBulkUpgradeCost(def, stats.level, buyAmount, state.shards)
                  const canAfford = !maxed && state.shards >= totalCost
                  const sharePct =
                    expectedTotalSps > 0 && stats.expectedSps > 0
                      ? Math.round((stats.expectedSps / expectedTotalSps) * 100)
                      : 0
                  const strategies: BotStrategy[] = [
                    'safe',
                    'balanced',
                    'greedy',
                    ...(state.upgrades.rateTuner > 0 ? (['rate-tuner'] as const) : []),
                  ]

                  return (
                    <div
                      key={tower.id}
                      className={`px-tower-card ${stats.level > 0 ? 'owned' : ''} ${
                        stats.level > 0 && !stats.enabled ? 'paused' : ''
                      } ${justBoughtId === def.id ? 'idle-unlock-pop' : ''}`}
                      onMouseEnter={() =>
                        setHoveredInfo({
                          category: `${isEn ? 'Machine' : 'Automat'} · ${isEn ? tower.roleEn : tower.roleDe}`,
                          title: `${isEn ? tower.nameEn : tower.nameDe} (Lv.${stats.level}/${def.maxLevel})`,
                          body: isEn ? def.detailEn : def.detailDe,
                          meta: maxed
                            ? `MAX · Ø +${formatCompact(stats.expectedSps, lang)}/s · ${stats.synergyMult.toFixed(2)}× Bonus`
                            : `+1 Lv ≈ +${formatCompact(stats.nextLevelDeltaSps, lang)}/s · ${stats.intervalSec.toFixed(2)}s/${isEn ? 'roll' : 'Wurf'}${
                                stats.synergyMult > 1 ? ` · ×${stats.synergyMult.toFixed(2)} Bonus` : ''
                              }`,
                        })
                      }
                      onMouseLeave={() => setHoveredInfo(null)}
                    >
                      <div className="px-tower-top">
                        <div className="px-tower-icon-box">
                          <PixelTowerSprite
                            id={tower.id}
                            era={era}
                            size={32}
                            face={bot?.lastFace}
                          />
                        </div>

                        <div className="px-tower-meta">
                          <div className="px-tower-title-row">
                            <span className="px-tower-name">
                              {isEn ? tower.nameEn : tower.nameDe}
                            </span>
                            <span className="mono idle-lvl-badge">Lv.{stats.level}</span>
                            {stats.level > 0 && (
                              <button
                                type="button"
                                className={`px-power-led ${stats.enabled ? 'on' : 'off'}`}
                                title={stats.enabled ? (isEn ? 'Pause machine' : 'Automat pausieren') : (isEn ? 'Start machine' : 'Automat starten')}
                                onClick={() => onToggleBot(tower.id)}
                              >
                                {stats.enabled ? 'ON' : 'OFF'}
                              </button>
                            )}
                          </div>

                          {stats.level > 0 ? (
                            <div className="px-tower-yield-row mono">
                              <span className="px-tower-sps">
                                Ø +{formatCompact(stats.expectedSps, lang)}/s
                              </span>
                              <span className="px-tower-share">{sharePct}%</span>
                            </div>
                          ) : (
                            <div className="px-tower-yield-row mono" style={{ opacity: 0.78 }}>
                              <span>
                                +{formatCompact(stats.nextLevelDeltaSps, lang)}/s {isEn ? 'at Lv.1' : 'ab Lv.1'}
                              </span>
                            </div>
                          )}

                          {stats.level > 0 && (
                            <div className="px-share-track">
                              <div className="px-share-fill" style={{ width: `${sharePct}%` }} />
                            </div>
                          )}
                        </div>

                        <button
                          type="button"
                          className={`btn ${canAfford ? 'btn-primary' : 'btn-secondary'} px-tower-buy-btn`}
                          disabled={!canAfford}
                          onClick={() => {
                            onBuyUpgrade(def.id, buyAmount)
                            triggerBuyFlash(def.id)
                          }}
                        >
                          {maxed ? (
                            'MAX'
                          ) : (
                            <>
                              <span>{formatCompact(totalCost, lang)}</span>
                              {count > 1 && <span className="px-buy-count">+{count}</span>}
                            </>
                          )}
                        </button>
                      </div>

                      {/* Inline Risk Tactic Bar (replaces the old Bots tab!) */}
                      {stats.level > 0 && bot && (
                        <div className="px-tower-strat-row">
                          {strategies.map((strat) => {
                            const sInfo = STRATEGY_SHORT[strat]
                            const active = bot.strategy === strat
                            return (
                              <button
                                key={strat}
                                type="button"
                                className={`px-strat-pill ${active ? 'active' : ''}`}
                                onClick={() => onSetBotStrategy(tower.id, strat)}
                                onMouseEnter={() =>
                                  setHoveredInfo({
                                    category: isEn ? tower.nameEn : tower.nameDe,
                                    title: isEn ? sInfo.fullEn : sInfo.fullDe,
                                    body: isEn ? sInfo.descEn : sInfo.descDe,
                                    meta: `${isEn ? 'Hit chance' : 'Trefferchance'}: ${formatPercent(stats.stepProb)}`,
                                  })
                                }
                                onMouseLeave={() => setHoveredInfo(null)}
                              >
                                {isEn ? sInfo.shortEn : sInfo.shortDe}
                              </button>
                            )
                          })}
                        </div>
                      )}
                    </div>
                  )
                })}

                {/* Next Locked Tower Silhouette Preview */}
                {nextLockedTower && (() => {
                  const def = IDLE_UPGRADES.find((u) => u.id === nextLockedTower.upgradeId)!
                  return (
                    <div
                      className="px-tower-card locked"
                      onMouseEnter={() =>
                        setHoveredInfo({
                          category: isEn ? 'Next Machine' : 'Nächster Automat',
                          title: isEn ? nextLockedTower.nameEn : nextLockedTower.nameDe,
                          body: isEn ? def.detailEn : def.detailDe,
                          meta: `${isEn ? 'Requires' : 'Benötigt'}: ${formatReqLabel(def)} · ${formatCompact(def.baseCost, lang)} Shards`,
                        })
                      }
                      onMouseLeave={() => setHoveredInfo(null)}
                    >
                      <div className="px-tower-top">
                        <div className="px-tower-icon-box silhouette">
                          <PixelTowerSprite id={nextLockedTower.id} era={era} size={32} />
                        </div>
                        <div className="px-tower-meta">
                          <div className="px-tower-title-row">
                            <PixelIcon name="lock" size={11} color="var(--text-dim)" />
                            <span className="px-tower-name" style={{ color: 'var(--text-muted)' }}>
                              {isEn ? nextLockedTower.nameEn : nextLockedTower.nameDe}
                            </span>
                          </div>
                          <div className="mono" style={{ fontSize: 10, color: 'var(--text-dim)' }}>
                            {formatReqLabel(def)}
                          </div>
                        </div>
                        <span className="mono" style={{ fontSize: 11, color: 'var(--text-dim)' }}>
                          {formatCompact(def.baseCost, lang)}
                        </span>
                      </div>
                    </div>
                  )
                })()}
              </div>
            </div>

            {/* Once machines are running, Core Research sits neatly below the Tower Ladder */}
            {hasAnyTowerOwned && renderCoreResearchSection()}
          </div>
        )}

        {tab === 'team' && (
          <div className="idle-upgrade-list">
            {/* Companions Section */}
            <div className="stack-row" style={{ justifyContent: 'space-between' }}>
              <div className="field-label" style={{ marginBottom: 0 }}>
                {isEn ? 'Companions' : 'Begleiter'} ({state.equippedCompanions.length}/{maxCompanionSlots})
              </div>
              {state.auditPenaltyLeft > 0 && (
                <span className="history-chip miss stack-row" style={{ fontSize: 10, gap: 4 }}>
                  <PixelIcon name="lock" size={10} />
                  <span>{isEn ? 'Audit lock' : 'Prüf-Sperre'}</span>
                </span>
              )}
            </div>

            {state.ascentsCount < 1 ? (
              <div className="idle-upgrade-item idle-upgrade-locked">
                <div className="idle-upgrade-info">
                  <div className="idle-upgrade-title">
                    <PixelIcon name="lock" size={12} color="var(--text-dim)" />
                    <span>{isEn ? 'Companion Guild' : 'Begleiter-Gilde'}</span>
                  </div>
                  <p className="idle-upgrade-desc">
                    {isEn
                      ? 'Unlocks after your 1st Ascent ("Omi cannot do this alone again!").'
                      : 'Wird ab dem 1. Ascent freigeschaltet („Allein schafft Omi das nicht nochmal!“).'}
                  </p>
                </div>
              </div>
            ) : (
              <>
                <div className="companion-picker-grid">
                  {COMPANIONS.map((comp) => {
                    const unlocked = isCompanionUnlocked(state, comp.id)
                    const equipped = state.equippedCompanions.includes(comp.id)
                    return (
                      <button
                        key={comp.id}
                        type="button"
                        className={`choice-btn companion-pick-btn ${equipped ? 'selected' : ''}`}
                        style={{ opacity: unlocked ? 1 : 0.48 }}
                        disabled={!unlocked || state.auditPenaltyLeft > 0}
                        onClick={() => onToggleCompanion(comp.id)}
                        onMouseEnter={() =>
                          setHoveredInfo({
                            category: unlocked
                              ? isEn
                                ? comp.roleEn
                                : comp.roleDe
                              : isEn
                                ? 'Locked Companion'
                                : 'Gesperrter Begleiter',
                            title: isEn ? comp.nameEn : comp.nameDe,
                            body: isEn ? comp.effectEn : comp.effectDe,
                            meta: unlocked
                              ? equipped
                                ? isEn
                                  ? 'Equipped (click to unequip)'
                                  : 'Ausgerüstet (Klick zum Ablegen)'
                                : isEn
                                  ? 'Unlocked (click to equip)'
                                  : 'Freigeschaltet (Klick zum Ausrüsten)'
                              : `${isEn ? 'Unlock' : 'Freischaltung'}: ${isEn ? comp.unlockEn : comp.unlockDe}`,
                          })
                        }
                        onMouseLeave={() => setHoveredInfo(null)}
                      >
                        <PixelCompanionSprite id={comp.id} size={26} />
                        <span>
                          {isEn
                            ? comp.nameEn.split(' ').slice(-1)[0]
                            : comp.nameDe.split(' ').slice(-1)[0]}
                        </span>
                      </button>
                    )
                  })}
                </div>

                {/* Transparent Companion Synergies Overview */}
                <div className="field-label" style={{ marginTop: 6 }}>
                  {isEn ? 'Team Synergies' : 'Team-Synergien'} ({activeSynergies.length}/{COMPANION_SYNERGIES.length})
                </div>
                <div className="idle-upgrade-list" style={{ gap: 5 }}>
                  {COMPANION_SYNERGIES.map((syn) => {
                    const isActive = activeSynergies.some((a) => a.id === syn.id)
                    const c1 = COMPANIONS.find((c) => c.id === syn.pair[0])
                    const c2 = COMPANIONS.find((c) => c.id === syn.pair[1])
                    return (
                      <div
                        key={syn.id}
                        className={`px-syn-row ${isActive ? 'active' : ''}`}
                        onMouseEnter={() =>
                          setHoveredInfo({
                            category: isActive
                              ? isEn
                                ? 'Active Synergy'
                                : 'Aktive Synergie'
                              : isEn
                                ? 'Synergy Pair'
                                : 'Synergie-Paar',
                            title: isEn ? syn.nameEn : syn.nameDe,
                            body: isEn ? syn.descEn : syn.descDe,
                            meta: `${isEn ? c1?.nameEn : c1?.nameDe} + ${isEn ? c2?.nameEn : c2?.nameDe}`,
                          })
                        }
                        onMouseLeave={() => setHoveredInfo(null)}
                      >
                        <PixelIcon
                          name="synergy"
                          size={12}
                          color={isActive ? 'var(--mint)' : 'var(--text-dim)'}
                        />
                        <span style={{ flex: 1, fontWeight: isActive ? 700 : 400 }}>
                          {isEn ? syn.nameEn : syn.nameDe}
                        </span>
                        <span className="mono" style={{ fontSize: 10, opacity: 0.78 }}>
                          {(isEn ? c1?.nameEn : c1?.nameDe)?.split(' ').slice(-1)[0]} +{' '}
                          {(isEn ? c2?.nameEn : c2?.nameDe)?.split(' ').slice(-1)[0]}
                        </span>
                      </div>
                    )
                  })}
                </div>
              </>
            )}

            <div className="field-label" style={{ marginTop: 8 }}>
              {isEn ? 'Active Charm' : 'Aktiver Charm'}
            </div>
            {unlockedCharms.map((c) => {
              const info = CHARM_NAMES[c]
              const active = equippedCharm === c
              return (
                <button
                  key={c}
                  type="button"
                  className={`choice-btn ${active ? 'selected' : ''}`}
                  style={{ textAlign: 'left', width: '100%', padding: '7px 10px' }}
                  onClick={() => onSelectCharm(c)}
                  onMouseEnter={() =>
                    setHoveredInfo({
                      category: isEn ? 'Charm Build' : 'Charm-Build',
                      title: isEn ? info.en : info.de,
                      body: isEn ? info.bonusEn : info.bonusDe,
                    })
                  }
                  onMouseLeave={() => setHoveredInfo(null)}
                >
                  <div style={{ fontWeight: 600 }}>{isEn ? info.en : info.de}</div>
                  <div style={{ fontSize: 11, opacity: 0.8 }}>{isEn ? info.bonusEn : info.bonusDe}</div>
                </button>
              )
            })}

            <div className="idle-upgrade-item" style={{ marginTop: 4 }}>
              <div className="idle-upgrade-info">
                <div className="idle-upgrade-title">{isEn ? 'Records' : 'Rekorde'}</div>
                <p className="idle-upgrade-desc mono">
                  {isEn ? 'Best Odds' : 'Beste Chance'}:{' '}
                  {state.bestIdleProbability !== null
                    ? formatPercent(state.bestIdleProbability)
                    : '—'}
                  {' · '}Karma {karmaMult.toFixed(2)}× · Charm {getCharmBonus(equippedCharm).shardMult.toFixed(2)}×
                </p>
              </div>
            </div>
          </div>
        )}

        {tab === 'prestige' && (
          <div className="idle-upgrade-list">
            <div
              className="idle-bot-card"
              onMouseEnter={() =>
                setHoveredInfo({
                  category: 'Lifetime Ascent',
                  title: 'Paradox Ascent',
                  body: isEn
                    ? 'Paradox Cores scale from LIFETIME Shards (Cookie-Clicker style). Resets machines & Shards, but keeps Cores (+15% each), Skill Tree, Companions, Challenges & Trophies!'
                    : 'Paradox-Kerne berechnen sich aus deinen LIFETIME-Shards (wie bei Cookie Clicker). Setzt Automaten & Shards zurück, behält aber Kerne (+15 % je Kern), Skill-Tree, Begleiter, Challenges & Trophäen!',
                  meta: `${isEn ? 'Lifetime Shards' : 'Lifetime-Shards'}: ${formatCompact(state.lifetimeShards, lang)}`,
                })
              }
              onMouseLeave={() => setHoveredInfo(null)}
            >
              <div className="idle-upgrade-title">
                <span>Paradox Ascent</span>
                <span className="mono idle-lvl-badge">
                  {state.paradoxCores} Cores ({prestigeMult.toFixed(2)}×) · #{state.ascentsCount}
                </span>
              </div>
              <p className="idle-upgrade-desc">
                {prestigeAvailable > 0
                  ? isEn
                    ? `Ascend now for +${prestigeAvailable} new Paradox Core(s) (+15% permanent Shards each).`
                    : `Steige jetzt auf für +${prestigeAvailable} neue(n) Paradox-Kern(e) (je +15 % permanente Shards).`
                  : isEn
                    ? `Push your Lifetime Shards to ${formatCompact(nextCoreTarget, lang)} for your next Paradox Core.`
                    : `Erreiche ${formatCompact(nextCoreTarget, lang)} Lifetime-Shards für deinen nächsten Paradox-Kern.`}
              </p>
              <div>
                <div className="stack-row" style={{ justifyContent: 'space-between', fontSize: 10, marginBottom: 3 }}>
                  <span className="mono" style={{ color: 'var(--text-muted)' }}>
                    {isEn ? 'Next Core' : 'Nächster Kern'} ({nextCorePct}%)
                  </span>
                  <span className="mono" style={{ color: 'var(--accent-hover)' }}>
                    {formatCompact(state.lifetimeShards, lang)} / {formatCompact(nextCoreTarget, lang)}
                  </span>
                </div>
                <div className="idle-progress-track" style={{ height: 7 }}>
                  <div className="idle-progress-fill" style={{ width: `${nextCorePct}%` }} />
                </div>
              </div>
              <button
                type="button"
                className="btn btn-primary"
                disabled={prestigeAvailable <= 0}
                onClick={onPrestige}
              >
                {prestigeAvailable > 0
                  ? `${isEn ? 'Ascend for' : 'Ascend für'} +${prestigeAvailable} Cores`
                  : `${isEn ? 'Next Core at' : 'Nächster Kern ab'} ${formatCompact(nextCoreTarget, lang)}`}
              </button>
            </div>

            <div className="field-label" style={{ marginTop: 6 }}>
              {isEn ? 'Ascension Skill Tree' : 'Ascension-Skill-Tree'} (
              {ASCENT_PERKS.filter((p) => state.ascentPerks[p.id]).length}/{ASCENT_PERKS.length})
            </div>
            {ASCENT_PERKS.map((perk) => {
              const owned = state.ascentPerks[perk.id]
              const reqMet = !perk.requires || state.ascentPerks[perk.requires]
              const canBuy = !owned && reqMet && state.paradoxCores >= perk.costCores
              const reqPerk = perk.requires
                ? ASCENT_PERKS.find((p) => p.id === perk.requires)
                : null
              return (
                <div
                  key={perk.id}
                  className={`idle-upgrade-item compact ${!reqMet && !owned ? 'idle-upgrade-locked' : ''}`}
                  onMouseEnter={() =>
                    setHoveredInfo({
                      category: 'Ascension-Perk',
                      title: isEn ? perk.nameEn : perk.nameDe,
                      body: isEn ? perk.descEn : perk.descDe,
                      meta: owned
                        ? isEn
                          ? 'Active permanently'
                          : 'Dauerhaft aktiv'
                        : !reqMet && reqPerk
                          ? `${isEn ? 'Requires' : 'Benötigt'}: ${isEn ? reqPerk.nameEn : reqPerk.nameDe}`
                          : `${perk.costCores} Paradox Cores`,
                    })
                  }
                  onMouseLeave={() => setHoveredInfo(null)}
                >
                  <div className="idle-upgrade-info">
                    <div className="idle-upgrade-title">
                      {!reqMet && !owned && <PixelIcon name="lock" size={11} color="var(--text-dim)" />}
                      <span>{isEn ? perk.nameEn : perk.nameDe}</span>
                    </div>
                    <p className="idle-upgrade-desc">{isEn ? perk.descEn : perk.descDe}</p>
                  </div>
                  <button
                    type="button"
                    className={`btn ${canBuy ? 'btn-primary' : 'btn-secondary'} idle-buy-btn`}
                    disabled={!canBuy}
                    onClick={() => onBuyAscentPerk(perk.id)}
                  >
                    {owned ? (
                      <PixelIcon name="check" size={12} />
                    ) : (
                      <span className="stack-row" style={{ gap: 4 }}>
                        <span>{perk.costCores}</span>
                        <PixelIcon name="star" size={11} />
                      </span>
                    )}
                  </button>
                </div>
              )
            })}

            {/* Ascent Challenges (Unlocked after 1st Ascent) */}
            <div className="field-label" style={{ marginTop: 8 }}>
              {isEn ? 'Probability Challenges' : 'Wahrscheinlichkeits-Challenges'} (
              {(state.completedChallenges ?? []).length}/{ASCENT_CHALLENGES.length})
            </div>
            {state.ascentsCount < 1 ? (
              <div className="idle-upgrade-item idle-upgrade-locked">
                <div className="idle-upgrade-info">
                  <div className="idle-upgrade-title">
                    <PixelIcon name="lock" size={11} color="var(--text-dim)" />
                    <span>{isEn ? 'Challenge Runs' : 'Sonder-Runs'}</span>
                  </div>
                  <p className="idle-upgrade-desc">
                    {isEn
                      ? 'Unlocks after your 1st Paradox Ascent. Beat special rules for permanent global buffs!'
                      : 'Wird ab dem 1. Paradox-Ascent freigeschaltet. Meistere Sonderregeln für dauerhafte Boni!'}
                  </p>
                </div>
              </div>
            ) : (
              ASCENT_CHALLENGES.map((ch) => {
                const completed = (state.completedChallenges ?? []).includes(ch.id)
                const isActive = state.activeChallengeId === ch.id
                return (
                  <div
                    key={ch.id}
                    className={`idle-upgrade-item compact ${completed ? 'px-challenge-done' : ''}`}
                    onMouseEnter={() =>
                      setHoveredInfo({
                        category: completed
                          ? isEn
                            ? 'Challenge Completed'
                            : 'Challenge gemeistert'
                          : isEn
                            ? 'Ascent Challenge'
                            : 'Ascent-Challenge',
                        title: isEn ? ch.nameEn : ch.nameDe,
                        body: `${isEn ? ch.ruleEn : ch.ruleDe} ${isEn ? 'Reward' : 'Belohnung'}: ${isEn ? ch.rewardEn : ch.rewardDe}`,
                        meta: `${isEn ? 'Goal' : 'Ziel'}: ${formatCompact(ch.goalShards, lang)} Shards`,
                      })
                    }
                    onMouseLeave={() => setHoveredInfo(null)}
                  >
                    <div className="idle-upgrade-info">
                      <div className="idle-upgrade-title">
                        {completed && <PixelIcon name="check" size={11} color="var(--mint)" />}
                        <span>{isEn ? ch.nameEn : ch.nameDe}</span>
                      </div>
                      <p className="idle-upgrade-desc">
                        {isEn ? ch.ruleEn : ch.ruleDe}
                      </p>
                      <p className="idle-upgrade-desc" style={{ color: 'var(--mint)', marginTop: 2 }}>
                        {isEn ? ch.rewardEn : ch.rewardDe}
                      </p>
                    </div>
                    {isActive ? (
                      <button
                        type="button"
                        className="btn btn-secondary idle-buy-btn"
                        onClick={onAbandonChallenge}
                      >
                        {isEn ? 'Stop' : 'Abbruch'}
                      </button>
                    ) : (
                      <button
                        type="button"
                        className={`btn ${completed ? 'btn-secondary' : 'btn-primary'} idle-buy-btn`}
                        disabled={Boolean(state.activeChallengeId)}
                        onClick={() => onStartChallenge(ch.id)}
                      >
                        {completed ? '✓' : isEn ? 'Start' : 'Start'}
                      </button>
                    )}
                  </div>
                )
              })
            )}
          </div>
        )}
      </div>

      {/* Pinned Pixel Inspector Box */}
      <div className="idle-inspector" aria-live="polite">
        <div className="idle-inspector-cat">{activeInspector.category}</div>
        <div className="idle-inspector-title">{activeInspector.title}</div>
        <p className="idle-inspector-body">{activeInspector.body}</p>
        {activeInspector.meta && (
          <div className="idle-inspector-meta mono">{activeInspector.meta}</div>
        )}
      </div>
    </aside>
  )
}
