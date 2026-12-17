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
  type BotStrategy,
  type IdleState,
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
  onResetIdle?: () => void
}

type IdleTab = 'upgrades' | 'automation' | 'strategy' | 'prestige'

const CHARM_NAMES: Record<CharmId, { de: string; en: string; bonusDe: string; bonusEn: string }> = {
  none: {
    de: 'Kein Charm',
    en: 'No Charm',
    bonusDe: 'Kein Bonus aktiv',
    bonusEn: 'No bonus active',
  },
  'lucky-cat': {
    de: 'Glückskatze',
    en: 'Lucky Cat',
    bonusDe: '+25 % Bot-Tempo, +15 % Shards',
    bonusEn: '+25% Bot speed, +15% Shards',
  },
  horseshoe: {
    de: 'Hufeisen',
    en: 'Horseshoe',
    bonusDe: '+25 % Risiko-Rate-Multiplikator',
    bonusEn: '+25% Risk Rate multiplier',
  },
  clover: {
    de: 'Kleeblatt',
    en: 'Clover',
    bonusDe: '-25 % Schild-Cooldown, +10 % Shards',
    bonusEn: '-25% Shield cooldown, +10% Shards',
  },
  'fortune-coin': {
    de: 'Glücksmünze',
    en: 'Fortune Coin',
    bonusDe: '+30 % Odds-Shards',
    bonusEn: '+30% Odds Shards',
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
}: IdlePanelProps) {
  const isEn = lang === 'en'
  const [tab, setTab] = useState<IdleTab>('upgrades')

  const hasAnyAutomation =
    state.upgrades.autoRestart > 0 ||
    state.upgrades.coinBot > 0 ||
    state.upgrades.diceBot > 0 ||
    state.upgrades.cardBot > 0
  const hasStrategyTab =
    hasAnyAutomation || unlockedCharms.length > 1 || state.upgrades.rateTuner > 0
  const prestigeAvailable = getPrestigeCoresAvailable(state, equippedCharm)
  const hasPrestigeTab = state.paradoxCores > 0 || state.totalShardsThisPrestige >= 1000

  const rateInfo = calculateRunRate(state.currentProbability, state.currentHits)
  const rateMult = getRateMultiplier(
    rateInfo.bitsPerMove,
    equippedCharm,
    state.upgrades.rateTuner,
    state.rateSurgeActiveLeft > 0,
  )
  const prestigeMult = getPrestigeMultiplier(state.paradoxCores)

  const visibleUpgrades = IDLE_UPGRADES.filter(
    (u) => state.totalShardsThisPrestige >= u.unlockShardsRequired || state.upgrades[u.id] > 0,
  )

  return (
    <aside className="glass-card idle-panel" aria-label={isEn ? 'Idle Progression' : 'Idle-Fortschritt'}>
      {/* Resource Header */}
      <div className="idle-stats-grid">
        <div className="idle-stat-box">
          <div className="field-label" style={{ marginBottom: 2 }}>
            Odds-Shards
          </div>
          <div className="idle-stat-value mono">{formatCompact(state.shards, lang)}</div>
          <div className="idle-stat-sub mono">
            +{formatCompact(state.shardsPerSecond, lang)}/s
          </div>
        </div>

        <div className="idle-stat-box">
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
          <div className="idle-stat-box">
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

      {/* Rate Surge Bar (only when Rate Tuner unlocked) */}
      {state.upgrades.rateTuner > 0 && (
        <div className="idle-surge-wrap">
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

      {/* Scalable Tabs (only show unlocked sections) */}
      {(hasAnyAutomation || hasStrategyTab || hasPrestigeTab) && (
        <div className="seg-tabs idle-tabs" role="tablist">
          <button
            type="button"
            role="tab"
            aria-selected={tab === 'upgrades'}
            className={`seg-tab ${tab === 'upgrades' ? 'active' : ''}`}
            onClick={() => setTab('upgrades')}
          >
            Upgrades
          </button>
          {hasAnyAutomation && (
            <button
              type="button"
              role="tab"
              aria-selected={tab === 'automation'}
              className={`seg-tab ${tab === 'automation' ? 'active' : ''}`}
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
              className={`seg-tab ${tab === 'strategy' ? 'active' : ''}`}
              onClick={() => setTab('strategy')}
            >
              {isEn ? 'Build' : 'Build'}
            </button>
          )}
          {hasPrestigeTab && (
            <button
              type="button"
              role="tab"
              aria-selected={tab === 'prestige'}
              className={`seg-tab ${tab === 'prestige' ? 'active' : ''}`}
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
            {visibleUpgrades.map((def) => {
              const level = state.upgrades[def.id]
              const cost = getUpgradeCost(def, level)
              const maxed = level >= def.maxLevel
              const canAfford = !maxed && state.shards >= cost
              return (
                <div key={def.id} className="idle-upgrade-item">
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
                    onClick={() => onBuyUpgrade(def.id)}
                  >
                    {maxed ? 'MAX' : `${formatCompact(cost, lang)}`}
                  </button>
                </div>
              )
            })}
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
                      <div className="mono" style={{ fontSize: 11, color: 'var(--text-muted)' }}>
                        {isEn ? 'Interval' : 'Intervall'}: {interval.toFixed(2)}s · Lv.{level}
                      </div>
                      <div className="choice-grid" style={{ gap: 6 }}>
                        {(
                          [
                            ['safe', isEn ? 'Safe' : 'Sicher'],
                            ['balanced', isEn ? 'Balanced' : 'Balance'],
                            ['greedy', isEn ? 'Greedy' : 'Risiko'],
                            ...(state.upgrades.rateTuner > 0
                              ? ([['rate-tuner', 'Rate-Tuner']] as const)
                              : []),
                          ] as [BotStrategy, string][]
                        ).map(([strat, label]) => (
                          <button
                            key={strat}
                            type="button"
                            className={`choice-btn ${bot.strategy === strat ? 'selected' : ''}`}
                            style={{ padding: '5px 9px', fontSize: 12 }}
                            onClick={() => onSetBotStrategy(game, strat)}
                          >
                            {label}
                          </button>
                        ))}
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
            <div className="field-label">{isEn ? 'Active Charm (Idle Bonus)' : 'Aktiver Charm (Idle-Bonus)'}</div>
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
                >
                  <div style={{ fontWeight: 600 }}>{isEn ? info.en : info.de}</div>
                  <div style={{ fontSize: 11, opacity: 0.8 }}>{isEn ? info.bonusEn : info.bonusDe}</div>
                </button>
              )
            })}
            <div className="idle-upgrade-item" style={{ marginTop: 6 }}>
              <div className="idle-upgrade-info">
                <div className="idle-upgrade-title">
                  {isEn ? 'Idle Records' : 'Idle-Rekorde'}
                </div>
                <p className="idle-upgrade-desc mono">
                  {isEn ? 'Best Prob' : 'Beste Chance'}:{' '}
                  {state.bestIdleProbability !== null ? formatPercent(state.bestIdleProbability) : '—'}
                  {' · '}
                  {isEn ? 'Best Rate' : 'Beste Rate'}: {state.bestIdleRate.toFixed(2)} bit/Zug
                </p>
                <p className="idle-upgrade-desc mono">
                  {isEn ? 'Active Charm Bonus' : 'Charm-Faktor'}:{' '}
                  {getCharmBonus(equippedCharm).shardMult.toFixed(2)}× Shards
                </p>
              </div>
            </div>
          </div>
        )}

        {tab === 'prestige' && (
          <div className="idle-upgrade-list">
            <div className="idle-bot-card">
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
    </aside>
  )
}
