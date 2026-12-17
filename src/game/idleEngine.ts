import { calculateRunRate } from './engine'
import type { CharmId, GameId } from './types'

export type BotStrategy = 'safe' | 'balanced' | 'greedy' | 'rate-tuner'

export type IdleUpgradeId =
  | 'shardAmp'
  | 'consolation'
  | 'autoRestart'
  | 'restartSpeed'
  | 'missShield'
  | 'streakMomentum'
  | 'coinBot'
  | 'diceBot'
  | 'cardBot'
  | 'rateTuner'
  | 'critChance'
  | 'offlineCap'

export interface UpgradeRequirement {
  id: IdleUpgradeId
  minLevel: number
}

export interface IdleUpgradeDef {
  id: IdleUpgradeId
  category: 'core' | 'automation' | 'strategy'
  maxLevel: number
  baseCost: number
  costScale: number
  requires: UpgradeRequirement[]
  nameDe: string
  nameEn: string
  descDe: string
  descEn: string
  detailDe: string
  detailEn: string
}

export const IDLE_UPGRADES: IdleUpgradeDef[] = [
  {
    id: 'shardAmp',
    category: 'core',
    maxLevel: 50,
    baseCost: 10,
    costScale: 1.55,
    requires: [],
    nameDe: 'Shard-Verstärker',
    nameEn: 'Shard Amplifier',
    descDe: '+25 % Odds-Shards pro überwundenem Bit Risiko.',
    descEn: '+25% Odds Shards per bit of risk overcome.',
    detailDe:
      'Multipliziert alle verdienten Odds-Shards aus Treffern und Streaks. Wichtigste Basis für schnelleren Fortschritt.',
    detailEn:
      'Multiplies all Odds Shards earned from hits and streaks. Core foundation for faster progression.',
  },
  {
    id: 'consolation',
    category: 'core',
    maxLevel: 6,
    baseCost: 25,
    costScale: 2.1,
    requires: [{ id: 'shardAmp', minLevel: 1 }],
    nameDe: 'Trost-Entropie',
    nameEn: 'Consolation Entropy',
    descDe: 'Fehlversuche geben +10 % der Streak-Shards pro Stufe.',
    descEn: 'Missed runs still grant +10% of streak shards per level.',
    detailDe:
      'Verhindert Frust bei einem Miss: Ein Teil der im Run gesammelten Streak-Shards wird beim Run-Ende zusätzlich gutgeschrieben.',
    detailEn:
      'Softens misses: grants an extra percentage of your run’s streak shards whenever a run ends.',
  },
  {
    id: 'autoRestart',
    category: 'automation',
    maxLevel: 1,
    baseCost: 45,
    costScale: 1,
    requires: [
      { id: 'shardAmp', minLevel: 2 },
      { id: 'consolation', minLevel: 1 },
    ],
    nameDe: 'Auto-Restart',
    nameEn: 'Auto-Restart',
    descDe: 'Breakpoint: Startet nach einem Miss automatisch neu (2,0s).',
    descEn: 'Breakpoint: Automatically restarts after a miss (2.0s).',
    detailDe:
      'Der erste große Wendepunkt: Nach einem Fehlversuch läuft ein kurzer Timer (2,0s) ab und startet automatisch den nächsten Run.',
    detailEn:
      'The first major breakpoint: after a miss, a short timer (2.0s) counts down and automatically starts the next run.',
  },
  {
    id: 'restartSpeed',
    category: 'automation',
    maxLevel: 10,
    baseCost: 60,
    costScale: 1.65,
    requires: [{ id: 'autoRestart', minLevel: 1 }],
    nameDe: 'Turbo-Restart',
    nameEn: 'Turbo Restart',
    descDe: 'Beschleunigt den Auto-Restart (von 2,0s bis auf 0,1s).',
    descEn: 'Accelerates Auto-Restart delay (from 2.0s down to 0.1s).',
    detailDe:
      'Verkürzt die Wartezeit zwischen Miss und Neustart um ~28 % pro Stufe – essenziell für schnellen Bot-Durchsatz.',
    detailEn:
      'Cuts the delay between miss and restart by ~28% per level—essential for high bot throughput.',
  },
  {
    id: 'coinBot',
    category: 'automation',
    maxLevel: 20,
    baseCost: 75,
    costScale: 1.75,
    requires: [{ id: 'autoRestart', minLevel: 1 }],
    nameDe: 'Münz-Automat',
    nameEn: 'Coin Automaton',
    descDe: 'Wirft automatisch Münzen im Hintergrund (Tempo pro Stufe).',
    descEn: 'Automatically flips coins in the background (speed per level).',
    detailDe:
      'Läuft parallel zu deinem aktiven Spiel. Im Tab „Bots“ kannst du ihn ein-/ausschalten und seine Risiko-Taktik wählen.',
    detailEn:
      'Runs in parallel with your active table. Toggle it and choose its risk strategy in the Bots tab.',
  },
  {
    id: 'missShield',
    category: 'strategy',
    maxLevel: 10,
    baseCost: 140,
    costScale: 1.9,
    requires: [{ id: 'coinBot', minLevel: 2 }],
    nameDe: 'Fehltritt-Schild',
    nameEn: 'Miss Shield',
    descDe: 'Fängt 1× einen Miss ab (höhere Stufe = kürzerer Cooldown).',
    descEn: 'Absorbs 1 miss (higher level = shorter cooldown).',
    detailDe:
      'Rettet deine aktuelle Run-Wahrscheinlichkeit bei einem Fehlversuch. Macht risikoreiche Bot-Strategien (Greedy) erst richtig stark.',
    detailEn:
      'Saves your cumulative probability when a miss occurs. Unlocks the true power of Greedy bot strategies.',
  },
  {
    id: 'streakMomentum',
    category: 'core',
    maxLevel: 10,
    baseCost: 180,
    costScale: 1.85,
    requires: [{ id: 'coinBot', minLevel: 2 }],
    nameDe: 'Streak-Resonanz',
    nameEn: 'Streak Resonance',
    descDe: '+6 % Extra-Shards pro Treffer in deiner aktiven Serie.',
    descEn: '+6% extra Shards per hit in your active streak.',
    detailDe:
      'Skaliert lange Gewinnserien extrem stark nach oben. Harmoniert perfekt mit Fehltritt-Schild und sicherer Bot-Taktik.',
    detailEn:
      'Scales long winning streaks dramatically. Synergizes with Miss Shield and Safe/Balanced bots.',
  },
  {
    id: 'diceBot',
    category: 'automation',
    maxLevel: 20,
    baseCost: 320,
    costScale: 1.8,
    requires: [
      { id: 'coinBot', minLevel: 3 },
      { id: 'missShield', minLevel: 1 },
    ],
    nameDe: 'Würfel-Automat',
    nameEn: 'Dice Automaton',
    descDe: 'Würfelt parallel im Hintergrund mit wählbarer Risiko-Strategie.',
    descEn: 'Rolls dice in parallel with selectable risk strategy.',
    detailDe:
      'Zweiter paralleler Generator. Mit Strategie „Balance“ (W6 exakt = 2,58 bit) oder „Risiko“ (W20 exakt = 4,32 bit) treibt er die Risiko-Rate hoch.',
    detailEn:
      'Second parallel generator. On Balanced (d6 exact = 2.58 bit) or Greedy (d20 exact = 4.32 bit) it pushes your Risk Rate sky-high.',
  },
  {
    id: 'rateTuner',
    category: 'strategy',
    maxLevel: 10,
    baseCost: 650,
    costScale: 2.0,
    requires: [{ id: 'diceBot', minLevel: 2 }],
    nameDe: 'Rate-Tuner',
    nameEn: 'Rate Tuner',
    descDe: 'Parallel-Automatismus: Steuert Risiko-Rate & zündet Rate-Surge.',
    descEn: 'Parallel automation: tunes Risk Rate & triggers Rate Surge.',
    detailDe:
      'Schaltet die Bot-Taktik „Rate-Tuner“ frei und lädt bei ≥ 1,8 bit/Zug die Rate-Surge-Leiste auf – bei 100 % gibt es einen starken Zeit-Multiplikator!',
    detailEn:
      'Unlocks the Rate-Tuner bot strategy and charges Rate Surge at ≥ 1.8 bit/move for a powerful timed shard multiplier!',
  },
  {
    id: 'critChance',
    category: 'strategy',
    maxLevel: 10,
    baseCost: 750,
    costScale: 1.95,
    requires: [{ id: 'diceBot', minLevel: 2 }],
    nameDe: 'Kritischer Treffer',
    nameEn: 'Critical Hit',
    descDe: '+3 % Chance pro Stufe auf doppelte Shards & 2× Surge-Ladung.',
    descEn: '+3% chance per level for 2× Shards & 2× Surge charge.',
    detailDe:
      'Jeder Treffer hat eine Chance auf einen kritischen Durchbruch (2× Shards und doppelte Rate-Surge-Ladung).',
    detailEn:
      'Every hit has a chance for a critical breakthrough (2× Shards and double Rate Surge charge).',
  },
  {
    id: 'cardBot',
    category: 'automation',
    maxLevel: 20,
    baseCost: 1200,
    costScale: 1.85,
    requires: [
      { id: 'diceBot', minLevel: 3 },
      { id: 'rateTuner', minLevel: 1 },
    ],
    nameDe: 'Karten-Automat',
    nameEn: 'Card Automaton',
    descDe: 'Zieht parallel Karten im Hintergrund – höchstes Risiko-Potenzial.',
    descEn: 'Draws cards in parallel – highest risk-reward potential.',
    detailDe:
      'Dritter paralleler Generator. Ideal für späte Kombinationen aus Schild, Rate-Tuner und Prestige.',
    detailEn:
      'Third parallel generator. Ideal for late-game synergies with Shield, Rate Tuner, and Prestige.',
  },
  {
    id: 'offlineCap',
    category: 'strategy',
    maxLevel: 5,
    baseCost: 500,
    costScale: 2.2,
    requires: [{ id: 'rateTuner', minLevel: 1 }],
    nameDe: 'Offline-Resonanz',
    nameEn: 'Offline Resonance',
    descDe: '+10 % Offline-Ertragseffizienz pro Stufe (Basis 50 % bis 100 %).',
    descEn: '+10% offline earnings efficiency per level (base 50% up to 100%).',
    detailDe:
      'Erhöht den Anteil der Shards, den deine Automaten weiterproduzieren, während der Tab geschlossen ist (bis zu 8 Stunden).',
    detailEn:
      'Increases the share of shards your automatons keep generating while the tab is closed (up to 8 hours).',
  },
]

export interface MechanicPopupDef {
  id: string
  titleDe: string
  titleEn: string
  badgeDe: string
  badgeEn: string
  bodyDe: string
  bodyEn: string
  tipDe: string
  tipEn: string
}

export const MECHANIC_POPUPS: Record<string, MechanicPopupDef> = {
  welcome_idle: {
    id: 'welcome_idle',
    titleDe: 'Willkommen im Idle-Modus',
    titleEn: 'Welcome to Idle Mode',
    badgeDe: 'Neuer Modus',
    badgeEn: 'New Mode',
    bodyDe:
      'Du startest genau wie im Classic-Modus mit manuellem Spiel. Jeder Treffer erzeugt jetzt Odds-Shards – je riskanter dein Tipp (bit/Zug), desto höher die Belohnung. 100 %-Wetten bringen 0 Shards und senken deine Risiko-Rate!',
    bodyEn:
      'You start just like Classic mode with manual play. Every hit now generates Odds Shards—the riskier your bet (bit/move), the bigger the reward. 100% bets yield 0 Shards and dilute your Risk Rate!',
    tipDe: 'Tipp: Kaufe zuerst „Shard-Verstärker“, um die nächsten Mechaniken freizuschalten.',
    tipEn: 'Tip: Buy "Shard Amplifier" first to unlock the next mechanics.',
  },
  autoRestart: {
    id: 'autoRestart',
    titleDe: 'Breakpoint: Auto-Restart aktiv!',
    titleEn: 'Breakpoint: Auto-Restart Active!',
    badgeDe: 'Mechanik freigeschaltet',
    badgeEn: 'Mechanic Unlocked',
    bodyDe:
      'Ab sofort startet ein Run nach einem Miss automatisch neu. Damit ist der Weg frei für deinen ersten Hintergrund-Automaten!',
    bodyEn:
      'From now on, runs automatically restart after a miss. This clears the path for your first background automaton!',
    tipDe: 'Nächstes Ziel: Schalte den „Münz-Automat“ frei.',
    tipEn: 'Next goal: Unlock the "Coin Automaton".',
  },
  coinBot: {
    id: 'coinBot',
    titleDe: 'Erster Automat läuft!',
    titleEn: 'First Automaton Running!',
    badgeDe: 'Automation',
    badgeEn: 'Automation',
    bodyDe:
      'Dein Münz-Automat arbeitet jetzt selbstständig im Hintergrund – auch während du Würfel oder Karten spielst. Im Tab „Bots“ siehst du seine Live-Ergebnisse und kannst seine Taktik wählen.',
    bodyEn:
      'Your Coin Automaton now runs independently in the background—even while you play Dice or Cards. Check the "Bots" tab for live results and strategy controls.',
    tipDe: 'Bringe den Münz-Automaten auf Lv. 2, um das Fehltritt-Schild freizuschalten.',
    tipEn: 'Level up Coin Automaton to Lv. 2 to unlock the Miss Shield.',
  },
  missShield: {
    id: 'missShield',
    titleDe: 'Fehltritt-Schild einsatzbereit!',
    titleEn: 'Miss Shield Ready!',
    badgeDe: 'Strategie & Schutz',
    badgeEn: 'Strategy & Defense',
    bodyDe:
      'Das Schild fängt automatisch einen Miss ab, ohne dass deine kumulierte Wahrscheinlichkeit zurückgesetzt wird. Danach lädt es sich über seinen Cooldown wieder auf.',
    bodyEn:
      'The Shield automatically absorbs a miss without resetting your cumulative probability, then recharges over its cooldown.',
    tipDe: 'Mit aktivem Schild lohnen sich riskantere Bot-Strategien („Balance“ / „Risiko“).',
    tipEn: 'With an active Shield, riskier bot strategies ("Balanced" / "Greedy") pay off much more.',
  },
  rateTuner: {
    id: 'rateTuner',
    titleDe: 'Parallel-Automatismus: Rate-Tuner!',
    titleEn: 'Parallel Automation: Rate Tuner!',
    badgeDe: 'Rate-System',
    badgeEn: 'Rate System',
    bodyDe:
      'Der Rate-Tuner beobachtet deine Risiko-Rate (bit/Zug). Ab 1,8 bit/Zug lädt sich die Rate-Surge-Leiste auf und aktiviert einen starken Shard-Multiplikator. Bots können jetzt auf „Rate-Tuner“ gestellt werden!',
    bodyEn:
      'The Rate Tuner monitors your Risk Rate (bit/move). At ≥ 1.8 bit/move it charges Rate Surge for a strong shard multiplier. Bots can now use the "Rate-Tuner" strategy!',
    tipDe: 'Achte darauf, keine 100 %-Wetten einzustreuen, damit deine Rate hoch bleibt.',
    tipEn: 'Avoid 100% bets so your Risk Rate stays high.',
  },
  prestige: {
    id: 'prestige',
    titleDe: 'Paradox Reset (Prestige) verfügbar!',
    titleEn: 'Paradox Reset (Prestige) Available!',
    badgeDe: 'Late-Game',
    badgeEn: 'Late-Game',
    bodyDe:
      'Ab 2.500 Shards in einem Zyklus kannst du einen Paradox Reset auslösen. Du startest mit frischen Upgrades, behältst aber Paradox-Kerne für einen permanenten +35 %-Multiplikator pro Kern.',
    bodyEn:
      'From 2,500 Shards in a cycle you can trigger a Paradox Reset. Upgrades reset, but you keep Paradox Cores for a permanent +35% multiplier per core.',
    tipDe: 'Im Tab „Prestige“ siehst du, wie viele Kerne du beim nächsten Reset erhältst.',
    tipEn: 'Check the "Prestige" tab to see how many cores your next reset grants.',
  },
}

export interface BotConfig {
  enabled: boolean
  strategy: BotStrategy
  timerSec: number
  lastOutcome?: string
  lastHit?: boolean
  lastShards?: number
  totalRuns?: number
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
  autoRestartTimerLeft: number
  bestIdleProbability: number | null
  bestIdleRate: number
  upgrades: Record<IdleUpgradeId, number>
  bots: Record<GameId, BotConfig>
  shieldReady: boolean
  shieldCooldownLeft: number
  lastShieldSaveAt: number
  rateSurgeCharge: number // 0..1
  rateSurgeActiveLeft: number // seconds
  shardsPerSecond: number
  lastTickAt: number
  seenPopups: string[]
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
    autoRestartTimerLeft: 0,
    bestIdleProbability: null,
    bestIdleRate: 0,
    upgrades: {
      shardAmp: 0,
      consolation: 0,
      autoRestart: 0,
      restartSpeed: 0,
      missShield: 0,
      streakMomentum: 0,
      coinBot: 0,
      diceBot: 0,
      cardBot: 0,
      rateTuner: 0,
      critChance: 0,
      offlineCap: 0,
    },
    bots: {
      coin: { enabled: true, strategy: 'safe', timerSec: 0, totalRuns: 0 },
      dice: { enabled: true, strategy: 'balanced', timerSec: 0, totalRuns: 0 },
      card: { enabled: true, strategy: 'balanced', timerSec: 0, totalRuns: 0 },
    },
    shieldReady: false,
    shieldCooldownLeft: 0,
    lastShieldSaveAt: 0,
    rateSurgeCharge: 0,
    rateSurgeActiveLeft: 0,
    shardsPerSecond: 0,
    lastTickAt: nowMs,
    seenPopups: [],
  }
}

export function isUpgradeUnlocked(state: IdleState, def: IdleUpgradeDef): boolean {
  if (state.upgrades[def.id] > 0) return true
  return def.requires.every((req) => state.upgrades[req.id] >= req.minLevel)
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
    if (effectiveStrategy === 'safe') return 0.5
    if (effectiveStrategy === 'balanced') return 0.25
    return 0.125
  }
  if (game === 'dice') {
    if (effectiveStrategy === 'safe') return 0.5
    if (effectiveStrategy === 'balanced') return 1 / 6
    return 0.05
  }
  if (effectiveStrategy === 'safe') return 0.5
  if (effectiveStrategy === 'balanced') return 0.25
  return 1 / 13
}

export function getRateMultiplier(
  bitsPerMove: number,
  charm: CharmId,
  rateTunerLevel: number,
  surgeActive: boolean,
): number {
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

export function getAutoRestartDelaySec(restartSpeedLevel: number): number {
  return Math.max(0.1, 2.0 * Math.pow(0.72, restartSpeedLevel))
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
  critRoll = 1,
): { shardsGained: number; shielded: boolean; crit: boolean } {
  if (state.runEnded) {
    return { shardsGained: 0, shielded: false, crit: false }
  }

  const stepBits = stepProbability >= 1 ? 0 : -Math.log2(Math.max(stepProbability, 1e-12))

  if (hit) {
    state.currentProbability *= stepProbability
    state.currentHits += 1
    state.totalHits += 1

    const critProb = Math.min(0.3, state.upgrades.critChance * 0.03)
    const isCrit = critRoll < critProb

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

    if (state.upgrades.rateTuner > 0 && rateInfo.bitsPerMove >= 1.8 && state.rateSurgeActiveLeft <= 0) {
      const surgeStep = 0.08 * rateInfo.bitsPerMove * (isCrit ? 2 : 1)
      state.rateSurgeCharge = Math.min(1, state.rateSurgeCharge + surgeStep)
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
    const perHitStreakSlope = 0.12 + state.upgrades.streakMomentum * 0.06
    const streakBonus = 1 + Math.min(8, state.currentHits * perHitStreakSlope)
    const critMult = isCrit ? 2 : 1

    const gained = stepBits * 3 * ampMult * prestigeMult * charmShard * rateMult * streakBonus * critMult
    state.shards += gained
    state.totalShardsThisPrestige += gained
    state.lifetimeShards += gained
    state.currentStreakShards += gained
    return { shardsGained: gained, shielded: false, crit: isCrit }
  }

  if (state.upgrades.missShield > 0 && state.shieldReady) {
    state.shieldReady = false
    state.shieldCooldownLeft = getShieldCooldownSec(state.upgrades.missShield, charm)
    state.lastShieldSaveAt = Date.now()
    return { shardsGained: 0, shielded: true, crit: false }
  }

  state.runsCompleted += 1
  const consolationPct = Math.min(0.6, state.upgrades.consolation * 0.1)
  const consolationShards = state.currentStreakShards * consolationPct
  if (consolationShards > 0) {
    state.shards += consolationShards
    state.totalShardsThisPrestige += consolationShards
    state.lifetimeShards += consolationShards
  }

  state.runEnded = true
  state.autoRestartTimerLeft =
    state.upgrades.autoRestart > 0 ? getAutoRestartDelaySec(state.upgrades.restartSpeed) : 0
  return { shardsGained: consolationShards, shielded: false, crit: false }
}

export function performManualIdlePlay(
  prev: IdleState,
  stepProbability: number,
  hit: boolean,
  charm: CharmId,
): { nextState: IdleState; shardsGained: number; shielded: boolean; crit: boolean } {
  const next: IdleState = structuredClone(prev)
  const { shardsGained, shielded, crit } = applySingleStepToState(
    next,
    stepProbability,
    hit,
    charm,
    Math.random(),
  )
  next.lastTickAt = Date.now()
  return { nextState: next, shardsGained, shielded, crit }
}

export function restartIdleRun(prev: IdleState): IdleState {
  return {
    ...prev,
    currentProbability: 1,
    currentHits: 0,
    currentStreakShards: 0,
    runEnded: false,
    autoRestartTimerLeft: 0,
  }
}

export function buyIdleUpgrade(prev: IdleState, id: IdleUpgradeId): IdleState {
  const def = IDLE_UPGRADES.find((u) => u.id === id)
  if (!def || !isUpgradeUnlocked(prev, def)) return prev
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
  fresh.seenPopups = [...prev.seenPopups]
  return fresh
}

const MAX_SIM_STEPS_PER_BOT_TICK = 25

export function tickIdleState(
  prev: IdleState,
  deltaSeconds: number,
  charm: CharmId,
  rng: () => number,
): IdleState {
  if (deltaSeconds <= 0) return prev
  const next: IdleState = structuredClone(prev)

  if (next.upgrades.missShield > 0 && !next.shieldReady) {
    next.shieldCooldownLeft = Math.max(0, next.shieldCooldownLeft - deltaSeconds)
    if (next.shieldCooldownLeft <= 0) {
      next.shieldReady = true
    }
  }

  if (next.rateSurgeActiveLeft > 0) {
    next.rateSurgeActiveLeft = Math.max(0, next.rateSurgeActiveLeft - deltaSeconds)
  }

  // Auto-Restart countdown (scaled by restartSpeed)
  if (next.runEnded && next.upgrades.autoRestart > 0) {
    next.autoRestartTimerLeft = Math.max(0, next.autoRestartTimerLeft - deltaSeconds)
    if (next.autoRestartTimerLeft <= 0) {
      next.runEnded = false
      next.currentProbability = 1
      next.currentHits = 0
      next.currentStreakShards = 0
    }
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
        if (next.runEnded) {
          if (next.upgrades.autoRestart > 0 && next.autoRestartTimerLeft <= 0) {
            next.runEnded = false
            next.currentProbability = 1
            next.currentHits = 0
            next.currentStreakShards = 0
          } else {
            break
          }
        }
        const hit = rng() < stepProb
        const { shardsGained, shielded, crit } = applySingleStepToState(
          next,
          stepProb,
          hit,
          charm,
          rng(),
        )
        tickShards += shardsGained
        bot.totalRuns = (bot.totalRuns ?? 0) + 1
        bot.lastHit = hit || shielded
        bot.lastShards = shardsGained
        bot.lastOutcome = shielded
          ? 'Shield!'
          : hit
            ? crit
              ? `CRIT ${Math.round(stepProb * 100)}%`
              : `${Math.round(stepProb * 100)}% Hit`
            : 'Miss'
      }
    } else {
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
      bot.totalRuns = (bot.totalRuns ?? 0) + stepsDue
      bot.lastHit = true
      bot.lastShards = gained
      bot.lastOutcome = `Batch ×${stepsDue}`
      tickShards += gained
    }
  }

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
