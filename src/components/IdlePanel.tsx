import { useState } from 'react'
import { calculateRunRate, formatCompact, formatPercent } from '../game/engine'
import type { Lang } from '../game/i18n'
import {
  getBotIntervalSec,
  getCharmBonus,
  getPrestigeCoresAvailable,
  getPrestigeMultiplier,
  getRateMultiplier,
  getUpgradeCost,
  IDLE_UPGRADES,
  isUpgradeUnlocked,
  type BotStrategy,
  type IdleState,
  type IdleUpgradeDef,
  type IdleUpgradeId,
} from '../game/idleEngine'
import type { CharmId, GameId } from '../game/types'

interface IdlePanelProps {
  state: IdleState
  equippedCharm: CharmId
  unlockedCharms: CharmId[]
  lang: Lang
  onBuyUpgrade: (id: IdleUpgradeId) => void
  onToggleBot: (game: GameId) => void
  onSetBotStrategy: (game: GameId, strategy: BotStrategy) => void
  onSelectCharm: (charm: CharmId) => void
  onPrestige: () => void
  onOpenHelp?: () => void
}

type IdleTab = 'upgrades' | 'automation' | 'strategy' | 'prestige'

interface InspectorInfo {
  category: string
  title: string
  body: string
  meta?: string
}

const CATEGORY_LABELS: Record<IdleUpgradeDef['category'], { de: string; en: string }> = {
  core: { de: 'Kern-Ökonomie', en: 'Core Economy' },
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
    bonusDe: '+25 % Prestige-Kerne, +10 % Tempo & Rate',
    bonusEn: '+25% Prestige cores, +10% Speed & Rate',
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
    descDe: '5 %–12,5 % Trefferchance (3–4,32 bit/Zug). Maximale Rate, braucht Schild.',
    descEn: '5%–12.5% hit chance (3–4.32 bit/move). Max Rate, best with Shield.',
  },
  'rate-tuner': {
    de: 'Rate-Tuner',
    en: 'Rate-Tuner',
    descDe: 'Wechselt automatisch auf Risiko, sobald Schild oder Rate-Surge aktiv ist.',
    descEn: 'Automatically switches to Greedy whenever Shield or Rate Surge is active.',
  },
}

export function IdlePanel({
  state,
  equippedCharm,
  unlockedCharms,
  lang,
  onBuyUpgrade,
  onToggleBot,
  onSetBotStrategy,
  onSelectCharm,
  onPrestige,
  onOpenHelp,
}: IdlePanelProps) {
  const isEn = lang === 'en'
  const [tab, setTab] = useState<IdleTab>('upgrades')
  const [hoveredInfo, setHoveredInfo] = useState<InspectorInfo | null>(null)
  const [justBoughtId, setJustBoughtId] = useState<string | null>(null)

  const hasAnyAutomation =
    state.upgrades.autoRestart > 0 ||
    state.upgrades.coinBot > 0 ||
    state.upgrades.diceBot > 0 ||
    state.upgrades.cardBot > 0
  const hasStrategyTab =
    hasAnyAutomation || unlockedCharms.length > 1 || state.upgrades.rateTuner > 0
  const prestigeAvailable = getPrestigeCoresAvailable(state, equippedCharm)
  const hasPrestigeTab =
    state.paradoxCores > 0 ||
    state.upgrades.cardBot > 0 ||
    state.totalShardsThisPrestige >= 2500

  const rateInfo = calculateRunRate(state.currentProbability, state.currentHits)
  const rateMult = getRateMultiplier(
    rateInfo.bitsPerMove,
    equippedCharm,
    state.upgrades.rateTuner,
    state.rateSurgeActiveLeft > 0,
  )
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
      ? 'Move your cursor over any upgrade, bot, strategy, or stat to see its category, effect, and next unlock.'
      : 'Fahre mit der Maus über ein Upgrade, einen Bot, eine Strategie oder einen Wert, um Kategorie, genaue Wirkung und Tipps zu sehen.',
  }

  const activeInspector = hoveredInfo ?? defaultInspector

  return (
    <aside className="panel panel-compact idle-panel" aria-label={isEn ? 'Idle Progression' : 'Idle-Fortschritt'}>
      <div className="stack-row" style={{ justifyContent: 'space-between' }}>
        <div className="field-label" style={{ marginBottom: 0 }}>
          {isEn ? 'Idle Command Center' : 'Idle-Steuerung'}
        </div>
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
                ? 'Measures average risk per move (bit/move). Higher risk boosts your Shard multiplier; 100% bets drop it.'
                : 'Misst das durchschnittliche Risiko pro Zug (bit/Zug). Höheres Risiko erhöht deinen Shard-Multiplikator; 100 %-Wetten senken ihn.',
              meta: `${rateInfo.bitsPerMove.toFixed(2)} bit/${isEn ? 'move' : 'Zug'}`,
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
                category: state.upgrades.missShield > 0 ? (isEn ? 'Defense' : 'Schutz') : 'Prestige',
                title:
                  state.upgrades.missShield > 0
                    ? isEn
                      ? 'Miss Shield'
                      : 'Fehltritt-Schild'
                    : 'Paradox Cores',
                body:
                  state.upgrades.missShield > 0
                    ? isEn
                      ? 'Absorbs 1 miss without resetting your run probability, then recharges.'
                      : 'Fängt 1× einen Miss ab, ohne deine Run-Wahrscheinlichkeit zurückzusetzen, und lädt dann neu.'
                    : isEn
                      ? 'Permanent +35% Shard multiplier per core across Prestige resets.'
                      : 'Permanenter +35 %-Shard-Multiplikator pro Kern über Prestige-Resets hinweg.',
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
              {state.paradoxCores > 0 ? `${prestigeMult.toFixed(2)}× Prestige` : '1× / Run'}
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
                ? 'Charges whenever your run Risk Rate is ≥ 1.8 bit/move. At 100%, grants a timed Shard multiplier!'
                : 'Lädt sich bei einer Risiko-Rate ≥ 1,8 bit/Zug auf. Bei 100 % gibt es einen starken Zeit-Multiplikator!',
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
                  ? 'Rate Surge Charge (≥1.8 bit/move)'
                  : 'Rate-Surge Ladung (≥1,8 bit/Zug)'}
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
                  state.rateSurgeActiveLeft > 0
                    ? 100
                    : Math.round(state.rateSurgeCharge * 100)
                }%`,
              }}
            />
          </div>
        </div>
      )}

      {/* Scalable Tabs */}
      {(hasAnyAutomation || hasStrategyTab || hasPrestigeTab) && (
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
          {hasAnyAutomation && (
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
              Prestige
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
              const catLabel = isEn ? CATEGORY_LABELS[def.category].en : CATEGORY_LABELS[def.category].de
              return (
                <div
                  key={def.id}
                  className={`idle-upgrade-item ${justBoughtId === def.id ? 'idle-unlock-pop' : ''}`}
                  onMouseEnter={() =>
                    setHoveredInfo({
                      category: catLabel,
                      title: isEn ? def.nameEn : def.nameDe,
                      body: isEn ? def.detailEn : def.detailDe,
                      meta: maxed
                        ? 'MAX'
                        : `${isEn ? 'Level' : 'Stufe'} ${level}/${def.maxLevel} · ${isEn ? 'Next' : 'Nächste'}: ${formatCompact(cost, lang)} Shards`,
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
                    category: `${isEn ? 'Locked' : 'Nächstes Ziel'} · ${isEn ? CATEGORY_LABELS[nextLockedUpgrade.category].en : CATEGORY_LABELS[nextLockedUpgrade.category].de}`,
                    title: isEn ? nextLockedUpgrade.nameEn : nextLockedUpgrade.nameDe,
                    body: isEn ? nextLockedUpgrade.detailEn : nextLockedUpgrade.detailDe,
                    meta: `${isEn ? 'Requires' : 'Benötigt'}: ${formatReqLabel(nextLockedUpgrade)}`,
                  })
                }
                onMouseLeave={() => setHoveredInfo(null)}
              >
                <div className="idle-upgrade-info">
                  <div className="idle-upgrade-title">
                    <span>🔒 {isEn ? nextLockedUpgrade.nameEn : nextLockedUpgrade.nameDe}</span>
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
              const interval = getBotIntervalSec(game, level, equippedCharm)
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
                            {bot.lastOutcome}
                            {bot.lastShards && bot.lastShards > 0
                              ? ` (+${formatCompact(bot.lastShards, lang)})`
                              : ''}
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
            <div className="field-label">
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
                  style={{ textAlign: 'left', width: '100%', padding: '9px 12px' }}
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
            <div className="idle-upgrade-item" style={{ marginTop: 6 }}>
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
                  {isEn ? 'Active Charm Factor' : 'Charm-Faktor'}:{' '}
                  {getCharmBonus(equippedCharm).shardMult.toFixed(2)}× Shards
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
                  category: 'Prestige',
                  title: 'Paradox Reset',
                  body: isEn
                    ? 'Resets current Shards and Upgrades, but keeps Paradox Cores (+35% permanent Shards each) and Achievements.'
                    : 'Setzt aktuelle Shards und Upgrades zurück, behält aber Paradox-Kerne (+35 % permanente Shards pro Kern) und Erfolge.',
                })
              }
              onMouseLeave={() => setHoveredInfo(null)}
            >
              <div className="idle-upgrade-title">
                <span>Paradox Reset (Prestige)</span>
                <span className="mono idle-lvl-badge">{state.paradoxCores} Cores</span>
              </div>
              <p className="idle-upgrade-desc">
                {isEn
                  ? `Reset current shards & upgrades to gain +${prestigeAvailable} Paradox Cores (+35% permanent Shard gain each).`
                  : `Setzt aktuelle Shards & Upgrades zurück für +${prestigeAvailable} Paradox-Kerne (je +35 % permanenter Shard-Ertrag).`}
              </p>
              <button
                type="button"
                className="btn btn-primary"
                disabled={prestigeAvailable <= 0}
                onClick={onPrestige}
              >
                {prestigeAvailable > 0
                  ? `${isEn ? 'Prestige for' : 'Prestige für'} +${prestigeAvailable} Cores`
                  : isEn
                    ? 'Need 2.5K Shards'
                    : 'Ab 2,5K Shards'}
              </button>
            </div>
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
