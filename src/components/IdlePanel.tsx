import { useState } from 'react'
import {
  ASCENT_PERKS,
  COMPANIONS,
  getActiveSynergies,
  type AscentPerkId,
  type CompanionId,
} from '../game/companions'
import { calculateRunRate, formatCompact, formatPercent } from '../game/engine'
import type { Lang } from '../game/i18n'
import {
  getAutoRestartDelaySec,
  getBotIntervalSec,
  getCharmBonus,
  getKarmaMultiplier,
  getMaxCompanionSlots,
  getPrestigeCoresAvailable,
  getPrestigeMultiplier,
  getRateMultiplier,
  getUpgradeCost,
  IDLE_UPGRADES,
  isCompanionUnlocked,
  isUpgradeUnlocked,
  type BotStrategy,
  type IdleState,
  type IdleUpgradeDef,
  type IdleUpgradeId,
} from '../game/idleEngine'
import type { CharmId, GameId } from '../game/types'
import { PixelCompanionSprite, PixelIcon } from './PixelArt'

export type IdlePanelTab = 'upgrades' | 'automation' | 'strategy' | 'prestige'

interface IdlePanelProps {
  state: IdleState
  equippedCharm: CharmId
  unlockedCharms: CharmId[]
  lang: Lang
  activeTab: IdlePanelTab
  onTabChange: (tab: IdlePanelTab) => void
  onBuyUpgrade: (id: IdleUpgradeId) => void
  onToggleBot: (game: GameId) => void
  onSetBotStrategy: (game: GameId, strategy: BotStrategy) => void
  onSelectCharm: (charm: CharmId) => void
  onToggleCompanion: (id: CompanionId) => void
  onBuyAscentPerk: (id: AscentPerkId) => void
  onPrestige: () => void
  onOpenHelp?: () => void
}

interface InspectorInfo {
  category: string
  title: string
  body: string
  meta?: string
}

const CATEGORY_LABELS: Record<IdleUpgradeDef['category'], { de: string; en: string }> = {
  core: { de: 'Kern-Ökonomie', en: 'Core Economy' },
  unlock: { de: 'Tisch-Freischaltung', en: 'Table Unlock' },
  automation: { de: 'Automation', en: 'Automation' },
  strategy: { de: 'Strategie & Schutz', en: 'Strategy & Defense' },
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
    bonusDe: '+25 % Bot-Tempo, +15 % Odds-Shards',
    bonusEn: '+25% Bot speed, +15% Odds Shards',
  },
  horseshoe: {
    de: 'Hufeisen',
    en: 'Horseshoe',
    bonusDe: '+25 % Risiko-Rate-Multiplikator',
    bonusEn: '+25% Risk Rate multiplier',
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
    bonusDe: '+25 % Ascent-Kerne, +10 % Tempo & Rate',
    bonusEn: '+25% Ascent cores, +10% Speed & Rate',
  },
}

const BOT_LABELS: Record<GameId, { de: string; en: string; upgId: IdleUpgradeId }> = {
  coin: { de: 'Münz-Automat', en: 'Coin Bot', upgId: 'coinBot' },
  dice: { de: 'Würfel-Automat', en: 'Dice Bot', upgId: 'diceBot' },
  card: { de: 'Karten-Automat', en: 'Card Bot', upgId: 'cardBot' },
}

const STRATEGY_INFO: Record<
  BotStrategy,
  { de: string; en: string; descDe: string; descEn: string }
> = {
  safe: {
    de: 'Sicher',
    en: 'Safe',
    descDe: '50 % Trefferchance (1 bit/Zug). Stabiler Shard-Fluss, niedrige Rate.',
    descEn: '50% hit chance (1 bit/move). Steady shards, low Risk Rate.',
  },
  balanced: {
    de: 'Balance',
    en: 'Balanced',
    descDe: '16,7 %–25 % Trefferchance (2–2,58 bit/Zug). Guter Mix aus Rate & Streak.',
    descEn: '16.7%–25% hit chance (2–2.58 bit/move). Balanced Rate & streaks.',
  },
  greedy: {
    de: 'Risiko',
    en: 'Greedy',
    descDe: '5 %–12,5 % Trefferchance (3–4,32 bit/Zug). Maximale Rate & Jackpots.',
    descEn: '5%–12.5% hit chance (3–4.32 bit/move). Max Rate & jackpots.',
  },
  'rate-tuner': {
    de: 'Rate-Tuner',
    en: 'Rate-Tuner',
    descDe: 'Wechselt automatisch auf Risiko, sobald Rate-Surge aktiv ist.',
    descEn: 'Automatically switches to Greedy whenever Rate Surge is active.',
  },
}

export function IdlePanel({
  state,
  equippedCharm,
  unlockedCharms,
  lang,
  activeTab: tab,
  onTabChange: setTab,
  onBuyUpgrade,
  onToggleBot,
  onSetBotStrategy,
  onSelectCharm,
  onToggleCompanion,
  onBuyAscentPerk,
  onPrestige,
  onOpenHelp,
}: IdlePanelProps) {
  const isEn = lang === 'en'
  const [hoveredInfo, setHoveredInfo] = useState<InspectorInfo | null>(null)
  const [justBoughtId, setJustBoughtId] = useState<string | null>(null)

  const hasAnyBot =
    state.upgrades.coinBot > 0 || state.upgrades.diceBot > 0 || state.upgrades.cardBot > 0
  const hasStrategyTab =
    hasAnyBot ||
    unlockedCharms.length > 1 ||
    state.upgrades.rateTuner > 0 ||
    state.ascentsCount >= 1
  const prestigeAvailable = getPrestigeCoresAvailable(state, equippedCharm)
  const hasPrestigeTab =
    state.ascentsCount > 0 ||
    state.paradoxCores > 0 ||
    state.upgrades.cardBot > 0 ||
    state.totalShardsThisPrestige >= 2500
  const maxCompanionSlots = getMaxCompanionSlots(state)
  const activeSynergies = getActiveSynergies(state.equippedCompanions)

  const rateInfo = calculateRunRate(state.manual.probability, state.manual.hits)
  const rateMult = getRateMultiplier(
    rateInfo.bitsPerMove,
    equippedCharm,
    state.upgrades.rateTuner,
    state.rateSurgeActiveLeft > 0,
  )
  const karmaMult = getKarmaMultiplier(state)
  const prestigeMult = getPrestigeMultiplier(state.paradoxCores)

  const unlockedUpgrades = IDLE_UPGRADES.filter((u) => isUpgradeUnlocked(state, u))
  const nextLockedUpgrade = IDLE_UPGRADES.find((u) => !isUpgradeUnlocked(state, u))

  const handleBuy = (id: IdleUpgradeId) => {
    onBuyUpgrade(id)
    setJustBoughtId(id)
    window.setTimeout(() => {
      setJustBoughtId((curr) => (curr === id ? null : curr))
    }, 450)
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
    title: isEn ? 'Hover any element' : 'Über ein Element fahren',
    body: isEn
      ? 'Hover over any upgrade, bot, strategy, or stat to inspect its category, exact effect, and next milestone.'
      : 'Fahre über ein Upgrade, einen Bot, eine Strategie oder einen Wert, um Kategorie, genaue Wirkung und nächste Stufe zu sehen.',
  }

  const activeInspector = hoveredInfo ?? defaultInspector

  return (
    <aside className="px-card idle-panel" aria-label={isEn ? 'Idle Shop' : 'Idle-Shop'}>
      <div className="stack-row" style={{ justifyContent: 'space-between' }}>
        <div className="px-section-title">{isEn ? 'Upgrade Shop' : 'Upgrade-Shop'}</div>
        {onOpenHelp && (
          <button
            type="button"
            className="btn btn-ghost"
            style={{ padding: '4px 10px', fontSize: 12 }}
            onClick={onOpenHelp}
          >
            {isEn ? '? Guide' : '? Anleitung'}
          </button>
        )}
      </div>

      {/* Resource Header */}
      <div className="idle-stats-grid">
        <div
          className="idle-stat-box"
          onMouseEnter={() =>
            setHoveredInfo({
              category: isEn ? 'Currency' : 'Währung',
              title: 'Odds-Shards',
              body: isEn
                ? 'Earned from every hit proportional to risk (bit/move). 100% bets yield 0 Shards.'
                : 'Wird bei jedem Treffer proportional zum Risiko (bit/Zug) erzeugt. 100 %-Wetten geben 0 Shards.',
              meta: `${isEn ? 'Cycle total' : 'Zyklus gesamt'}: ${formatCompact(state.totalShardsThisPrestige, lang)}`,
            })
          }
          onMouseLeave={() => setHoveredInfo(null)}
        >
          <div className="field-label" style={{ marginBottom: 2 }}>
            Odds-Shards
          </div>
          <div className="idle-stat-value mono">{formatCompact(state.shards, lang)}</div>
          <div className="idle-stat-sub mono">+{formatCompact(state.shardsPerSecond, lang)}/s</div>
        </div>

        <div
          className="idle-stat-box"
          onMouseEnter={() =>
            setHoveredInfo({
              category: isEn ? 'Parallel Metric' : 'Parallel-Wert',
              title: isEn ? 'Risk Rate Multiplier' : 'Risiko-Rate-Multiplikator',
              body: isEn
                ? 'Higher bit/move boosts your Shard multiplier. 100% bets drop it toward 1.00×.'
                : 'Höhere bit/Zug erhöhen deinen Shard-Multiplikator. 100 %-Wetten senken ihn Richtung 1,00×.',
              meta: `${rateInfo.bitsPerMove.toFixed(2)} bit/${isEn ? 'move' : 'Zug'} · Karma ${karmaMult.toFixed(2)}×`,
            })
          }
          onMouseLeave={() => setHoveredInfo(null)}
        >
          <div className="field-label" style={{ marginBottom: 2 }}>
            {isEn ? 'Rate Mult' : 'Rate-Mult'}
          </div>
          <div className="idle-stat-value mono">
            {rateMult.toFixed(2).replace('.', isEn ? '.' : ',')}×
          </div>
          <div className="idle-stat-sub mono">
            {state.rateSurgeActiveLeft > 0
              ? `SURGE ${state.rateSurgeActiveLeft.toFixed(0)}s`
              : `${rateInfo.bitsPerMove.toFixed(2)} bit/Zug`}
          </div>
        </div>

        {(state.paradoxCores > 0 || state.upgrades.missShield > 0) && (
          <div
            className="idle-stat-box"
            onMouseEnter={() =>
              setHoveredInfo({
                category: state.upgrades.missShield > 0 ? (isEn ? 'Defense' : 'Schutz') : 'Ascent',
                title:
                  state.upgrades.missShield > 0
                    ? isEn
                      ? 'Miss Shield'
                      : 'Fehltritt-Schild'
                    : 'Paradox Cores',
                body:
                  state.upgrades.missShield > 0
                    ? isEn
                      ? 'Protects your manual table streak from 1 miss, then recharges.'
                      : 'Schützt deine manuelle Tisch-Serie vor 1 Miss und lädt dann neu.'
                    : isEn
                      ? 'Permanent +35% Shard multiplier per core across Ascents.'
                      : 'Permanenter +35 %-Shard-Multiplikator pro Kern über Ascents hinweg.',
              })
            }
            onMouseLeave={() => setHoveredInfo(null)}
          >
            <div className="field-label" style={{ marginBottom: 2 }}>
              {state.upgrades.missShield > 0 ? (isEn ? 'Shield' : 'Schild') : 'Paradox'}
            </div>
            <div className="idle-stat-value mono">
              {state.upgrades.missShield > 0
                ? state.shieldReady
                  ? isEn
                    ? 'READY'
                    : 'BEREIT'
                  : `${Math.ceil(state.shieldCooldownLeft)}s`
                : `${state.paradoxCores}`}
            </div>
            <div className="idle-stat-sub mono">
              {state.paradoxCores > 0 ? `${prestigeMult.toFixed(2)}× Ascent` : 'Tisch-Schutz'}
            </div>
          </div>
        )}
      </div>

      {/* Rate Surge Bar */}
      {state.upgrades.rateTuner > 0 && (
        <div
          className="idle-surge-wrap"
          onMouseEnter={() =>
            setHoveredInfo({
              category: isEn ? 'Rate Automation' : 'Rate-Automatismus',
              title: 'Rate-Surge',
              body: isEn
                ? 'Charges whenever Risk Rate is ≥ 1.8 bit/move. At 100%, boosts all tables and machines!'
                : 'Lädt sich ab ≥ 1,8 bit/Zug auf. Bei 100 % gibt es einen fetten Multiplikator für Tisch & Maschinen!',
            })
          }
          onMouseLeave={() => setHoveredInfo(null)}
        >
          <div className="stack-row" style={{ justifyContent: 'space-between', fontSize: 11 }}>
            <span className="mono" style={{ color: 'var(--text-muted)' }}>
              {state.rateSurgeActiveLeft > 0
                ? isEn
                  ? 'RATE SURGE ACTIVE'
                  : 'RATE-SURGE AKTIV'
                : isEn
                  ? 'Rate Surge (≥1.8 bit/move)'
                  : 'Rate-Surge (≥1,8 bit/Zug)'}
            </span>
            <span className="mono">
              {state.rateSurgeActiveLeft > 0
                ? `${state.rateSurgeActiveLeft.toFixed(1)}s`
                : `${Math.round(state.rateSurgeCharge * 100)}%`}
            </span>
          </div>
          <div className="idle-progress-track">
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

      {/* Scalable Tabs */}
      {(hasAnyBot || hasStrategyTab || hasPrestigeTab) && (
        <div className="segmented idle-tabs" role="tablist">
          <button
            type="button"
            role="tab"
            aria-selected={tab === 'upgrades'}
            className={`segmented-btn ${tab === 'upgrades' ? 'active' : ''}`}
            onClick={() => setTab('upgrades')}
          >
            Upgrades
          </button>
          {hasAnyBot && (
            <button
              type="button"
              role="tab"
              aria-selected={tab === 'automation'}
              className={`segmented-btn ${tab === 'automation' ? 'active' : ''}`}
              onClick={() => setTab('automation')}
            >
              Bots
            </button>
          )}
          {hasStrategyTab && (
            <button
              type="button"
              role="tab"
              aria-selected={tab === 'strategy'}
              className={`segmented-btn ${tab === 'strategy' ? 'active' : ''}`}
              onClick={() => setTab('strategy')}
            >
              Build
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
            </button>
          )}
        </div>
      )}

      {/* Tab Content */}
      <div className="idle-tab-body">
        {tab === 'upgrades' && (
          <div className="idle-upgrade-list">
            {unlockedUpgrades.map((def) => {
              const level = state.upgrades[def.id]
              const cost = getUpgradeCost(def, level)
              const maxed = level >= def.maxLevel
              const canAfford = !maxed && state.shards >= cost
              const catLabel = isEn
                ? CATEGORY_LABELS[def.category].en
                : CATEGORY_LABELS[def.category].de
              const extraMeta =
                def.id === 'restartSpeed'
                  ? ` · ${isEn ? 'Delay' : 'Verzögerung'}: ${getAutoRestartDelaySec(level).toFixed(2)}s`
                  : ''
              return (
                <div
                  key={def.id}
                  className={`idle-upgrade-item ${justBoughtId === def.id ? 'idle-unlock-pop' : ''}`}
                  onMouseEnter={() =>
                    setHoveredInfo({
                      category: `${catLabel} · ${isEn ? 'Stage' : 'Stufe'} ${def.stage}`,
                      title: isEn ? def.nameEn : def.nameDe,
                      body: isEn ? def.detailEn : def.detailDe,
                      meta: maxed
                        ? `MAX${extraMeta}`
                        : `${isEn ? 'Lv.' : 'Stufe'} ${level}/${def.maxLevel} · ${formatCompact(cost, lang)} Shards${extraMeta}`,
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
                    onClick={() => handleBuy(def.id)}
                  >
                    {maxed ? 'MAX' : `${formatCompact(cost, lang)}`}
                  </button>
                </div>
              )
            })}

            {nextLockedUpgrade && (
              <div
                className="idle-upgrade-item idle-upgrade-locked"
                onMouseEnter={() =>
                  setHoveredInfo({
                    category: `${isEn ? 'Next Goal' : 'Nächstes Ziel'} · ${isEn ? 'Stage' : 'Stufe'} ${nextLockedUpgrade.stage}`,
                    title: isEn ? nextLockedUpgrade.nameEn : nextLockedUpgrade.nameDe,
                    body: isEn ? nextLockedUpgrade.detailEn : nextLockedUpgrade.detailDe,
                    meta: `${isEn ? 'Requires' : 'Benötigt'}: ${formatReqLabel(nextLockedUpgrade)}`,
                  })
                }
                onMouseLeave={() => setHoveredInfo(null)}
              >
                <div className="idle-upgrade-info">
                  <div className="idle-upgrade-title">
                    <PixelIcon name="lock" size={12} color="var(--text-dim)" />
                    <span>{isEn ? nextLockedUpgrade.nameEn : nextLockedUpgrade.nameDe}</span>
                  </div>
                  <p className="idle-upgrade-desc mono" style={{ fontSize: 11 }}>
                    {isEn ? 'Requires' : 'Benötigt'}: {formatReqLabel(nextLockedUpgrade)}
                  </p>
                </div>
              </div>
            )}
          </div>
        )}

        {tab === 'automation' && (
          <div className="idle-upgrade-list">
            {(['coin', 'dice', 'card'] as GameId[]).map((game) => {
              const meta = BOT_LABELS[game]
              const level = state.upgrades[meta.upgId]
              const bot = state.bots[game]
              const interval = getBotIntervalSec(
                game,
                level,
                equippedCharm,
                state.equippedCompanions,
              )
              return (
                <div key={game} className="idle-bot-card">
                  <div className="stack-row" style={{ justifyContent: 'space-between' }}>
                    <strong>{isEn ? meta.en : meta.de}</strong>
                    {level > 0 ? (
                      <button
                        type="button"
                        className={`btn ${bot.enabled ? 'btn-primary' : 'btn-secondary'}`}
                        style={{ padding: '5px 12px', fontSize: 12 }}
                        onClick={() => onToggleBot(game)}
                      >
                        {bot.enabled ? 'ON' : 'OFF'}
                      </button>
                    ) : (
                      <span className="mono" style={{ fontSize: 12, color: 'var(--text-muted)' }}>
                        {isEn ? 'Locked' : 'Gesperrt'}
                      </span>
                    )}
                  </div>
                  {level > 0 && (
                    <>
                      <div className="stack-row" style={{ justifyContent: 'space-between', fontSize: 11 }}>
                        <span className="mono" style={{ color: 'var(--text-muted)' }}>
                          {interval.toFixed(2)}s · Lv.{level}
                        </span>
                        {bot.lastOutcome && (
                          <span
                            className={`history-chip ${bot.lastHit ? 'hit' : 'miss'}`}
                            style={{ padding: '2px 7px', fontSize: 11 }}
                          >
                            {bot.lastFace} · {bot.lastOutcome}
                          </span>
                        )}
                      </div>
                      <div className="choice-grid" style={{ gap: 6 }}>
                        {(
                          [
                            'safe',
                            'balanced',
                            'greedy',
                            ...(state.upgrades.rateTuner > 0 ? (['rate-tuner'] as const) : []),
                          ] as BotStrategy[]
                        ).map((strat) => {
                          const sInfo = STRATEGY_INFO[strat]
                          return (
                            <button
                              key={strat}
                              type="button"
                              className={`choice-btn ${bot.strategy === strat ? 'selected' : ''}`}
                              style={{ padding: '5px 9px', fontSize: 12 }}
                              onClick={() => onSetBotStrategy(game, strat)}
                              onMouseEnter={() =>
                                setHoveredInfo({
                                  category: isEn ? 'Bot Strategy' : 'Bot-Taktik',
                                  title: isEn ? sInfo.en : sInfo.de,
                                  body: isEn ? sInfo.descEn : sInfo.descDe,
                                })
                              }
                              onMouseLeave={() => setHoveredInfo(null)}
                            >
                              {isEn ? sInfo.en : sInfo.de}
                            </button>
                          )
                        })}
                      </div>
                    </>
                  )}
                </div>
              )
            })}
          </div>
        )}

        {tab === 'strategy' && (
          <div className="idle-upgrade-list">
            {/* Companions Section */}
            <div className="stack-row" style={{ justifyContent: 'space-between' }}>
              <div className="field-label" style={{ marginBottom: 0 }}>
                {isEn ? 'Companions' : 'Begleiter'} ({state.equippedCompanions.length}/
                {maxCompanionSlots})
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
                {activeSynergies.length > 0 && (
                  <div className="idle-bot-card" style={{ borderColor: 'var(--accent-border)' }}>
                    <div className="px-section-title stack-row" style={{ gap: 5 }}>
                      <PixelIcon name="bolt" size={12} color="var(--accent-hover)" />
                      <span>{isEn ? 'Active Synergies' : 'Aktive Synergien'}</span>
                    </div>
                    {activeSynergies.map((syn) => (
                      <div key={syn.id} style={{ fontSize: 11, color: 'var(--mint)' }}>
                        <strong>{isEn ? syn.nameEn : syn.nameDe}:</strong>{' '}
                        {isEn ? syn.descEn : syn.descDe}
                      </div>
                    ))}
                  </div>
                )}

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
              </>
            )}

            <div className="field-label" style={{ marginTop: 8 }}>
              {isEn ? 'Active Charm (Idle Bonus)' : 'Aktiver Charm (Idle-Bonus)'}
            </div>
            {unlockedCharms.map((c) => {
              const info = CHARM_NAMES[c]
              const active = equippedCharm === c
              return (
                <button
                  key={c}
                  type="button"
                  className={`choice-btn ${active ? 'selected' : ''}`}
                  style={{ textAlign: 'left', width: '100%', padding: '8px 10px' }}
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
                <div className="idle-upgrade-title">{isEn ? 'Idle Records' : 'Idle-Rekorde'}</div>
                <p className="idle-upgrade-desc mono">
                  {isEn ? 'Best Prob' : 'Beste Chance'}:{' '}
                  {state.bestIdleProbability !== null
                    ? formatPercent(state.bestIdleProbability)
                    : '—'}
                  {' · '}
                  {isEn ? 'Best Rate' : 'Beste Rate'}: {state.bestIdleRate.toFixed(2)} bit/Zug
                </p>
                <p className="idle-upgrade-desc mono">
                  Karma: {karmaMult.toFixed(2)}× · Charm:{' '}
                  {getCharmBonus(equippedCharm).shardMult.toFixed(2)}×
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
                  category: 'Ascent',
                  title: 'Paradox Ascent',
                  body: isEn
                    ? 'Resets Shards & normal upgrades, but keeps Paradox Cores (+35% permanent Shards each), Companions, Achievements, and your Trophy Shelf!'
                    : 'Setzt Shards & normale Upgrades zurück, behält aber Paradox-Kerne (+35 % permanente Shards je Kern), Begleiter, Erfolge und dein Ruhmregal!',
                })
              }
              onMouseLeave={() => setHoveredInfo(null)}
            >
              <div className="idle-upgrade-title">
                <span>Paradox Ascent</span>
                <span className="mono idle-lvl-badge">
                  {state.paradoxCores} Cores · #{state.ascentsCount}
                </span>
              </div>
              <p className="idle-upgrade-desc">
                {isEn
                  ? `Ascend now for +${prestigeAvailable} Paradox Cores (+35% permanent Shard gain each).`
                  : `Steige jetzt auf für +${prestigeAvailable} Paradox-Kerne (je +35 % permanenter Shard-Ertrag).`}
              </p>
              <button
                type="button"
                className="btn btn-primary"
                disabled={prestigeAvailable <= 0}
                onClick={onPrestige}
              >
                {prestigeAvailable > 0
                  ? `${isEn ? 'Ascend for' : 'Ascend für'} +${prestigeAvailable} Cores`
                  : isEn
                    ? 'Need 2.5K Shards'
                    : 'Ab 2,5K Shards'}
              </button>
            </div>

            <div className="field-label" style={{ marginTop: 6 }}>
              {isEn ? 'Ascension Skill Tree' : 'Ascension-Skill-Tree'}
            </div>
            {ASCENT_PERKS.map((perk) => {
              const owned = state.ascentPerks[perk.id]
              const reqMet = !perk.requires || state.ascentPerks[perk.requires]
              const canBuy = !owned && reqMet && state.paradoxCores >= perk.costCores
              return (
                <div
                  key={perk.id}
                  className={`idle-upgrade-item ${!reqMet && !owned ? 'idle-upgrade-locked' : ''}`}
                  onMouseEnter={() =>
                    setHoveredInfo({
                      category: 'Ascension-Perk',
                      title: isEn ? perk.nameEn : perk.nameDe,
                      body: isEn ? perk.descEn : perk.descDe,
                      meta: owned
                        ? isEn
                          ? 'Active permanently'
                          : 'Dauerhaft aktiv'
                        : `${perk.costCores} Paradox Cores`,
                    })
                  }
                  onMouseLeave={() => setHoveredInfo(null)}
                >
                  <div className="idle-upgrade-info">
                    <div className="idle-upgrade-title">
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
          </div>
        )}
      </div>

      {/* Hover / Focus Inspector Box */}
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
