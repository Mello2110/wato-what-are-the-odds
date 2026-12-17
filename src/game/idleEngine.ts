import { calculateRunRate } from './engine'
import type { CharmId, GameId } from './types'

export type BotStrategy = 'safe' | 'balanced' | 'greedy' | 'rate-tuner'

export type IdleUpgradeId =
  | 'shardAmp'
  | 'consolation'
  | 'autoRestart'
  | 'missShield'
  | 'coinBot'
  | 'diceBot'
  | 'cardBot'
  | 'rateTuner'
  | 'offlineCap'

export interface IdleUpgradeDef {
  id: IdleUpgradeId
  category: 'core' | 'automation' | 'strategy'
  maxLevel: number
  baseCost: number
  costScale: number
  unlockShardsRequired: number
  nameDe: string
  nameEn: string
  descDe: string
  descEn: string
}

export const IDLE_UPGRADES: IdleUpgradeDef[] = [
  {
    id: 'shardAmp',
    category: 'core',
    maxLevel: 50,
    baseCost: 10,
    costScale: 1.55,
    unlockShardsRequired: 0,
    nameDe: 'Shard-Verstärker',
    nameEn: 'Shard Amplifier',
    descDe: '+25 % Odds-Shards pro überwundenem Bit Risiko.',
    descEn: '+25% Odds Shards per bit of risk overcome.',
  },
  {
    id: 'consolation',
    category: 'core',
    maxLevel: 6,
    baseCost: 25,
    costScale: 2.1,
    unlockShardsRequired: 10,
    nameDe: 'Trost-Entropie',
    nameEn: 'Consolation Entropy',
    descDe: 'Fehlversuche geben +10 % der Streak-Shards pro Stufe.',
    descEn: 'Missed runs still grant +10% of streak shards per level.',
  },
  {
    id: 'autoRestart',
    category: 'automation',
    maxLevel: 1,
    baseCost: 45,
    costScale: 1,
    unlockShardsRequired: 20,
    nameDe: 'Auto-Restart',
    nameEn: 'Auto-Restart',
    descDe: 'Breakpoint: Startet nach einem Miss automatisch einen neuen Run.',
    descEn: 'Breakpoint: Automatically starts a new run on miss.',
  },
  {
    id: 'coinBot',
    category: 'automation',
    maxLevel: 20,
    baseCost: 75,
    costScale: 1.75,
    unlockShardsRequired: 35,
    nameDe: 'Münz-Automat',
    nameEn: 'Coin Automaton',
    descDe: 'Wirft automatisch Münzen im Hintergrund (Stufe erhöht Tempo).',
    descEn: 'Automatically flips coins in the background (level boosts speed).',
  },
  {
    id: 'missShield',
    category: 'strategy',
    maxLevel: 10,
    baseCost: 140,
    costScale: 1.9,
    unlockShardsRequired: 80,
    nameDe: 'Fehltritt-Schild',
    nameEn: 'Miss Shield',
    descDe: 'Fängt 1× pro Run einen Miss ab (höhere Stufe = kürzerer Cooldown).',
    descEn: 'Absorbs 1 miss per run (higher level = shorter cooldown).',
  },
  {
    id: 'diceBot',
    category: 'automation',
    maxLevel: 20,
    baseCost: 320,
    costScale: 1.8,
    unlockShardsRequired: 180,
    nameDe: 'Würfel-Automat',
    nameEn: 'Dice Automaton',
    descDe: 'Würfelt parallel im Hintergrund mit wählbarer Risiko-Strategie.',
    descEn: 'Rolls dice in parallel with selectable risk strategy.',
  },
  {
    id: 'rateTuner',
    category: 'strategy',
    maxLevel: 10,
    baseCost: 650,
    costScale: 2.0,
    unlockShardsRequired: 400,
    nameDe: 'Rate-Tuner',
    nameEn: 'Rate Tuner',
    descDe: 'Parallel-Automatismus: Steuert Risiko-Rate & aktiviert Rate-Surge (+Multiplikator).',
    descEn: 'Parallel automation: tunes Risk Rate & activates Rate Surge (+multiplier).',
  },
  {
    id: 'cardBot',
    category: 'automation',
    maxLevel: 20,
    baseCost: 1200,
    costScale: 1.85,
    unlockShardsRequired: 700,
    nameDe: 'Karten-Automat',
    nameEn: 'Card Automaton',
    descDe: 'Zieht parallel Karten im Hintergrund – höchstes Risiko-Potenzial.',
    descEn: 'Draws cards in parallel – highest risk-reward potential.',
  },
  {
    id: 'offlineCap',
    category: 'strategy',
    maxLevel: 5,
    baseCost: 500,
    costScale: 2.2,
    unlockShardsRequired: 300,
    nameDe: 'Offline-Resonanz',
    nameEn: 'Offline Resonance',
    descDe: '+10 % Offline-Ertragseffizienz pro Stufe (Basis 50 % bis 100 %).',
    descEn: '+10% offline earnings efficiency per level (base 50% up to 100%).',
  },
]

export interface BotConfig {
  enabled: boolean
  strategy: BotStrategy
  timerSec: number
}

export interface IdleState {
  shards: number
  totalShardsThisPrestige: number
  lifetimeShards: number
  paradoxCores: number
  runsCompleted: number
  totalHits: number
  currentProbability: number
  currentHits: number
  currentStreakShards: number
  runEnded: boolean
  bestIdleProbability: number | null
  bestIdleRate: number
  upgrades: Record<IdleUpgradeId, number>
  bots: Record<GameId, BotConfig>
  shieldReady: boolean
  shieldCooldownLeft: number
  rateSurgeCharge: number // 0..1
  rateSurgeActiveLeft: number // seconds
  shardsPerSecond: number
  lastTickAt: number
}

export function createInitialIdleState(nowMs = Date.now()): IdleState {
  return {
    shards: 0,
    totalShardsThisPrestige: 0,
    lifetimeShards: 0,
    paradoxCores: 0,
    runsCompleted: 0,
    totalHits: 0,
    currentProbability: 1,
    currentHits: 0,
    currentStreakShards: 0,
    runEnded: false,
    bestIdleProbability: null,
    bestIdleRate: 0,
    upgrades: {
      shardAmp: 0,
      consolation: 0,
      autoRestart: 0,
      missShield: 0,
      coinBot: 0,
      diceBot: 0,
      cardBot: 0,
      rateTuner: 0,
      offlineCap: 0,
    },
    bots: {
      coin: { enabled: true, strategy: 'safe', timerSec: 0 },
      dice: { enabled: true, strategy: 'balanced', timerSec: 0 },
      card: { enabled: true, strategy: 'balanced', timerSec: 0 },
    },
    shieldReady: false,
    shieldCooldownLeft: 0,
    rateSurgeCharge: 0,
    rateSurgeActiveLeft: 0,
    shardsPerSecond: 0,
    lastTickAt: nowMs,
  }
}

export function getUpgradeCost(def: IdleUpgradeDef, currentLevel: number): number {
  if (currentLevel >= def.maxLevel) return Infinity
  return Math.floor(def.baseCost * Math.pow(def.costScale, currentLevel))
}

export function getCharmBonus(charm: CharmId): {
  shardMult: number
  speedMult: number
  rateMult: number
  shieldCdMult: number
  prestigeMult: number
} {
  switch (charm) {
    case 'lucky-cat':
      return { shardMult: 1.15, speedMult: 1.25, rateMult: 1, shieldCdMult: 1, prestigeMult: 1 }
    case 'horseshoe':
      return { shardMult: 1, speedMult: 1, rateMult: 1.25, shieldCdMult: 1, prestigeMult: 1 }
    case 'clover':
      return { shardMult: 1.1, speedMult: 1, rateMult: 1, shieldCdMult: 0.75, prestigeMult: 1 }
    case 'fortune-coin':
      return { shardMult: 1.3, speedMult: 1, rateMult: 1, shieldCdMult: 1, prestigeMult: 1 }
    case 'rabbit-foot':
      return { shardMult: 1, speedMult: 1.1, rateMult: 1.1, shieldCdMult: 1, prestigeMult: 1.25 }
    default:
      return { shardMult: 1, speedMult: 1, rateMult: 1, shieldCdMult: 1, prestigeMult: 1 }
  }
}

export function getBotIntervalSec(game: GameId, level: number, charm: CharmId): number {
  if (level <= 0) return Infinity
  const base = game === 'coin' ? 2.2 : game === 'dice' ? 3.0 : 3.8
  const speedBonus = getCharmBonus(charm).speedMult
  return Math.max(0.08, base / (Math.pow(1.22, level - 1) * speedBonus))
}

export function getStrategyStepProbability(
  game: GameId,
  strategy: BotStrategy,
  shieldReady: boolean,
  rateSurgeActive: boolean,
): number {
  const effectiveStrategy =
    strategy === 'rate-tuner'
      ? shieldReady || rateSurgeActive
        ? 'greedy'
        : 'balanced'
      : strategy

  if (game === 'coin') {
    if (effectiveStrategy === 'safe') return 0.5 // 1x flip
    if (effectiveStrategy === 'balanced') return 0.25 // 2x flip
    return 0.125 // 3x flip
  }
  if (game === 'dice') {
    if (effectiveStrategy === 'safe') return 0.5 // 3/6
    if (effectiveStrategy === 'balanced') return 1 / 6 // exact W6
    return 0.05 // exact W20
  }
  // card
  if (effectiveStrategy === 'safe') return 0.5 // color
  if (effectiveStrategy === 'balanced') return 0.25 // suit
  return 1 / 13 // rank across suits
}

export function getRateMultiplier(bitsPerMove: number, charm: CharmId, rateTunerLevel: number, surgeActive: boolean): number {
  // 100% bet gives 0 bits/move -> 1.0x (no rate bonus)
  if (bitsPerMove <= 0.01) return 1
  const charmRate = getCharmBonus(charm).rateMult
  const baseRateBonus = 1 + Math.min(3.5, bitsPerMove * 0.22) * charmRate
  const surgeBonus = surgeActive ? 1.5 + rateTunerLevel * 0.15 : 1
  return baseRateBonus * surgeBonus
}

export function getPrestigeCoresAvailable(state: IdleState, charm: CharmId): number {
  if (state.totalShardsThisPrestige < 2500) return 0
  const raw = Math.floor(Math.pow(state.totalShardsThisPrestige / 2500, 0.45))
  return Math.max(0, Math.floor(raw * getCharmBonus(charm).prestigeMult))
}

export function getPrestigeMultiplier(paradoxCores: number): number {
  return 1 + paradoxCores * 0.35
}

function getShieldCooldownSec(level: number, charm: CharmId): number {
  if (level <= 0) return Infinity
  return Math.max(4, (24 - level * 1.8) * getCharmBonus(charm).shieldCdMult)
}

function applySingleStepToState(
  state: IdleState,
  stepProbability: number,
  hit: boolean,
  charm: CharmId,
): number {
  if (state.runEnded) {
    if (state.upgrades.autoRestart > 0) {
      state.runEnded = false
      state.currentProbability = 1
      state.currentHits = 0
      state.currentStreakShards = 0
    } else {
      return 0
    }
  }

  // 100% bets yield 0 shards and still count as a move (diluting Rate!)
  const stepBits = stepProbability >= 1 ? 0 : -Math.log2(Math.max(stepProbability, 1e-12))

  if (hit) {
    state.currentProbability *= stepProbability
    state.currentHits += 1
    state.totalHits += 1

    const rateInfo = calculateRunRate(state.currentProbability, state.currentHits)
    if (state.currentHits >= 3 && rateInfo.bitsPerMove > state.bestIdleRate) {
      state.bestIdleRate = rateInfo.bitsPerMove
    }
    if (
      state.bestIdleProbability === null ||
      state.currentProbability < state.bestIdleProbability
    ) {
      state.bestIdleProbability = state.currentProbability
    }

    // Charge Rate Surge if rateTuner is unlocked and bitsPerMove >= 1.8
    if (state.upgrades.rateTuner > 0 && rateInfo.bitsPerMove >= 1.8 && state.rateSurgeActiveLeft <= 0) {
      state.rateSurgeCharge = Math.min(1, state.rateSurgeCharge + 0.08 * rateInfo.bitsPerMove)
      if (state.rateSurgeCharge >= 1) {
        state.rateSurgeCharge = 0
        state.rateSurgeActiveLeft = 8 + state.upgrades.rateTuner * 0.8
      }
    }

    const ampMult = 1 + state.upgrades.shardAmp * 0.25
    const prestigeMult = getPrestigeMultiplier(state.paradoxCores)
    const charmShard = getCharmBonus(charm).shardMult
    const rateMult = getRateMultiplier(
      rateInfo.bitsPerMove,
      charm,
      state.upgrades.rateTuner,
      state.rateSurgeActiveLeft > 0,
    )
    const streakBonus = 1 + Math.min(4, state.currentHits * 0.12)

    const gained = stepBits * 3 * ampMult * prestigeMult * charmShard * rateMult * streakBonus
    state.shards += gained
    state.totalShardsThisPrestige += gained
    state.lifetimeShards += gained
    state.currentStreakShards += gained
    return gained
  }

  // Miss: check Miss Shield
  if (state.upgrades.missShield > 0 && state.shieldReady) {
    state.shieldReady = false
    state.shieldCooldownLeft = getShieldCooldownSec(state.upgrades.missShield, charm)
    return 0
  }

  // Run ended
  state.runsCompleted += 1
  const consolationPct = Math.min(0.6, state.upgrades.consolation * 0.1)
  const consolationShards = state.currentStreakShards * consolationPct
  if (consolationShards > 0) {
    state.shards += consolationShards
    state.totalShardsThisPrestige += consolationShards
    state.lifetimeShards += consolationShards
  }

  if (state.upgrades.autoRestart > 0) {
    state.currentProbability = 1
    state.currentHits = 0
    state.currentStreakShards = 0
    state.runEnded = false
  } else {
    state.runEnded = true
  }
  return consolationShards
}

/**
 * Applies a manual player move in Idle Mode.
 */
export function performManualIdlePlay(
  prev: IdleState,
  stepProbability: number,
  hit: boolean,
  charm: CharmId,
): { nextState: IdleState; shardsGained: number } {
  const next: IdleState = structuredClone(prev)
  const shardsGained = applySingleStepToState(next, stepProbability, hit, charm)
  next.lastTickAt = Date.now()
  return { nextState: next, shardsGained }
}

export function restartIdleRun(prev: IdleState): IdleState {
  return {
    ...prev,
    currentProbability: 1,
    currentHits: 0,
    currentStreakShards: 0,
    runEnded: false,
  }
}

export function buyIdleUpgrade(prev: IdleState, id: IdleUpgradeId): IdleState {
  const def = IDLE_UPGRADES.find((u) => u.id === id)
  if (!def) return prev
  const level = prev.upgrades[id]
  const cost = getUpgradeCost(def, level)
  if (prev.shards < cost || level >= def.maxLevel) return prev

  const next: IdleState = structuredClone(prev)
  next.shards -= cost
  next.upgrades[id] = level + 1

  if (id === 'missShield' && level === 0) {
    next.shieldReady = true
    next.shieldCooldownLeft = 0
  }
  if (id === 'autoRestart' && next.runEnded) {
    next.runEnded = false
    next.currentProbability = 1
    next.currentHits = 0
    next.currentStreakShards = 0
  }
  return next
}

export function performPrestige(prev: IdleState, charm: CharmId): IdleState {
  const cores = getPrestigeCoresAvailable(prev, charm)
  if (cores <= 0) return prev
  const fresh = createInitialIdleState(Date.now())
  fresh.paradoxCores = prev.paradoxCores + cores
  fresh.lifetimeShards = prev.lifetimeShards
  fresh.bestIdleProbability = prev.bestIdleProbability
  fresh.bestIdleRate = prev.bestIdleRate
  return fresh
}

const MAX_SIM_STEPS_PER_BOT_TICK = 25

/**
 * Advances the Idle simulation by deltaSeconds using either discrete RNG rolls
 * or analytical batching when throughput exceeds MAX_SIM_STEPS_PER_BOT_TICK.
 */
export function tickIdleState(
  prev: IdleState,
  deltaSeconds: number,
  charm: CharmId,
  rng: () => number,
): IdleState {
  if (deltaSeconds <= 0) return prev
  const next: IdleState = structuredClone(prev)

  // Shield cooldown
  if (next.upgrades.missShield > 0 && !next.shieldReady) {
    next.shieldCooldownLeft = Math.max(0, next.shieldCooldownLeft - deltaSeconds)
    if (next.shieldCooldownLeft <= 0) {
      next.shieldReady = true
    }
  }

  // Rate Surge timer
  if (next.rateSurgeActiveLeft > 0) {
    next.rateSurgeActiveLeft = Math.max(0, next.rateSurgeActiveLeft - deltaSeconds)
  }

  let tickShards = 0
  const botEntries: [GameId, IdleUpgradeId][] = [
    ['coin', 'coinBot'],
    ['dice', 'diceBot'],
    ['card', 'cardBot'],
  ]

  for (const [game, upgId] of botEntries) {
    const level = next.upgrades[upgId]
    const bot = next.bots[game]
    if (level <= 0 || !bot.enabled) continue

    const interval = getBotIntervalSec(game, level, charm)
    bot.timerSec += deltaSeconds
    const stepsDue = Math.floor(bot.timerSec / interval)
    if (stepsDue <= 0) continue
    bot.timerSec -= stepsDue * interval

    const stepProb = getStrategyStepProbability(
      game,
      bot.strategy,
      next.shieldReady,
      next.rateSurgeActiveLeft > 0,
    )

    if (stepsDue <= MAX_SIM_STEPS_PER_BOT_TICK) {
      for (let i = 0; i < stepsDue; i++) {
        if (next.runEnded && next.upgrades.autoRestart <= 0) break
        const hit = rng() < stepProb
        tickShards += applySingleStepToState(next, stepProb, hit, charm)
      }
    } else {
      // Analytical batching for high-speed or offline catch-up
      const expectedHits = stepsDue * stepProb
      const stepBits = stepProb >= 1 ? 0 : -Math.log2(Math.max(stepProb, 1e-12))
      const ampMult = 1 + next.upgrades.shardAmp * 0.25
      const prestigeMult = getPrestigeMultiplier(next.paradoxCores)
      const charmShard = getCharmBonus(charm).shardMult
      const rateMult = getRateMultiplier(
        stepBits,
        charm,
        next.upgrades.rateTuner,
        next.rateSurgeActiveLeft > 0,
      )
      const gained = expectedHits * stepBits * 3 * ampMult * prestigeMult * charmShard * rateMult
      next.shards += gained
      next.totalShardsThisPrestige += gained
      next.lifetimeShards += gained
      next.totalHits += Math.round(expectedHits)
      next.runsCompleted += Math.max(1, Math.round(stepsDue * (1 - stepProb)))
      tickShards += gained
    }
  }

  // Smooth EMA for shardsPerSecond display
  const instantRate = tickShards / Math.max(deltaSeconds, 0.05)
  next.shardsPerSecond = next.shardsPerSecond * 0.8 + instantRate * 0.2
  next.lastTickAt = Date.now()
  return next
}

export function computeOfflineProgress(
  prev: IdleState,
  nowMs: number,
  charm: CharmId,
  rng: () => number,
): { nextState: IdleState; elapsedSec: number; shardsEarned: number } {
  const rawElapsedSec = Math.max(0, (nowMs - prev.lastTickAt) / 1000)
  if (rawElapsedSec < 15) {
    return { nextState: { ...prev, lastTickAt: nowMs }, elapsedSec: 0, shardsEarned: 0 }
  }
  const cappedSec = Math.min(rawElapsedSec, 8 * 3600)
  const efficiency = Math.min(1, 0.5 + prev.upgrades.offlineCap * 0.1)
  const effectiveSec = cappedSec * efficiency
  const beforeShards = prev.shards
  const nextState = tickIdleState(prev, effectiveSec, charm, rng)
  nextState.lastTickAt = nowMs
  return {
    nextState,
    elapsedSec: cappedSec,
    shardsEarned: Math.max(0, nextState.shards - beforeShards),
  }
}
