import {
  ASCENT_CHALLENGES,
  ASCENT_PERKS,
  getActiveSynergies,
  type AscentPerkId,
  type ChallengeId,
  type CompanionId,
} from './companions'
import { calculateRunRate } from './engine'
import { ALL_IDLE_ACHIEVEMENTS } from './idleAchievements'
import type { CharmId, CoinSide, DiceSides } from './types'

export type BotStrategy = 'safe' | 'balanced' | 'greedy' | 'rate-tuner'
export type IdleEra = 'kitchen' | 'velvet' | 'gold' | 'cosmic'
export type TowerId = 'coin' | 'dice' | 'card' | 'roulette' | 'lotto' | 'oracle'

export type IdleUpgradeId =
  | 'shardAmp'
  | 'consolation'
  | 'unlockMultiFlip'
  | 'autoRestart'
  | 'karmaBoost'
  | 'unlockDice'
  | 'coinBot'
  | 'restartSpeed'
  | 'missShield'
  | 'streakMomentum'
  | 'unlockCard'
  | 'diceBot'
  | 'rateTuner'
  | 'critChance'
  | 'cardBot'
  | 'rouletteBot'
  | 'lottoBot'
  | 'oracleBot'
  | 'offlineCap'

export interface TowerDef {
  id: TowerId
  upgradeId: IdleUpgradeId
  era: IdleEra
  basePayout: number
  baseIntervalSec: number
  nameDe: string
  nameEn: string
  roleDe: string
  roleEn: string
}

export const TOWER_DEFS: TowerDef[] = [
  {
    id: 'coin',
    upgradeId: 'coinBot',
    era: 'kitchen',
    basePayout: 3,
    baseIntervalSec: 2.0,
    nameDe: 'Münz-Automat',
    nameEn: 'Coin Automaton',
    roleDe: 'Schnelle 50/50-Basis',
    roleEn: 'Fast 50/50 foundation',
  },
  {
    id: 'dice',
    upgradeId: 'diceBot',
    era: 'velvet',
    basePayout: 14,
    baseIntervalSec: 2.6,
    nameDe: 'Würfel-Automat',
    nameEn: 'Dice Automaton',
    roleDe: 'Hohe Risiko-Rate (W6/W20)',
    roleEn: 'High Risk Rate (d6/d20)',
  },
  {
    id: 'card',
    upgradeId: 'cardBot',
    era: 'velvet',
    basePayout: 85,
    baseIntervalSec: 3.2,
    nameDe: 'Karten-Mischer',
    nameEn: 'Card Shuffler',
    roleDe: '52er-Deck Jackpot-Motor',
    roleEn: '52-card jackpot engine',
  },
  {
    id: 'roulette',
    upgradeId: 'rouletteBot',
    era: 'gold',
    basePayout: 650,
    baseIntervalSec: 3.8,
    nameDe: 'Roulette-Kessel',
    nameEn: 'Roulette Wheel',
    roleDe: '1:37 Risiko & Surge-Motor',
    roleEn: '1:37 risk & Surge engine',
  },
  {
    id: 'lotto',
    upgradeId: 'lottoBot',
    era: 'gold',
    basePayout: 6200,
    baseIntervalSec: 4.5,
    nameDe: 'Lotto-Trommel',
    nameEn: 'Lotto Drum',
    roleDe: 'Seltene Mega-Auszahlungen',
    roleEn: 'Rare mega payouts',
  },
  {
    id: 'oracle',
    upgradeId: 'oracleBot',
    era: 'cosmic',
    basePayout: 75000,
    baseIntervalSec: 5.2,
    nameDe: 'Quanten-Orakel',
    nameEn: 'Quantum Oracle',
    roleDe: 'Kosmischer Endspiel-Generator',
    roleEn: 'Cosmic endgame generator',
  },
]

export const TOWER_UPGRADE_IDS: IdleUpgradeId[] = TOWER_DEFS.map((t) => t.upgradeId)

export type ShelfUpgradeIcon =
  | 'coin'
  | 'dice'
  | 'card'
  | 'roulette'
  | 'lotto'
  | 'oracle'
  | 'synergy'
  | 'bolt'

export interface ShelfUpgradeDef {
  id: string
  cost: number
  icon: ShelfUpgradeIcon
  kind: 'milestone' | 'synergy'
  targetTower?: TowerId
  nameDe: string
  nameEn: string
  descDe: string
  descEn: string
  isUnlocked: (state: IdleState) => boolean
}

export const SHELF_UPGRADES: ShelfUpgradeDef[] = [
  // Coin Milestones
  {
    id: 'coin_oil',
    cost: 2200,
    icon: 'coin',
    kind: 'milestone',
    targetTower: 'coin',
    nameDe: 'Geölte Münz-Rutsche',
    nameEn: 'Oiled Coin Chute',
    descDe: 'Münz-Automat produziert ×2 Shards.',
    descEn: 'Coin Automaton produces ×2 Shards.',
    isUnlocked: (s) => s.upgrades.coinBot >= 5,
  },
  {
    id: 'coin_turbo',
    cost: 65000,
    icon: 'coin',
    kind: 'milestone',
    targetTower: 'coin',
    nameDe: 'Messing-Münzpresse',
    nameEn: 'Brass Coin Press',
    descDe: 'Münz-Automat produziert erneut ×2 Shards.',
    descEn: 'Coin Automaton produces another ×2 Shards.',
    isUnlocked: (s) => s.upgrades.coinBot >= 15,
  },
  // Dice Milestones
  {
    id: 'dice_loaded',
    cost: 28000,
    icon: 'dice',
    kind: 'milestone',
    targetTower: 'dice',
    nameDe: 'Polierte Würfelkanten',
    nameEn: 'Polished Dice Edges',
    descDe: 'Würfel-Automat produziert ×2 Shards.',
    descEn: 'Dice Automaton produces ×2 Shards.',
    isUnlocked: (s) => s.upgrades.diceBot >= 5,
  },
  {
    id: 'dice_tower',
    cost: 900000,
    icon: 'dice',
    kind: 'milestone',
    targetTower: 'dice',
    nameDe: 'Samt-Würfelturm',
    nameEn: 'Velvet Dice Tower',
    descDe: 'Würfel-Automat produziert erneut ×2 Shards.',
    descEn: 'Dice Automaton produces another ×2 Shards.',
    isUnlocked: (s) => s.upgrades.diceBot >= 15,
  },
  // Card Milestones
  {
    id: 'card_gold_deck',
    cost: 320000,
    icon: 'card',
    kind: 'milestone',
    targetTower: 'card',
    nameDe: 'Goldrand-Kartendeck',
    nameEn: 'Gold-Trimmed Deck',
    descDe: 'Karten-Mischer produziert ×2 Shards.',
    descEn: 'Card Shuffler produces ×2 Shards.',
    isUnlocked: (s) => s.upgrades.cardBot >= 5,
  },
  {
    id: 'card_croupier',
    cost: 12000000,
    icon: 'card',
    kind: 'milestone',
    targetTower: 'card',
    nameDe: 'Meister-Croupier-Tisch',
    nameEn: 'Master Croupier Table',
    descDe: 'Karten-Mischer produziert erneut ×2 Shards.',
    descEn: 'Card Shuffler produces another ×2 Shards.',
    isUnlocked: (s) => s.upgrades.cardBot >= 15,
  },
  // Roulette Milestones
  {
    id: 'roulette_ivory',
    cost: 4500000,
    icon: 'roulette',
    kind: 'milestone',
    targetTower: 'roulette',
    nameDe: 'Elfenbein-Kugel',
    nameEn: 'Ivory Roulette Ball',
    descDe: 'Roulette-Kessel produziert ×2 Shards.',
    descEn: 'Roulette Wheel produces ×2 Shards.',
    isUnlocked: (s) => s.upgrades.rouletteBot >= 5,
  },
  {
    id: 'roulette_double_zero',
    cost: 160000000,
    icon: 'roulette',
    kind: 'milestone',
    targetTower: 'roulette',
    nameDe: 'Monaco-Kugellager',
    nameEn: 'Monaco Bearings',
    descDe: 'Roulette-Kessel produziert erneut ×2 Shards.',
    descEn: 'Roulette Wheel produces another ×2 Shards.',
    isUnlocked: (s) => s.upgrades.rouletteBot >= 15,
  },
  // Lotto Milestones
  {
    id: 'lotto_superzahl',
    cost: 80000000,
    icon: 'lotto',
    kind: 'milestone',
    targetTower: 'lotto',
    nameDe: 'Goldene Superzahl',
    nameEn: 'Golden Super Number',
    descDe: 'Lotto-Trommel produziert ×2 Shards.',
    descEn: 'Lotto Drum produces ×2 Shards.',
    isUnlocked: (s) => s.upgrades.lottoBot >= 5,
  },
  // Oracle Milestones
  {
    id: 'oracle_singularity',
    cost: 1500000000,
    icon: 'oracle',
    kind: 'milestone',
    targetTower: 'oracle',
    nameDe: 'Wahrscheinlichkeits-Linse',
    nameEn: 'Probability Lens',
    descDe: 'Quanten-Orakel produziert ×2 Shards.',
    descEn: 'Quantum Oracle produces ×2 Shards.',
    isUnlocked: (s) => s.upgrades.oracleBot >= 5,
  },
  // Cross-Tower Synergies (Cookie-Clicker Style!)
  {
    id: 'syn_coin_dice',
    cost: 8500,
    icon: 'synergy',
    kind: 'synergy',
    nameDe: 'Synergie: Münz-Kaskade',
    nameEn: 'Synergy: Coin Cascade',
    descDe: 'Jedes Level des Münz-Automaten gibt +4 % Shards für den Würfel-Automaten.',
    descEn: 'Every Coin Automaton level grants +4% Shards to the Dice Automaton.',
    isUnlocked: (s) => s.upgrades.coinBot >= 3 && s.upgrades.diceBot >= 1,
  },
  {
    id: 'syn_dice_card',
    cost: 110000,
    icon: 'synergy',
    kind: 'synergy',
    nameDe: 'Synergie: Salon-Taktik',
    nameEn: 'Synergy: Salon Tactics',
    descDe: 'Jedes Level des Würfel-Automaten gibt +4 % Shards für den Karten-Mischer.',
    descEn: 'Every Dice Automaton level grants +4% Shards to the Card Shuffler.',
    isUnlocked: (s) => s.upgrades.diceBot >= 3 && s.upgrades.cardBot >= 1,
  },
  {
    id: 'syn_roulette_all',
    cost: 1500000,
    icon: 'synergy',
    kind: 'synergy',
    nameDe: 'Synergie: Casino-Netzwerk',
    nameEn: 'Synergy: Casino Network',
    descDe: 'Jedes Level des Roulette-Kessels gibt +3 % Shards für alle Automaten.',
    descEn: 'Every Roulette Wheel level grants +3% Shards to all machines.',
    isUnlocked: (s) => s.upgrades.rouletteBot >= 2,
  },
  {
    id: 'syn_lotto_crit',
    cost: 25000000,
    icon: 'bolt',
    kind: 'synergy',
    nameDe: 'Synergie: Jackpot-Resonanz',
    nameEn: 'Synergy: Jackpot Resonance',
    descDe: 'Kritische Treffer geben ×2,5 statt ×2 Shards auf allen Tischen & Automaten.',
    descEn: 'Critical hits deal ×2.5 instead of ×2 Shards across all tables & machines.',
    isUnlocked: (s) => s.upgrades.lottoBot >= 2,
  },
  {
    id: 'syn_oracle_all',
    cost: 480000000,
    icon: 'synergy',
    kind: 'synergy',
    nameDe: 'Synergie: Quanten-Verschränkung',
    nameEn: 'Synergy: Quantum Entanglement',
    descDe: 'Jedes Level des Quanten-Orakels gibt +6 % Shards für ALLE Automaten & Tisch.',
    descEn: 'Every Quantum Oracle level grants +6% Shards to ALL machines & table.',
    isUnlocked: (s) => s.upgrades.oracleBot >= 2,
  },
]

export interface UpgradeRequirement {
  id: IdleUpgradeId
  minLevel: number
}

export interface IdleUpgradeDef {
  id: IdleUpgradeId
  stage: 0 | 1 | 2 | 3
  category: 'core' | 'unlock' | 'automation' | 'strategy'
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
  // STUFE 0: Broke Omi (Manuelle Basis – Start nur mit 1× Münze)
  {
    id: 'shardAmp',
    stage: 0,
    category: 'core',
    maxLevel: 50,
    baseCost: 10,
    costScale: 1.48,
    requires: [],
    nameDe: 'Shard-Verstärker',
    nameEn: 'Shard Amplifier',
    descDe: '+25 % Odds-Shards pro überwundenem Bit Risiko.',
    descEn: '+25% Odds Shards per bit of risk overcome.',
    detailDe:
      'Erhöht die Basis-Auszahlung jedes gewonnenen Wurfs. 100 %-Wetten geben weiterhin 0 Shards.',
    detailEn:
      'Boosts base payout of every winning move. 100% bets still yield 0 Shards.',
  },
  {
    id: 'consolation',
    stage: 0,
    category: 'core',
    maxLevel: 6,
    baseCost: 22,
    costScale: 1.85,
    requires: [{ id: 'shardAmp', minLevel: 1 }],
    nameDe: 'Trost-Entropie',
    nameEn: 'Consolation Entropy',
    descDe: 'Fehlversuche retten +15 % der Streak-Shards pro Stufe.',
    descEn: 'Missed runs salvage +15% of streak shards per level.',
    detailDe:
      'Auch wenn eine Serie platzt, rettet Omi bis zu 90 % der aufgebauten Streak-Shards – jeder Versuch lohnt sich.',
    detailEn:
      'Even when a streak busts, Omi salvages up to 90% of its shards—every attempt pays off.',
  },
  {
    id: 'unlockMultiFlip',
    stage: 0,
    category: 'unlock',
    maxLevel: 1,
    baseCost: 35,
    costScale: 1,
    requires: [{ id: 'shardAmp', minLevel: 1 }],
    nameDe: '2× & 3× Münz-Kombo',
    nameEn: '2× & 3× Coin Combo',
    descDe: 'Schaltet Mehrfach-Würfe (25 % / 12,5 %) für 2–3× höhere Rate frei.',
    descEn: 'Unlocks multi-flips (25% / 12.5%) for 2–3× higher Risk Rate.',
    detailDe:
      'Statt nur 1× (1,0 bit) kannst du jetzt 2× (2,0 bit) oder 3× (3,0 bit) in einem Zug wetten – massiver Schub für den Rate-Multiplikator!',
    detailEn:
      'Instead of 1× (1.0 bit), bet 2× (2.0 bit) or 3× (3.0 bit) in a single move—huge boost to your Rate Multiplier!',
  },
  // STUFE 1: Kleines Glück (Sofort-Flow, Karma & Würfel)
  {
    id: 'autoRestart',
    stage: 1,
    category: 'automation',
    maxLevel: 1,
    baseCost: 55,
    costScale: 1,
    requires: [
      { id: 'consolation', minLevel: 1 },
      { id: 'unlockMultiFlip', minLevel: 1 },
    ],
    nameDe: 'Sofort-Flow (1-Klick)',
    nameEn: 'Instant Flow (1-Click)',
    descDe: 'Kein Sperren nach Miss: 1 Klick startet sofort neuen Run + Wurf!',
    descEn: 'No lock on miss: 1 click immediately starts a fresh run + roll!',
    detailDe:
      'Entfernt den lästigen Neustart-Zwischenklick komplett. Nach einem Miss kannst du sofort ohne Unterbrechung weiterwerfen.',
    detailEn:
      'Removes the extra restart click completely. After a miss, your next click rolls immediately into a fresh run.',
  },
  {
    id: 'karmaBoost',
    stage: 1,
    category: 'core',
    maxLevel: 10,
    baseCost: 120,
    costScale: 2.15,
    requires: [{ id: 'autoRestart', minLevel: 1 }],
    nameDe: 'Omis Kaffeekränzchen',
    nameEn: "Omi's Tea Circle",
    descDe: 'Jede freigeschaltete Errungenschaft gibt +1,2 % Shards pro Stufe.',
    descEn: 'Each unlocked achievement grants +1.2% Shards per level.',
    detailDe:
      'Wandelt Omis gesammelte Erfolge (Karma) in einen ausgewogenen globalen Multiplikator um.',
    detailEn:
      "Converts Omi's unlocked achievements (Karma) into a balanced global multiplier.",
  },
  {
    id: 'unlockDice',
    stage: 1,
    category: 'unlock',
    maxLevel: 1,
    baseCost: 110,
    costScale: 1,
    requires: [{ id: 'autoRestart', minLevel: 1 }],
    nameDe: 'Würfel-Tisch freischalten',
    nameEn: 'Unlock Dice Table',
    descDe: 'Schaltet W4/W6/W20 am manuellen Tisch frei (hohe Risiko-Rate!).',
    descEn: 'Unlocks d4/d6/d20 on your manual table (high Risk Rate!).',
    detailDe:
      'Mit dem Würfel erreichst du 2,58 bit (W6) bis 4,32 bit (W20) pro Zug – ideal für den Sprung in Stufe 2.',
    detailEn:
      'Dice reach 2.58 bits (d6) up to 4.32 bits (d20) per move—ideal for jumping into Stage 2.',
  },
  // STUFE 2: Breakpoint – Maschinen-Rack & Turbo-Reset
  {
    id: 'coinBot',
    stage: 2,
    category: 'automation',
    maxLevel: 40,
    baseCost: 150,
    costScale: 1.55,
    requires: [{ id: 'unlockDice', minLevel: 1 }],
    nameDe: 'Münz-Automat',
    nameEn: 'Coin Automaton',
    descDe: 'Schaltet Maschine #1 im Rack ein (läuft völlig unabhängig!).',
    descEn: 'Powers on Machine #1 in the Rack (runs completely independently!).',
    detailDe:
      'Dein erster Hintergrund-Automat mit eigenem Pixel-Display. Nach einem Miss braucht er eine kurze Reset-Pause (mit Turbo-Reset beschleunigbar).',
    detailEn:
      'Your first background automaton with its own pixel display. After a miss it has a short reset cooldown (accelerated by Turbo Reset).',
  },
  {
    id: 'restartSpeed',
    stage: 2,
    category: 'automation',
    maxLevel: 10,
    baseCost: 190,
    costScale: 1.65,
    requires: [{ id: 'coinBot', minLevel: 1 }],
    nameDe: 'Maschinen-Turbo-Reset',
    nameEn: 'Machine Turbo Reset',
    descDe: 'Verkürzt die Reset-Pause aller Maschinen nach einem Miss (2,8s → 0,15s).',
    descEn: 'Cuts the reset cooldown of all machines after a miss (2.8s → 0.15s).',
    detailDe:
      'Jede Maschine im Rack pausiert nach einem Fehlversuch kurz zum Neustarten. Turbo-Reset beschleunigt diesen Prozess massiv für alle Automaten!',
    detailEn:
      'Every machine in the Rack pauses briefly to reset after a miss. Turbo Reset slashes this downtime for all automatons!',
  },
  {
    id: 'missShield',
    stage: 2,
    category: 'strategy',
    maxLevel: 10,
    baseCost: 220,
    costScale: 1.9,
    requires: [{ id: 'coinBot', minLevel: 2 }],
    nameDe: 'Fehltritt-Schild',
    nameEn: 'Miss Shield',
    descDe: 'Fängt 1× einen Miss am Haupttisch ab (Cooldown sinkt pro Stufe).',
    descEn: 'Absorbs 1 miss on your main table (shorter cooldown per level).',
    detailDe:
      'Schützt deine laufende Wahrscheinlichkeits-Serie auf dem Haupttisch vor einem einzelnen Fehlversuch.',
    detailEn:
      'Protects your active manual probability streak against a single miss.',
  },
  {
    id: 'streakMomentum',
    stage: 2,
    category: 'core',
    maxLevel: 10,
    baseCost: 260,
    costScale: 1.85,
    requires: [{ id: 'coinBot', minLevel: 2 }],
    nameDe: 'Streak-Resonanz',
    nameEn: 'Streak Resonance',
    descDe: '+6 % Extra-Shards pro Treffer in einer aktiven Serie.',
    descEn: '+6% extra Shards per hit in an active streak.',
    detailDe:
      'Belohnt lange Gewinnserien am Tisch und in den Automaten exponentiell stärker.',
    detailEn:
      'Rewards long winning streaks on both the table and automatons.',
  },
  {
    id: 'unlockCard',
    stage: 2,
    category: 'unlock',
    maxLevel: 1,
    baseCost: 420,
    costScale: 1,
    requires: [{ id: 'coinBot', minLevel: 2 }],
    nameDe: 'Karten-Tisch freischalten',
    nameEn: 'Unlock Card Table',
    descDe: 'Schaltet das 52-Karten-Deck am Haupttisch frei (bis 1:52!).',
    descEn: 'Unlocks the 52-card deck on your main table (up to 1:52!).',
    detailDe:
      'Höchstes Einzelzug-Risiko im Spiel (5,70 bit für eine exakte Karte) – ideal für Jackpot-Streaks.',
    detailEn:
      'Highest single-move risk in the game (5.70 bits for an exact card)—ideal for jackpot streaks.',
  },
  // STUFE 3: Parallel-Betrieb & Rate-Tuner
  {
    id: 'diceBot',
    stage: 3,
    category: 'automation',
    maxLevel: 40,
    baseCost: 2000,
    costScale: 1.58,
    requires: [
      { id: 'coinBot', minLevel: 3 },
      { id: 'missShield', minLevel: 1 },
    ],
    nameDe: 'Würfel-Automat',
    nameEn: 'Dice Automaton',
    descDe: 'Schaltet Maschine #2 im Rack ein – würfelt parallel im Hintergrund.',
    descEn: 'Powers on Machine #2 in the Rack—rolls dice in parallel.',
    detailDe:
      'Zweite eigenständige Maschine im Rack mit konfigurierbarer Risiko-Taktik (Sicher / Balance / Risiko).',
    detailEn:
      'Second independent machine in the Rack with configurable risk tactics.',
  },
  {
    id: 'rateTuner',
    stage: 3,
    category: 'strategy',
    maxLevel: 10,
    baseCost: 950,
    costScale: 2.0,
    requires: [{ id: 'diceBot', minLevel: 2 }],
    nameDe: 'Rate-Tuner',
    nameEn: 'Rate Tuner',
    descDe: 'Parallel-Automatismus: Lädt Rate-Surge bei ≥ 1,8 bit/Zug auf.',
    descEn: 'Parallel automation: charges Rate Surge at ≥ 1.8 bit/move.',
    detailDe:
      'Schaltet die Bot-Strategie „Rate-Tuner“ frei und zündet bei voller Ladung einen starken Zeit-Multiplikator für alle Maschinen.',
    detailEn:
      'Unlocks the Rate-Tuner bot strategy and triggers a strong timed multiplier for all machines.',
  },
  {
    id: 'critChance',
    stage: 3,
    category: 'strategy',
    maxLevel: 10,
    baseCost: 1100,
    costScale: 1.95,
    requires: [{ id: 'diceBot', minLevel: 2 }],
    nameDe: 'Kritischer Treffer',
    nameEn: 'Critical Hit',
    descDe: '+3 % Chance pro Stufe auf 2× Shards & 2× Surge-Ladung.',
    descEn: '+3% chance per level for 2× Shards & 2× Surge charge.',
    detailDe:
      'Jeder manuelle oder automatische Treffer kann kritisch einschlagen und den Ertrag verdoppeln.',
    detailEn:
      'Every manual or bot hit can critically strike for double Shards and double Surge charge.',
  },
  {
    id: 'cardBot',
    stage: 3,
    category: 'automation',
    maxLevel: 40,
    baseCost: 25000,
    costScale: 1.6,
    requires: [
      { id: 'unlockCard', minLevel: 1 },
      { id: 'diceBot', minLevel: 3 },
      { id: 'rateTuner', minLevel: 1 },
    ],
    nameDe: 'Karten-Automat',
    nameEn: 'Card Automaton',
    descDe: 'Schaltet Maschine #3 im Rack ein – höchstes Risiko-Potenzial.',
    descEn: 'Powers on Machine #3 in the Rack—highest risk-reward potential.',
    detailDe:
      'Komplettiert dein Basis-Rack und öffnet den Weg zum ersten Ascension-Reset und dem Roulette-Kessel.',
    detailEn:
      'Completes your starter Rack and opens the path toward Ascension and the Roulette Wheel.',
  },
  {
    id: 'rouletteBot',
    stage: 3,
    category: 'automation',
    maxLevel: 40,
    baseCost: 350000,
    costScale: 1.62,
    requires: [{ id: 'cardBot', minLevel: 2 }],
    nameDe: 'Roulette-Kessel',
    nameEn: 'Roulette Wheel',
    descDe: 'Schaltet Maschine #4 frei – 1:37 Risiko & starker Surge-Motor.',
    descEn: 'Powers on Machine #4—1:37 risk & strong Surge engine.',
    detailDe:
      'Der Samt-Salon-Klassiker im Rack. Hohe Risiko-Rate und starke Synergie mit früheren Automaten.',
    detailEn:
      'The Velvet Salon classic in your Rack. High Risk Rate and strong synergy with earlier machines.',
  },
  {
    id: 'lottoBot',
    stage: 3,
    category: 'automation',
    maxLevel: 40,
    baseCost: 6000000,
    costScale: 1.65,
    requires: [{ id: 'rouletteBot', minLevel: 2 }],
    nameDe: 'Lotto-Trommel',
    nameEn: 'Lotto Drum',
    descDe: 'Schaltet Maschine #5 frei – seltene, riesige Jackpot-Treffer.',
    descEn: 'Powers on Machine #5—rare, massive jackpot hits.',
    detailDe:
      'Die goldene Ziehungstrommel. Hoher Basis-Ertrag und schaltet die Jackpot-Resonanz (×2,5 Crits) frei.',
    detailEn:
      'The golden draw drum. High base payout and unlocks Jackpot Resonance (×2.5 Crits).',
  },
  {
    id: 'oracleBot',
    stage: 3,
    category: 'automation',
    maxLevel: 40,
    baseCost: 120000000,
    costScale: 1.68,
    requires: [{ id: 'lottoBot', minLevel: 2 }],
    nameDe: 'Quanten-Orakel',
    nameEn: 'Quantum Oracle',
    descDe: 'Schaltet Maschine #6 frei – kosmischer Endspiel-Generator.',
    descEn: 'Powers on Machine #6—cosmic endgame generator.',
    detailDe:
      'Krönung deiner Automaten-Leiter. Beugt die Wahrscheinlichkeit und verstärkt per Synergie das gesamte Imperium.',
    detailEn:
      'Crown jewel of your tower ladder. Bends probability and buffs your entire empire via synergy.',
  },
  {
    id: 'offlineCap',
    stage: 3,
    category: 'strategy',
    maxLevel: 5,
    baseCost: 850,
    costScale: 2.2,
    requires: [{ id: 'rateTuner', minLevel: 1 }],
    nameDe: 'Offline-Tresor',
    nameEn: 'Offline Vault',
    descDe: '+10 % Offline-Effizienz pro Stufe (Basis 50 % bis 100 %).',
    descEn: '+10% offline efficiency per level (base 50% up to 100%).',
    detailDe:
      'Deine Maschinen im Rack produzieren bis zu 8 Stunden weiter, während der Tab geschlossen ist.',
    detailEn:
      'Your Rack machines keep running for up to 8 hours while the tab is closed.',
  },
]

export interface BucketListItem {
  id: string
  era: IdleEra
  costShards: number
  trophyId?: TrophyId
  titleDe: string
  titleEn: string
  quoteDe: string
  quoteEn: string
}

export const BUCKET_LIST_ITEMS: BucketListItem[] = [
  {
    id: 'croissant',
    era: 'kitchen',
    costShards: 25,
    trophyId: 'croissant',
    titleDe: 'Warmes Butter-Croissant',
    titleEn: 'Warm Butter Croissant',
    quoteDe: '„Endlich mal kein trockenes Knäckebrot zum Tee!“',
    quoteEn: '"Finally no more dry crackers with my tea!"',
  },
  {
    id: 'gold_tooth',
    era: 'kitchen',
    costShards: 120,
    titleDe: 'Glänzender Goldzahn',
    titleEn: 'Shiny Gold Tooth',
    quoteDe: '„Wenn ich lache, blendet es die Nachbarn.“',
    quoteEn: '"My smile now blinds the neighbors."',
  },
  {
    id: 'first_class',
    era: 'velvet',
    costShards: 450,
    trophyId: 'ticket',
    titleDe: '1.-Klasse-Bahnticket',
    titleEn: 'First-Class Train Ticket',
    quoteDe: '„Sekt im Speisewagen – und ich bleibe sitzen!“',
    quoteEn: '"Champagne in the dining car—and I am not moving!"',
  },
  {
    id: 'cruise',
    era: 'velvet',
    costShards: 1600,
    titleDe: 'Mittelmeer-Kreuzfahrt',
    titleEn: 'Mediterranean Cruise',
    quoteDe: '„Der Kapitän spielt jetzt mit mir Würfel.“',
    quoteEn: '"Even the captain is rolling dice with me now."',
  },
  {
    id: 'penthouse',
    era: 'gold',
    costShards: 6000,
    trophyId: 'dollar',
    titleDe: 'Penthouse über den Wolken',
    titleEn: 'Skyline Penthouse',
    quoteDe: '„Das Finanzamt hat angeklopft – ich hab einfach das Haus gekauft.“',
    quoteEn: '"The tax office knocked—so I bought the whole building."',
  },
  {
    id: 'private_jet',
    era: 'gold',
    costShards: 25000,
    titleDe: 'Privatjet „Erna One“',
    titleEn: 'Private Jet "Erna One"',
    quoteDe: '„Paparazzi überall! Egal, wir fliegen zum Bäcker nach Paris.“',
    quoteEn: '"Paparazzi everywhere! Whatever, we are flying to Paris for bread."',
  },
  {
    id: 'yacht',
    era: 'gold',
    costShards: 60000,
    titleDe: 'Superyacht „Fortuna“',
    titleEn: 'Superyacht "Fortuna"',
    quoteDe: '„Auf dem Oberdeck steht jetzt mein goldener Würfeltisch.“',
    quoteEn: '"My golden dice table now sits right on the upper deck."',
  },
  {
    id: 'island',
    era: 'gold',
    costShards: 150000,
    titleDe: 'Tropische Privatinsel',
    titleEn: 'Private Tropical Island',
    quoteDe: '„Eigene Zeitzone, eigenes Wetter, eigenes Glück.“',
    quoteEn: '"Own time zone, own weather, own luck."',
  },
  {
    id: 'monaco',
    era: 'gold',
    costShards: 400000,
    trophyId: 'crown',
    titleDe: 'Monaco komplett kaufen',
    titleEn: 'Buy All of Monaco',
    quoteDe: '„Ein kleines Vorgärtchen mit eigenem Casino.“',
    quoteEn: '"A cozy little front yard with its own casino."',
  },
  {
    id: 'country',
    era: 'gold',
    costShards: 1e7,
    titleDe: 'Ein ganzes Land',
    titleEn: 'An Entire Country',
    quoteDe: '„Neue Nationalhymne: Das Klappern der Münzen!“',
    quoteEn: '"New national anthem: the clinking of coins!"',
  },
  {
    id: 'continent',
    era: 'cosmic',
    costShards: 5e9,
    titleDe: 'Ein ganzer Kontinent',
    titleEn: 'An Entire Continent',
    quoteDe: '„Langsam wird es eng auf dem Globus.“',
    quoteEn: '"The globe is starting to feel a bit cramped."',
  },
  {
    id: 'earth',
    era: 'cosmic',
    costShards: 1e12,
    trophyId: 'crystal',
    titleDe: 'Die komplette Erde',
    titleEn: 'Planet Earth',
    quoteDe: '„Jetzt gehört mir sogar die Statistik-Behörde!“',
    quoteEn: '"Now I even own the Department of Statistics!"',
  },
  {
    id: 'moon',
    era: 'cosmic',
    costShards: 1e15,
    titleDe: 'Mond als Vorgarten',
    titleEn: 'Moon as Front Yard',
    quoteDe: '„Wenig Schwerkraft – die Münze fliegt herrlich lange!“',
    quoteEn: '"Low gravity—the coin stays in the air forever!"',
  },
  {
    id: 'mars',
    era: 'cosmic',
    costShards: 1e18,
    titleDe: 'Mars-Luxus-Resort',
    titleEn: 'Mars Luxury Resort',
    quoteDe: '„Roter Sand, roter Teppich, 100 % Ruhe vor Nachbarn.“',
    quoteEn: '"Red sand, red carpet, 100% peace from neighbors."',
  },
  {
    id: 'solar_system',
    era: 'cosmic',
    costShards: 1e22,
    titleDe: 'Das Sonnensystem',
    titleEn: 'The Solar System',
    quoteDe: '„Saturns Ringe passen perfekt zu meinem Goldzahn.“',
    quoteEn: '"Saturn’s rings match my gold tooth wonderfully."',
  },
  {
    id: 'galaxy',
    era: 'cosmic',
    costShards: 1e27,
    titleDe: 'Die Milchstraße',
    titleEn: 'The Milky Way',
    quoteDe: '„Und was kaufen wir morgen? Vielleicht das Konzept von Zufall!“',
    quoteEn: '"And what shall we buy tomorrow? Maybe the concept of Chance itself!"',
  },
]

export type TrophyId = 'croissant' | 'ticket' | 'coin_gold' | 'dollar' | 'camera' | 'crown' | 'crystal'

export interface TrophyDef {
  id: TrophyId
  nameDe: string
  nameEn: string
  descDe: string
  descEn: string
}

export const TROPHY_DEFS: Record<TrophyId, TrophyDef> = {
  croissant: {
    id: 'croissant',
    nameDe: 'Goldenes Croissant',
    nameEn: 'Golden Croissant',
    descDe: 'Omis allererster Luxus-Meilenstein auf der Bucket List.',
    descEn: "Omi's very first luxury milestone on the Bucket List.",
  },
  ticket: {
    id: 'ticket',
    nameDe: '1.-Klasse-Stempel',
    nameEn: 'First-Class Stamp',
    descDe: 'Eintritt in Ära 2 („Kleines Glück“) – der Samt-Tisch ist eröffnet!',
    descEn: 'Entered Era 2 ("Small Fortune")—the Velvet Table is open!',
  },
  coin_gold: {
    id: 'coin_gold',
    nameDe: 'Glücks-Taler',
    nameEn: 'Lucky Sovereign',
    descDe: 'Erreicht durch eine 4er-Serie (≤ 1:16) am manuellen Tisch.',
    descEn: 'Earned by reaching a 4-hit streak (≤ 1:16) on the manual table.',
  },
  dollar: {
    id: 'dollar',
    nameDe: 'Finanzamt-Siegel ($)',
    nameEn: 'Tax Office Seal ($)',
    descDe: 'Trophäe aus der ersten Begegnung mit dem Finanzamt.',
    descEn: 'Trophy taken from your first encounter with the Tax Office.',
  },
  camera: {
    id: 'camera',
    nameDe: 'Paparazzi-Kamera',
    nameEn: 'Paparazzi Camera',
    descDe: 'Konfisziert beim Einstieg in den Privatjet „Erna One“.',
    descEn: 'Confiscated while boarding Private Jet "Erna One".',
  },
  crown: {
    id: 'crown',
    nameDe: 'Monaco-Krone',
    nameEn: 'Monaco Crown',
    descDe: 'Omi regiert jetzt ihr eigenes Fürstentum.',
    descEn: 'Omi now rules her own principality.',
  },
  crystal: {
    id: 'crystal',
    nameDe: 'Paradox-Kristall',
    nameEn: 'Paradox Crystal',
    descDe: 'Kosmische Trophäe – die Realität beugt sich Omis Glück.',
    descEn: "Cosmic trophy—reality bends to Omi's luck.",
  },
}

export interface IdleAchievementDef {
  id: string
  titleDe: string
  titleEn: string
  descDe: string
  descEn: string
}

export const IDLE_ACHIEVEMENTS: IdleAchievementDef[] = [
  {
    id: 'first_hit',
    titleDe: 'Erstes Kleingeld',
    titleEn: 'First Spare Change',
    descDe: 'Lande deinen ersten Treffer im Idle-Modus.',
    descEn: 'Land your first hit in Idle Mode.',
  },
  {
    id: 'wake_and_bake',
    titleDe: 'Rentner-Frühstück',
    titleEn: "Pensioner's Breakfast",
    descDe: 'Kaufe dein allererstes Upgrade.',
    descEn: 'Buy your very first upgrade.',
  },
  {
    id: 'omi_miscount',
    titleDe: 'Omi verzählt sich',
    titleEn: 'Omi Miscounted',
    descDe: 'Löse eine 100 %-Wette aus und kassiere stolze 0 Shards.',
    descEn: 'Place a 100% bet and collect a proud 0 Shards.',
  },
  {
    id: 'croissant_done',
    titleDe: 'Knuspriger Start',
    titleEn: 'Crispy Start',
    descDe: 'Hake das Warme Croissant auf Omis Bucket List ab.',
    descEn: 'Check off the Warm Croissant on Omi’s Bucket List.',
  },
  {
    id: 'streak_4',
    titleDe: 'Heißes Händchen',
    titleEn: 'Hot Hand',
    descDe: 'Erreiche 4 Treffer in Folge am manuellen Tisch.',
    descEn: 'Reach a 4-hit streak on the manual table.',
  },
  {
    id: 'high_rate_2',
    titleDe: 'Mut zur Lücke',
    titleEn: 'Bold Odds',
    descDe: 'Halte eine Risiko-Rate von ≥ 2,0 bit/Zug über mindestens 3 Treffer.',
    descEn: 'Hold a Risk Rate of ≥ 2.0 bit/move across at least 3 hits.',
  },
  {
    id: 'dice_unlocked',
    titleDe: 'Würfel-Fieber',
    titleEn: 'Dice Fever',
    descDe: 'Schalte den Würfel-Tisch im Idle-Modus frei.',
    descEn: 'Unlock the Dice Table in Idle Mode.',
  },
  {
    id: 'first_machine',
    titleDe: 'Die Maschine schnurrt',
    titleEn: 'Machine Online',
    descDe: 'Schalte deinen ersten Hintergrund-Automaten im Rack ein.',
    descEn: 'Power on your first background automaton in the Rack.',
  },
  {
    id: 'shards_1k',
    titleDe: 'Tausender-Omi',
    titleEn: 'Grand Grandma',
    descDe: 'Sammle insgesamt 1.000 Odds-Shards.',
    descEn: 'Earn 1,000 total Odds Shards.',
  },
  {
    id: 'tax_defeated',
    titleDe: 'Steuerfrei!',
    titleEn: 'Tax Exempt!',
    descDe: 'Überwinde die Finanzamt-Krise mit allen 3 Belegen.',
    descEn: 'Overcome the Tax Office crisis by completing all 3 proofs.',
  },
  {
    id: 'first_ascent',
    titleDe: 'Zurück auf Los (mit Stil)',
    titleEn: 'Back to Start (in Style)',
    descDe: 'Führe deinen ersten Paradox-Ascent durch.',
    descEn: 'Perform your first Paradox Ascent.',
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
    titleDe: 'Omi Erna sprengt die Statistik!',
    titleEn: 'Omi Erna Breaks the Odds!',
    badgeDe: 'Stufe 0 · Broke Omi',
    badgeEn: 'Stage 0 · Broke Omi',
    bodyDe:
      'Omi Erna war ihr ganzes Leben lang pleite – jetzt will sie ihre Bucket List abarbeiten! Du startest ganz klassisch mit der Münze. Jeder Treffer bringt Odds-Shards (je riskanter, desto mehr). 100 %-Wetten geben 0 Shards und senken deine Risiko-Rate!',
    bodyEn:
      'Omi Erna has been broke her whole life—now she wants to conquer her Bucket List! Start with the Coin. Every hit earns Odds Shards (higher risk = more Shards). 100% bets yield 0 Shards and dilute your Risk Rate!',
    tipDe: 'Starte mit ein paar Münzwürfen und kaufe rechts „Shard-Verstärker“.',
    tipEn: 'Flip the coin a few times and buy "Shard Amplifier" on the right.',
  },
  autoRestart: {
    id: 'autoRestart',
    titleDe: 'Stufe 1: Sofort-Flow aktiv!',
    titleEn: 'Stage 1: Instant Flow Active!',
    badgeDe: 'Stufe 1 · Kleines Glück',
    badgeEn: 'Stage 1 · Small Fortune',
    bodyDe:
      'Dein Spieltisch sperrt nach einem Miss nicht mehr! Ein einziger Klick auf „Münze werfen“ oder „Würfeln“ startet sofort den neuen Run – doppeltes Spieltempo. Jetzt kannst du den Würfel-Tisch und Omis Kaffeekränzchen freischalten!',
    bodyEn:
      'Your table no longer locks on a miss! A single click immediately starts a fresh run and rolls—double the pace. You can now unlock the Dice Table and Omi’s Tea Circle!',
    tipDe: 'Schalte den Würfel-Tisch frei, um viel höhere bit/Zug-Raten zu erzielen.',
    tipEn: 'Unlock the Dice Table to reach much higher bit/move rates.',
  },
  coinBot: {
    id: 'coinBot',
    titleDe: 'Stufe 2: Das Maschinen-Rack erwacht!',
    titleEn: 'Stage 2: The Machine Rack Awakens!',
    badgeDe: 'Breakpoint · Automation',
    badgeEn: 'Breakpoint · Automation',
    bodyDe:
      'Dein Münz-Automat läuft jetzt in einem eigenen Pixel-Art-Display unter deinem Tisch! Dein manueller Spieltisch bleibt zu 100 % frei – kein Bot sperrt dich mehr.',
    bodyEn:
      'Your Coin Automaton now runs in its own pixel-art display beneath your table! Your manual table stays 100% free—no bot ever blocks you.',
    tipDe: 'Bringe den Münz-Automaten auf Lv. 2 für Fehltritt-Schild & Streak-Resonanz.',
    tipEn: 'Level Coin Automaton to Lv. 2 for Miss Shield & Streak Resonance.',
  },
  rateTuner: {
    id: 'rateTuner',
    titleDe: 'Stufe 3: Rate-Tuner & Rate-Surge!',
    titleEn: 'Stage 3: Rate Tuner & Rate Surge!',
    badgeDe: 'Parallel-Automatismus',
    badgeEn: 'Parallel Automation',
    bodyDe:
      'Sobald deine Risiko-Rate bei ≥ 1,8 bit/Zug liegt, lädt sich die Rate-Surge-Leiste auf und gibt allen Maschinen einen fetten Zeit-Multiplikator!',
    bodyEn:
      'Whenever your Risk Rate is ≥ 1.8 bit/move, Rate Surge charges up and boosts all machines with a huge timed multiplier!',
    tipDe: 'Stelle deine Automaten in der Werkstatt direkt auf „Tuner“ für automatische Optimierung.',
    tipEn: 'Set your machines directly to "Tuner" in the Workshop for automatic optimization.',
  },
  tax_crisis_start: {
    id: 'tax_crisis_start',
    titleDe: 'Krise: Das Finanzamt klopft an!',
    titleEn: 'Crisis: The Tax Office Knocks!',
    badgeDe: 'Aktive Krise · -30 % Steuer',
    badgeEn: 'Active Crisis · -30% Tax',
    bodyDe:
      'Omi Ernas plötzlicher Wohlstand ist aufgefallen! Ab sofort zieht das Finanzamt 30 % Glücks-Steuer ab. Überwinde die Prüfung durch 3 Risiko-Beweise am Haupttisch (≤ 25 %-Treffer, Rate ≥ 2,0 über 2 Hits, ≤ 17 %-Treffer) – jeder Beweis senkt die Steuer um 10 %!',
    bodyEn:
      'Omi Erna’s sudden wealth drew attention! The Tax Office now takes a 30% Luck Tax. Defeat the audit with 3 risk proofs on the manual table (≤25% hit, Rate ≥2.0 for 2 hits, ≤17% hit)—each proof cuts the tax by 10%!',
    tipDe: 'Tipp: Nutze 2×/3× Münzwurf oder W4/W6 am manuellen Tisch, um die Belege zu knacken.',
    tipEn: 'Tip: Use 2×/3× Coin Flips or d4/d6 on the manual table to crack the proofs.',
  },
  tax_crisis_won: {
    id: 'tax_crisis_won',
    titleDe: 'Finanzamt überwunden!',
    titleEn: 'Tax Office Defeated!',
    badgeDe: 'Krise besiegt · Trophäe erhalten',
    badgeEn: 'Crisis Cleared · Trophy Earned',
    bodyDe:
      'Alle 3 Belege sitzen! Der Prüfer schlägt die Akte zu und Omi behält das goldene $-Siegel als Trophäe im Ruhmregal. Du erhältst dauerhaft +15 % steuerfreie Shards – und nach deinem 1. Ascent steht Finanzbeamter Müller als Begleiter bereit!',
    bodyEn:
      'All 3 proofs passed! The auditor closes the file and Omi places the Golden $ Seal on her Trophy Shelf. You gain a permanent +15% tax-free Shard boost—and after Ascent 1, Auditor Müller becomes available as a Companion!',
    tipDe: 'Schau links ins Ruhmregal: Das goldene $-Zeichen liegt jetzt im Schrank!',
    tipEn: 'Check the Trophy Shelf on the left: the Golden $ Seal is now displayed!',
  },
  ascent_1_companions: {
    id: 'ascent_1_companions',
    titleDe: '„Allein schaff ich das nicht nochmal!“',
    titleEn: '"I Can’t Do This Alone Again!"',
    badgeDe: 'Ascent 1 · Begleiter-Gilde',
    badgeEn: 'Ascent 1 · Companion Guild',
    bodyDe:
      'Nach dem 1. Ascent ruft Omi Erna Verstärkung! Dein 1. Begleiter-Slot ist jetzt offen und Nachbar Herbert steht bereit. Im Tab „Team“ kannst du 12 Begleiter freischalten – und im Tab „Ascent“ den 2. Slot für Synergien (wie Kater Schnurri + Finanzbeamter Müller für 100 %-Wetten!) kaufen.',
    bodyEn:
      'After Ascent 1, Omi calls in backup! Your 1st Companion Slot is open with Neighbor Herbert ready. Unlock 12 Companions in the "Team" tab—and buy the 2nd Slot in "Ascent" to unleash Synergies (like Whiskers + Auditor Müller for 100% bets!).',
    tipDe: 'Schau rechts im Tab „Team“ vorbei, um deinen ersten Begleiter auszurüsten!',
    tipEn: 'Open the "Team" tab on the right to equip your first Companion!',
  },
  paparazzi_crisis_start: {
    id: 'paparazzi_crisis_start',
    titleDe: 'Krise: Paparazzi-Belagerung!',
    titleEn: 'Crisis: Paparazzi Siege!',
    badgeDe: 'Aktive Krise · -35 % Risiko-Rate',
    badgeEn: 'Active Crisis · -35% Risk Rate',
    bodyDe:
      'Omi ist zu berühmt geworden! Überall blitzen Kameras und drücken deinen Risiko-Rate-Multiplikator um -35 %. Überwinde den Skandal mit 3 Beweisen (3er-Serie, Run ≤ 1 % / 1:100, Rate-Surge zünden) oder engagiere VIP-Bodyguards!',
    bodyEn:
      'Omi became too famous! Flashing cameras cut your Risk Rate multiplier by -35%. Beat the scandal with 3 proofs (3-hit streak, run ≤1% / 1:100, trigger Rate Surge) or hire VIP Bodyguards!',
    tipDe: 'Belohnung: Paparazzi-Kamera fürs Ruhmregal + dauerhaft +20 % Risiko-Rate!',
    tipEn: 'Reward: Paparazzi Camera for your Trophy Shelf + permanent +20% Risk Rate!',
  },
  paparazzi_crisis_won: {
    id: 'paparazzi_crisis_won',
    titleDe: 'Paparazzi ausgetrickst!',
    titleEn: 'Paparazzi Outsmarted!',
    badgeDe: 'Krise besiegt · Kamera-Trophäe',
    badgeEn: 'Crisis Cleared · Camera Trophy',
    bodyDe:
      'Omi hat den Fotografen einfach die Kamera abgekauft! Die Paparazzi-Kamera glänzt jetzt im Ruhmregal und dein Risiko-Rate-Multiplikator steigt dauerhaft um +20 %!',
    bodyEn:
      'Omi simply bought the photographers’ camera! The Paparazzi Camera now shines on your Trophy Shelf and your Risk Rate multiplier permanently rises by +20%!',
    tipDe: 'Alle Krisen-Trophäen bleiben auch über Ascents hinweg im Ruhmregal.',
    tipEn: 'All crisis trophies stay on your Trophy Shelf across Ascents.',
  },
  prestige: {
    id: 'prestige',
    titleDe: 'Ascension bereit: Omi dreht die Zeit zurück!',
    titleEn: 'Ascension Ready: Omi Rewinds Time!',
    badgeDe: 'Ascent-Mode',
    badgeEn: 'Ascent Mode',
    bodyDe:
      'Du kannst jetzt einen Paradox-Ascent auslösen! Deine Shards und normalen Upgrades starten neu, aber du behältst Paradox-Kerne (+35 %/Kern), Errungenschaften und dein Ruhmregal.',
    bodyEn:
      'You can now trigger a Paradox Ascent! Shards and normal upgrades reset, but you keep Paradox Cores (+35%/core), Achievements, and your Trophy Shelf.',
    tipDe: 'Prüfe im Tab „Ascent“, wie viele Paradox-Kerne du beim Reset erhältst.',
    tipEn: 'Check the "Ascent" tab to see how many Paradox Cores you earn.',
  },
}

export interface ManualRunState {
  probability: number
  hits: number
  streakShards: number
  runEnded: boolean
  autoRestartTimerLeft: number
  lastCalc: {
    baseBits: number
    rateMult: number
    streakMult: number
    totalShards: number
    crit: boolean
    shielded: boolean
    hit: boolean
    label: string
  } | null
}

export interface BotMachineState {
  enabled: boolean
  strategy: BotStrategy
  timerSec: number
  resetCooldownLeft: number
  currentProbability: number
  currentHits: number
  lastOutcome: string
  lastFace: string
  lastHit: boolean
  lastShards: number
  lastPulseAt: number
  totalRuns: number
}

export interface TaxCrisisState {
  active: boolean
  defeated: boolean
  proofs: [boolean, boolean, boolean] // [<=25% hit, >=2.0 bit/move with >=2 hits, <=17% hit]
}

export interface IdleState {
  shards: number
  totalShardsThisPrestige: number
  lifetimeShards: number
  paradoxCores: number
  lifetimeCoresClaimed: number
  ascentsCount: number
  activeChallengeId: ChallengeId | null
  completedChallenges: ChallengeId[]
  runsCompleted: number
  totalHits: number
  bestIdleProbability: number | null
  bestIdleRate: number
  manual: ManualRunState
  upgrades: Record<IdleUpgradeId, number>
  purchasedShelfUpgrades: string[]
  bots: Record<TowerId, BotMachineState>
  taxCrisis: TaxCrisisState
  everDefeatedTax: boolean
  paparazziCrisis: TaxCrisisState
  everDefeatedPaparazzi: boolean
  ascentPerks: Record<AscentPerkId, boolean>
  equippedCompanions: CompanionId[]
  heat: number // 0..100 (Verdachts-Pegel from Schnurri)
  auditPenaltyLeft: number // seconds of -50% penalty when Heat hits 100
  checkedBucketIds: string[]
  unlockedTrophies: TrophyId[]
  unlockedAchievements: string[]
  shieldReady: boolean
  shieldCooldownLeft: number
  rateSurgeCharge: number
  rateSurgeActiveLeft: number
  shardsPerSecond: number
  lastTickAt: number
  seenPopups: string[]
}

function createBotMachine(strategy: BotStrategy): BotMachineState {
  return {
    enabled: true,
    strategy,
    timerSec: 0,
    resetCooldownLeft: 0,
    currentProbability: 1,
    currentHits: 0,
    lastOutcome: '',
    lastFace: '',
    lastHit: true,
    lastShards: 0,
    lastPulseAt: 0,
    totalRuns: 0,
  }
}

export function createInitialIdleState(nowMs = Date.now()): IdleState {
  return {
    shards: 0,
    totalShardsThisPrestige: 0,
    lifetimeShards: 0,
    paradoxCores: 0,
    lifetimeCoresClaimed: 0,
    ascentsCount: 0,
    activeChallengeId: null,
    completedChallenges: [],
    runsCompleted: 0,
    totalHits: 0,
    bestIdleProbability: null,
    bestIdleRate: 0,
    manual: {
      probability: 1,
      hits: 0,
      streakShards: 0,
      runEnded: false,
      autoRestartTimerLeft: 0,
      lastCalc: null,
    },
    upgrades: {
      shardAmp: 0,
      consolation: 0,
      unlockMultiFlip: 0,
      autoRestart: 0,
      restartSpeed: 0,
      karmaBoost: 0,
      unlockDice: 0,
      coinBot: 0,
      missShield: 0,
      streakMomentum: 0,
      unlockCard: 0,
      diceBot: 0,
      rateTuner: 0,
      critChance: 0,
      cardBot: 0,
      rouletteBot: 0,
      lottoBot: 0,
      oracleBot: 0,
      offlineCap: 0,
    },
    purchasedShelfUpgrades: [],
    bots: {
      coin: createBotMachine('safe'),
      dice: createBotMachine('balanced'),
      card: createBotMachine('balanced'),
      roulette: createBotMachine('balanced'),
      lotto: createBotMachine('balanced'),
      oracle: createBotMachine('greedy'),
    },
    taxCrisis: {
      active: false,
      defeated: false,
      proofs: [false, false, false],
    },
    everDefeatedTax: false,
    paparazziCrisis: {
      active: false,
      defeated: false,
      proofs: [false, false, false],
    },
    everDefeatedPaparazzi: false,
    ascentPerks: {
      slot_2: false,
      quantum_coin: false,
      headstart_bot: false,
      instant_flow_keep: false,
      aura_amplifier: false,
      offline_mastery: false,
      shield_battery: false,
      dice_headstart: false,
      core_magnet: false,
      slot_3: false,
    },
    equippedCompanions: [],
    heat: 0,
    auditPenaltyLeft: 0,
    checkedBucketIds: [],
    unlockedTrophies: [],
    unlockedAchievements: [],
    shieldReady: false,
    shieldCooldownLeft: 0,
    rateSurgeCharge: 0,
    rateSurgeActiveLeft: 0,
    shardsPerSecond: 0,
    lastTickAt: nowMs,
    seenPopups: [],
  }
}

export function getCurrentEra(state: IdleState): IdleEra {
  if (state.ascentsCount >= 2 || state.checkedBucketIds.includes('earth')) return 'cosmic'
  if (
    state.ascentsCount >= 1 ||
    state.checkedBucketIds.includes('penthouse') ||
    state.checkedBucketIds.includes('private_jet')
  ) {
    return 'gold'
  }
  if (
    state.checkedBucketIds.includes('first_class') ||
    state.upgrades.coinBot > 0
  ) {
    return 'velvet'
  }
  return 'kitchen'
}

export function isUpgradeUnlocked(state: IdleState, def: IdleUpgradeDef): boolean {
  // Challenge "minimalist": only Coin & Dice Automatons allowed
  if (
    state.activeChallengeId === 'minimalist' &&
    (def.id === 'cardBot' ||
      def.id === 'rouletteBot' ||
      def.id === 'lottoBot' ||
      def.id === 'oracleBot')
  ) {
    return false
  }
  if (state.upgrades[def.id] > 0) return true
  return def.requires.every((req) => state.upgrades[req.id] >= req.minLevel)
}

export function getUpgradeCost(def: IdleUpgradeDef, currentLevel: number): number {
  if (currentLevel >= def.maxLevel) return Infinity
  return Math.floor(def.baseCost * Math.pow(def.costScale, currentLevel))
}

export function getAutoRestartDelaySec(restartSpeedLevel: number): number {
  return Math.max(0.15, 2.8 * Math.pow(0.74, restartSpeedLevel))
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

export function getMaxCompanionSlots(state: IdleState): number {
  if (state.ascentsCount < 1) return 0
  let slots = 1
  if (state.ascentPerks.slot_2) slots += 1
  if (state.ascentPerks.slot_3) slots += 1
  return slots
}

export function isCompanionUnlocked(state: IdleState, id: CompanionId): boolean {
  if (state.ascentsCount < 1) return false
  switch (id) {
    case 'herbert':
      return state.ascentsCount >= 1
    case 'schnurri':
      return state.unlockedAchievements.includes('omi_miscount')
    case 'mueller':
      return state.everDefeatedTax || state.taxCrisis.defeated
    case 'walter':
      return state.upgrades.coinBot >= 5
    case 'lena':
      return state.upgrades.coinBot >= 1 && state.upgrades.diceBot >= 1
    case 'kevin':
      return state.bestIdleRate >= 2.0
    case 'gisela':
      return state.upgrades.missShield >= 2
    case 'paolo':
      return state.runsCompleted >= 25
    case 'felix':
      return state.upgrades.unlockCard >= 1
    case 'chronos':
      return state.ascentsCount >= 2
    case 'nova':
      return state.ascentsCount >= 2 && state.upgrades.rateTuner >= 1
    case 'fortuna':
      return state.ascentsCount >= 2 && state.unlockedAchievements.length >= 8
  }
}

export function toggleEquipCompanion(prev: IdleState, id: CompanionId): IdleState {
  if (prev.auditPenaltyLeft > 0) return prev // Anti slot-swapping exploit during Audit!
  if (!isCompanionUnlocked(prev, id)) return prev
  const maxSlots = getMaxCompanionSlots(prev)
  if (maxSlots <= 0) return prev

  const next: IdleState = structuredClone(prev)
  if (next.equippedCompanions.includes(id)) {
    next.equippedCompanions = next.equippedCompanions.filter((c) => c !== id)
    return next
  }
  if (next.equippedCompanions.length >= maxSlots) {
    next.equippedCompanions = [...next.equippedCompanions.slice(1), id]
  } else {
    next.equippedCompanions.push(id)
  }
  return next
}

export function buyAscentPerk(prev: IdleState, perkId: AscentPerkId): IdleState {
  const def = ASCENT_PERKS.find((p) => p.id === perkId)
  if (!def || prev.ascentPerks[perkId]) return prev
  if (def.requires && !prev.ascentPerks[def.requires]) return prev
  if (prev.paradoxCores < def.costCores) return prev

  const next: IdleState = structuredClone(prev)
  next.paradoxCores -= def.costCores
  next.ascentPerks[perkId] = true
  if (perkId === 'quantum_coin' && next.upgrades.unlockMultiFlip === 0) {
    next.upgrades.unlockMultiFlip = 1
  }
  if (perkId === 'headstart_bot' && next.upgrades.coinBot === 0) {
    next.upgrades.coinBot = 1
  }
  if (perkId === 'instant_flow_keep' && next.upgrades.autoRestart === 0) {
    next.upgrades.autoRestart = 1
  }
  if (perkId === 'dice_headstart' && next.upgrades.unlockDice === 0) {
    next.upgrades.unlockDice = 1
  }
  return next
}

export function getTaxCrisisMultiplier(state: IdleState): number {
  if (state.activeChallengeId === 'tax_gauntlet') return 0.65
  if (state.taxCrisis.defeated) return 1.15
  if (!state.taxCrisis.active) return 1
  const remaining = state.taxCrisis.proofs.filter((done) => !done).length
  const penaltyPerProof = state.equippedCompanions.includes('mueller') ? 0.05 : 0.1
  return Math.max(0.7, 1 - remaining * penaltyPerProof)
}

export function getPaparazziRateMultiplier(state: IdleState): number {
  if (state.paparazziCrisis.defeated) return 1.2
  if (!state.paparazziCrisis.active) return 1
  const remaining = state.paparazziCrisis.proofs.filter((done) => !done).length
  // 3 remaining = 0.65 (-35%), 2 = 0.77, 1 = 0.88
  return Math.max(0.65, 1 - remaining * 0.116)
}

export function getKarmaMultiplier(state: IdleState): number {
  if (state.upgrades.karmaBoost <= 0) return 1
  // Balanced +1.2% per achievement per level (prevents early-game runaway scaling)
  const base = 1 + state.unlockedAchievements.length * 0.012 * state.upgrades.karmaBoost
  return state.equippedCompanions.includes('fortuna') ? 1 + (base - 1) * 2 : base
}

/**
 * Option A: Permanent Table Odds Aura!
 * Lowering your cumulative manual probability (P) scales ALL 6 machines + manual plays
 * for as long as you hold the run (parked or pushing with Miss Shield).
 */
export function getOddsAuraMultiplier(state: IdleState): number {
  const p = state.manual.probability
  if (p >= 0.999) return 1
  const bits = -Math.log2(Math.max(p, 1e-12))
  const completed = state.completedChallenges ?? []
  const strength =
    1 +
    (state.ascentPerks.aura_amplifier ? 0.25 : 0) +
    (completed.includes('no_shield') ? 0.2 : 0)
  const cap = completed.includes('high_risk_only') ? 6.5 : 5.0
  return Math.min(cap, 1 + 0.18 * Math.pow(bits, 0.85) * strength)
}

export function getBotIntervalSec(
  game: TowerId,
  level: number,
  charm: CharmId,
  equippedCompanions: CompanionId[] = [],
): number {
  if (level <= 0) return Infinity
  const def = TOWER_DEFS.find((t) => t.id === game)
  const base = def ? def.baseIntervalSec : 2.5
  let speedBonus = getCharmBonus(charm).speedMult
  if (equippedCompanions.includes('walter')) speedBonus *= 1.3
  const synergies = getActiveSynergies(equippedCompanions)
  if (synergies.some((s) => s.id === 'overdrive')) speedBonus *= 1.25
  return Math.max(0.08, base / (Math.pow(1.13, level - 1) * speedBonus))
}

export function getStrategyStepProbability(
  game: TowerId,
  strategy: BotStrategy,
  rateSurgeActive: boolean,
): number {
  const effective = strategy === 'rate-tuner' ? (rateSurgeActive ? 'greedy' : 'balanced') : strategy
  if (game === 'coin') {
    if (effective === 'safe') return 0.5
    if (effective === 'balanced') return 0.25
    return 0.125
  }
  if (game === 'dice') {
    if (effective === 'safe') return 0.5
    if (effective === 'balanced') return 1 / 6
    return 0.05
  }
  if (game === 'card') {
    if (effective === 'safe') return 0.5
    if (effective === 'balanced') return 0.25
    return 1 / 13
  }
  if (game === 'roulette') {
    if (effective === 'safe') return 18 / 37
    if (effective === 'balanced') return 6 / 37
    return 1 / 37
  }
  if (game === 'lotto') {
    if (effective === 'safe') return 1 / 3
    if (effective === 'balanced') return 1 / 10
    return 1 / 50
  }
  // oracle
  if (effective === 'safe') return 0.25
  if (effective === 'balanced') return 0.08
  return 0.01
}

export function getTowerMilestoneAndSynergyMult(state: IdleState, towerId: TowerId): number {
  const owned = state.purchasedShelfUpgrades ?? []
  let mult = 1
  // Tower-specific milestones (×2 each)
  if (towerId === 'coin') {
    if (owned.includes('coin_oil')) mult *= 2
    if (owned.includes('coin_turbo')) mult *= 2
  } else if (towerId === 'dice') {
    if (owned.includes('dice_loaded')) mult *= 2
    if (owned.includes('dice_tower')) mult *= 2
    if (owned.includes('syn_coin_dice')) mult *= 1 + state.upgrades.coinBot * 0.04
  } else if (towerId === 'card') {
    if (owned.includes('card_gold_deck')) mult *= 2
    if (owned.includes('card_croupier')) mult *= 2
    if (owned.includes('syn_dice_card')) mult *= 1 + state.upgrades.diceBot * 0.04
  } else if (towerId === 'roulette') {
    if (owned.includes('roulette_ivory')) mult *= 2
    if (owned.includes('roulette_double_zero')) mult *= 2
  } else if (towerId === 'lotto') {
    if (owned.includes('lotto_superzahl')) mult *= 2
  } else if (towerId === 'oracle') {
    if (owned.includes('oracle_singularity')) mult *= 2
  }
  // Global cross-tower synergies
  if (owned.includes('syn_roulette_all')) mult *= 1 + state.upgrades.rouletteBot * 0.03
  if (owned.includes('syn_oracle_all')) mult *= 1 + state.upgrades.oracleBot * 0.06
  return mult
}

export function getGlobalShelfSynergyMult(state: IdleState): number {
  const owned = state.purchasedShelfUpgrades ?? []
  let mult = 1
  if (owned.includes('syn_oracle_all')) mult *= 1 + state.upgrades.oracleBot * 0.06
  return mult
}

export function getCritMultiplier(state: IdleState): number {
  return (state.purchasedShelfUpgrades ?? []).includes('syn_lotto_crit') ? 2.5 : 2
}

export interface MultiplierBreakdownItem {
  id: string
  labelDe: string
  labelEn: string
  value: number
  isPenalty?: boolean
}

export function getMultiplierBreakdown(
  state: IdleState,
  charm: CharmId,
): { total: number; items: MultiplierBreakdownItem[] } {
  const ampMult = 1 + state.upgrades.shardAmp * 0.25
  const prestigeMult = getPrestigeMultiplier(state.paradoxCores)
  const karmaMult = getKarmaMultiplier(state)
  const taxMult = getTaxCrisisMultiplier(state)
  const charmShard = getCharmBonus(charm).shardMult
  const activeBotsCount = TOWER_DEFS.filter(
    (t) => state.upgrades[t.upgradeId] > 0 && state.bots[t.id]?.enabled,
  ).length
  const herbertMult = state.equippedCompanions.includes('herbert') ? 1.15 : 1
  const lenaMult = state.equippedCompanions.includes('lena') && activeBotsCount >= 2 ? 1.25 : 1
  const teamMult = herbertMult * lenaMult
  const rateInfo = calculateRunRate(state.manual.probability, state.manual.hits)
  const kevinMult = state.equippedCompanions.includes('kevin') ? 1.6 : 1
  const paparazziMult = getPaparazziRateMultiplier(state)
  const rateMult =
    getRateMultiplier(
      rateInfo.bitsPerMove,
      charm,
      state.upgrades.rateTuner,
      state.rateSurgeActiveLeft > 0,
    ) *
    kevinMult *
    paparazziMult
  const auditMult = state.auditPenaltyLeft > 0 ? 0.5 : 1
  const shelfMult = getGlobalShelfSynergyMult(state)
  const auraMult = getOddsAuraMultiplier(state)
  const challengeMachineMult = (state.completedChallenges ?? []).includes('tax_gauntlet') ? 1.25 : 1

  const items: MultiplierBreakdownItem[] = [
    { id: 'amp', labelDe: 'Shard-Verstärker', labelEn: 'Shard Amplifier', value: ampMult },
    { id: 'rate', labelDe: 'Risiko-Rate', labelEn: 'Risk Rate', value: rateMult },
  ]
  if (auraMult > 1.005) {
    items.push({ id: 'aura', labelDe: 'Tisch-Odds-Aura', labelEn: 'Table Odds Aura', value: auraMult })
  }
  if (karmaMult !== 1) {
    items.push({ id: 'karma', labelDe: 'Omis Karma', labelEn: "Omi's Karma", value: karmaMult })
  }
  if (prestigeMult !== 1) {
    items.push({ id: 'cores', labelDe: 'Paradox-Cores', labelEn: 'Paradox Cores', value: prestigeMult })
  }
  if (charmShard !== 1) {
    items.push({ id: 'charm', labelDe: 'Aktiver Charm', labelEn: 'Active Charm', value: charmShard })
  }
  if (teamMult !== 1) {
    items.push({ id: 'team', labelDe: 'Begleiter-Team', labelEn: 'Companions', value: teamMult })
  }
  if (challengeMachineMult !== 1) {
    items.push({
      id: 'chal',
      labelDe: 'Challenge-Bonus',
      labelEn: 'Challenge Bonus',
      value: challengeMachineMult,
    })
  }
  if (shelfMult !== 1) {
    items.push({ id: 'shelf', labelDe: 'Quanten-Synergie', labelEn: 'Quantum Synergy', value: shelfMult })
  }
  if (taxMult !== 1) {
    items.push({
      id: 'tax',
      labelDe:
        state.activeChallengeId === 'tax_gauntlet'
          ? 'Steuer-Marathon'
          : taxMult < 1
            ? 'Finanzamt-Steuer'
            : 'Steuerfrei-Bonus',
      labelEn:
        state.activeChallengeId === 'tax_gauntlet'
          ? 'Tax Gauntlet'
          : taxMult < 1
            ? 'Tax Office Penalty'
            : 'Tax-Free Bonus',
      value: taxMult,
      isPenalty: taxMult < 1,
    })
  }
  if (auditMult !== 1) {
    items.push({
      id: 'audit',
      labelDe: 'Betriebsprüfung',
      labelEn: 'Audit Penalty',
      value: auditMult,
      isPenalty: true,
    })
  }

  const total = items.reduce((acc, it) => acc * it.value, 1)
  return { total, items }
}

export interface TowerStats {
  id: TowerId
  level: number
  enabled: boolean
  intervalSec: number
  stepProb: number
  expectedSps: number
  nextLevelDeltaSps: number
  synergyMult: number
}

function computeTowerExpectedSpsForLevel(
  state: IdleState,
  def: TowerDef,
  level: number,
  charm: CharmId,
): number {
  if (level <= 0) return 0
  const bot = state.bots[def.id]
  const strategy = bot?.strategy ?? 'balanced'
  const interval = getBotIntervalSec(def.id, level, charm, state.equippedCompanions)
  const stepProb = getStrategyStepProbability(def.id, strategy, state.rateSurgeActiveLeft > 0)
  const stepBits = -Math.log2(Math.max(stepProb, 1e-12))
  const resetDelay = getAutoRestartDelaySec(state.upgrades.restartSpeed)
  const avgCycleSec = interval + (1 - stepProb) * resetDelay
  const hitsPerSec = stepProb / Math.max(avgCycleSec, 0.05)

  const ampMult = 1 + state.upgrades.shardAmp * 0.25
  const prestigeMult = getPrestigeMultiplier(state.paradoxCores)
  const karmaMult = getKarmaMultiplier(state)
  const taxMult = getTaxCrisisMultiplier(state)
  const charmShard = getCharmBonus(charm).shardMult
  const herbertMult = state.equippedCompanions.includes('herbert') ? 1.15 : 1
  const auditMult = state.auditPenaltyLeft > 0 ? 0.5 : 1
  const activeBotsCount = TOWER_DEFS.filter(
    (t) => (t.id === def.id ? level > 0 : state.upgrades[t.upgradeId] > 0) && (state.bots[t.id]?.enabled ?? true),
  ).length
  const lenaMult = state.equippedCompanions.includes('lena') && activeBotsCount >= 2 ? 1.25 : 1
  const synergies = getActiveSynergies(state.equippedCompanions)
  const extraCrit = synergies.some((s) => s.id === 'daredevil') ? 0.15 : 0
  const critProb = Math.min(0.6, state.upgrades.critChance * 0.03 + extraCrit)
  const critFactor = 1 + critProb * (getCritMultiplier(state) - 1)
  const rateMult = getRateMultiplier(
    stepBits,
    charm,
    state.upgrades.rateTuner,
    state.rateSurgeActiveLeft > 0,
  )
  const perHitStreakSlope = 0.12 + state.upgrades.streakMomentum * 0.06
  const avgStreakHit = Math.min(6, 1 / Math.max(1 - stepProb, 0.15))
  const avgStreakMult = 1 + Math.min(6, avgStreakHit * perHitStreakSlope)
  const towerMult = getTowerMilestoneAndSynergyMult(state, def.id)
  const auraMult = getOddsAuraMultiplier(state)
  const challengeMachineMult = (state.completedChallenges ?? []).includes('tax_gauntlet') ? 1.25 : 1

  return (
    hitsPerSec *
    stepBits *
    def.basePayout *
    towerMult *
    auraMult *
    challengeMachineMult *
    ampMult *
    prestigeMult *
    karmaMult *
    taxMult *
    charmShard *
    herbertMult *
    lenaMult *
    auditMult *
    rateMult *
    avgStreakMult *
    critFactor
  )
}

export function getTowerStats(state: IdleState, towerId: TowerId, charm: CharmId): TowerStats {
  const def = TOWER_DEFS.find((t) => t.id === towerId)!
  const level = state.upgrades[def.upgradeId]
  const enabled = state.bots[towerId]?.enabled ?? true
  const intervalSec = getBotIntervalSec(towerId, Math.max(1, level), charm, state.equippedCompanions)
  const stepProb = getStrategyStepProbability(
    towerId,
    state.bots[towerId]?.strategy ?? 'balanced',
    state.rateSurgeActiveLeft > 0,
  )
  const expectedSps = enabled && level > 0 ? computeTowerExpectedSpsForLevel(state, def, level, charm) : 0
  const nextSps = computeTowerExpectedSpsForLevel(state, def, level + 1, charm)
  const currIfEnabled = level > 0 ? computeTowerExpectedSpsForLevel(state, def, level, charm) : 0
  return {
    id: towerId,
    level,
    enabled,
    intervalSec,
    stepProb,
    expectedSps,
    nextLevelDeltaSps: Math.max(0, nextSps - currIfEnabled),
    synergyMult: getTowerMilestoneAndSynergyMult(state, towerId),
  }
}

export function getExpectedTotalSps(state: IdleState, charm: CharmId): number {
  return TOWER_DEFS.reduce((sum, t) => sum + getTowerStats(state, t.id, charm).expectedSps, 0)
}

export function getBulkUpgradeCost(
  def: IdleUpgradeDef,
  currentLevel: number,
  amount: 1 | 5 | 'max',
  availableShards: number,
): { count: number; totalCost: number } {
  const remaining = Math.max(0, def.maxLevel - currentLevel)
  if (remaining <= 0) return { count: 0, totalCost: Infinity }
  if (amount === 'max') {
    let count = 0
    let totalCost = 0
    while (count < remaining) {
      const nextCost = getUpgradeCost(def, currentLevel + count)
      if (totalCost + nextCost > availableShards) break
      totalCost += nextCost
      count += 1
    }
    if (count === 0) {
      return { count: 1, totalCost: getUpgradeCost(def, currentLevel) }
    }
    return { count, totalCost }
  }
  const targetCount = Math.min(amount, remaining)
  let totalCost = 0
  for (let i = 0; i < targetCount; i++) {
    totalCost += getUpgradeCost(def, currentLevel + i)
  }
  return { count: targetCount, totalCost }
}

export function getRateMultiplier(
  bitsPerMove: number,
  charm: CharmId,
  rateTunerLevel: number,
  surgeActive: boolean,
): number {
  if (bitsPerMove <= 0.01) return 1
  const charmRate = getCharmBonus(charm).rateMult
  const baseRateBonus = 1 + Math.min(3.5, bitsPerMove * 0.24) * charmRate
  const surgeBonus = surgeActive ? 1.5 + rateTunerLevel * 0.15 : 1
  return baseRateBonus * surgeBonus
}

export const FIRST_CORE_LIFETIME_SHARDS = 250_000

function getCoreRateFactor(state: IdleState, charm: CharmId): number {
  return getCharmBonus(charm).prestigeMult * (state.ascentPerks.core_magnet ? 1.2 : 1)
}

/**
 * Cookie-Clicker style Lifetime Prestige formula:
 * Cores scale with cube root of LIFETIME Shards, minus already claimed cores.
 * You always have to push past your previous wall to earn the next Paradox Cores!
 */
export function getTotalLifetimeCores(state: IdleState, charm: CharmId): number {
  if (state.lifetimeShards < FIRST_CORE_LIFETIME_SHARDS) return 0
  return Math.floor(
    Math.cbrt(state.lifetimeShards / FIRST_CORE_LIFETIME_SHARDS) * getCoreRateFactor(state, charm),
  )
}

export function getPrestigeCoresAvailable(state: IdleState, charm: CharmId): number {
  const totalEarned = getTotalLifetimeCores(state, charm)
  const alreadyClaimed = state.lifetimeCoresClaimed ?? 0
  return Math.max(0, totalEarned - alreadyClaimed)
}

export function getNextCoreLifetimeShards(state: IdleState, charm: CharmId): number {
  const currentTotal = Math.max(
    getTotalLifetimeCores(state, charm),
    state.lifetimeCoresClaimed ?? 0,
  )
  const targetCores = currentTotal + 1
  const factor = Math.max(0.1, getCoreRateFactor(state, charm))
  return Math.ceil(FIRST_CORE_LIFETIME_SHARDS * Math.pow(targetCores / factor, 3))
}

export function getPrestigeMultiplier(paradoxCores: number): number {
  return 1 + paradoxCores * 0.15
}

function getShieldCooldownSec(level: number, charm: CharmId): number {
  if (level <= 0) return Infinity
  return Math.max(4, (22 - level * 1.6) * getCharmBonus(charm).shieldCdMult)
}

function grantAchievement(state: IdleState, id: string) {
  if (!state.unlockedAchievements.includes(id)) {
    state.unlockedAchievements.push(id)
  }
}

function grantTrophy(state: IdleState, id: TrophyId) {
  if (!state.unlockedTrophies.includes(id)) {
    state.unlockedTrophies.push(id)
  }
}

function evaluateBucketAndAchievements(state: IdleState) {
  // Check Bucket List milestones automatically when totalShardsThisPrestige reaches threshold
  for (const item of BUCKET_LIST_ITEMS) {
    if (
      !state.checkedBucketIds.includes(item.id) &&
      state.totalShardsThisPrestige >= item.costShards
    ) {
      state.checkedBucketIds.push(item.id)
      // Dollar & Camera trophies are earned by defeating Tax Office & Paparazzi crises!
      if (item.trophyId && item.trophyId !== 'dollar' && item.trophyId !== 'camera') {
        grantTrophy(state, item.trophyId)
      }
    }
  }

  // Trigger Tax Office Crisis once Coin Machine is online & player reaches 500 cycle shards
  if (
    !state.taxCrisis.active &&
    !state.taxCrisis.defeated &&
    state.upgrades.coinBot >= 1 &&
    state.totalShardsThisPrestige >= 500
  ) {
    state.taxCrisis.active = true
  }

  // Check if all 3 Tax Office proofs are completed -> Victory!
  if (
    state.taxCrisis.active &&
    !state.taxCrisis.defeated &&
    state.taxCrisis.proofs.every(Boolean)
  ) {
    state.taxCrisis.active = false
    state.taxCrisis.defeated = true
    state.everDefeatedTax = true
    grantTrophy(state, 'dollar')
  }

  // Trigger Paparazzi Crisis once Tax Crisis is defeated & player reaches 12,000 cycle shards
  if (
    !state.paparazziCrisis.active &&
    !state.paparazziCrisis.defeated &&
    (state.taxCrisis.defeated || state.everDefeatedTax) &&
    state.totalShardsThisPrestige >= 12000
  ) {
    state.paparazziCrisis.active = true
  }

  // Paparazzi proof 3: Rate Surge active
  if (state.paparazziCrisis.active && state.rateSurgeActiveLeft > 0) {
    state.paparazziCrisis.proofs[2] = true
  }

  // Check if all 3 Paparazzi proofs are completed -> Victory!
  if (
    state.paparazziCrisis.active &&
    !state.paparazziCrisis.defeated &&
    state.paparazziCrisis.proofs.every(Boolean)
  ) {
    state.paparazziCrisis.active = false
    state.paparazziCrisis.defeated = true
    state.everDefeatedPaparazzi = true
    grantTrophy(state, 'camera')
  }

  if (state.manual.hits >= 4) {
    grantTrophy(state, 'coin_gold')
  }

  // Evaluate Active Ascent Challenge completion!
  if (state.activeChallengeId) {
    const chDef = ASCENT_CHALLENGES.find((c) => c.id === state.activeChallengeId)
    if (chDef && state.totalShardsThisPrestige >= chDef.goalShards) {
      if (!state.completedChallenges.includes(chDef.id)) {
        state.completedChallenges.push(chDef.id)
      }
      state.activeChallengeId = null
    }
  }

  // Evaluate all 105 structured Idle Achievements
  for (const ach of ALL_IDLE_ACHIEVEMENTS) {
    if (!state.unlockedAchievements.includes(ach.id) && ach.check(state)) {
      state.unlockedAchievements.push(ach.id)
    }
  }
}

/**
 * Manual player move on the main table — NEVER touched by background bots!
 */
export function performManualIdlePlay(
  prev: IdleState,
  stepProbability: number,
  hit: boolean,
  charm: CharmId,
  outcomeLabel: string,
): { nextState: IdleState; shardsGained: number; shielded: boolean; crit: boolean } {
  const next: IdleState = structuredClone(prev)
  if (next.manual.runEnded) {
    return { nextState: next, shardsGained: 0, shielded: false, crit: false }
  }

  const stepBits = stepProbability >= 1 ? 0 : -Math.log2(Math.max(stepProbability, 1e-12))
  if (stepProbability >= 1) {
    grantAchievement(next, 'omi_miscount')
    // Dr. Nova: 100% bets charge +15% Rate Surge!
    if (next.equippedCompanions.includes('nova') && next.rateSurgeActiveLeft <= 0) {
      next.rateSurgeCharge = Math.min(1, next.rateSurgeCharge + 0.15)
      if (next.rateSurgeCharge >= 1) {
        next.rateSurgeCharge = 0
        const surgeDur = (8 + next.upgrades.rateTuner * 0.8) * (next.equippedCompanions.includes('chronos') ? 1.5 : 1)
        next.rateSurgeActiveLeft = surgeDur
      }
    }
  }

  const synergies = getActiveSynergies(next.equippedCompanions)
  const hasSchnurri = next.equippedCompanions.includes('schnurri')
  const hasShredder = synergies.some((s) => s.id === 'shredder')
  const auditMult = next.auditPenaltyLeft > 0 ? 0.5 : 1

  // Kater Schnurri: skims Shards on EVERY move (including 100% bets!), builds escalating Heat
  let smuggledShards = 0
  if (hasSchnurri && hit) {
    const heatEscalation = stepProbability >= 1 ? 18 + next.heat * 0.22 : 7
    next.heat = Math.min(100, next.heat + heatEscalation)
    const ampMult = 1 + next.upgrades.shardAmp * 0.25
    const prestigeMult = getPrestigeMultiplier(next.paradoxCores)
    const karmaMult = getKarmaMultiplier(next)
    smuggledShards =
      6 * ampMult * prestigeMult * karmaMult * (hasShredder ? 1.45 : 1) * auditMult

    if (next.heat >= 100) {
      next.heat = 40
      next.auditPenaltyLeft = 10
    }
  }

  if (hit) {
    next.manual.probability *= stepProbability
    next.manual.hits += 1
    next.totalHits += 1

    const extraCrit = synergies.some((s) => s.id === 'daredevil') ? 0.15 : 0
    const critProb = Math.min(0.6, next.upgrades.critChance * 0.03 + extraCrit)
    const isCrit = Math.random() < critProb

    const rateInfo = calculateRunRate(next.manual.probability, next.manual.hits)
    if (next.manual.hits >= 3 && rateInfo.bitsPerMove > next.bestIdleRate) {
      next.bestIdleRate = rateInfo.bitsPerMove
    }
    if (
      next.bestIdleProbability === null ||
      next.manual.probability < next.bestIdleProbability
    ) {
      next.bestIdleProbability = next.manual.probability
    }

    if (next.upgrades.rateTuner > 0 && rateInfo.bitsPerMove >= 1.8 && next.rateSurgeActiveLeft <= 0) {
      next.rateSurgeCharge = Math.min(
        1,
        next.rateSurgeCharge + 0.1 * rateInfo.bitsPerMove * (isCrit ? 2 : 1),
      )
      if (next.rateSurgeCharge >= 1) {
        next.rateSurgeCharge = 0
        const surgeDur = (8 + next.upgrades.rateTuner * 0.8) * (next.equippedCompanions.includes('chronos') ? 1.5 : 1)
        next.rateSurgeActiveLeft = surgeDur
      }
    }

    const ampMult = 1 + next.upgrades.shardAmp * 0.25
    const prestigeMult = getPrestigeMultiplier(next.paradoxCores)
    const karmaMult = getKarmaMultiplier(next)
    const taxMult = getTaxCrisisMultiplier(next)
    const charmShard = getCharmBonus(charm).shardMult
    const herbertMult = next.equippedCompanions.includes('herbert') ? 1.15 : 1
    const felixMult =
      next.equippedCompanions.includes('felix') && stepProbability <= 0.2501 ? 1.35 : 1
    const quantumCoinMult = next.ascentPerks.quantum_coin ? 1.25 : 1
    const kevinRateMult = next.equippedCompanions.includes('kevin') ? 1.6 : 1
    const paparazziRateMult = getPaparazziRateMultiplier(next)
    const rateMult =
      getRateMultiplier(
        rateInfo.bitsPerMove,
        charm,
        next.upgrades.rateTuner,
        next.rateSurgeActiveLeft > 0,
      ) *
      kevinRateMult *
      paparazziRateMult
    const paoloStreak = next.equippedCompanions.includes('paolo') ? 0.15 : 0
    const perHitStreakSlope = 0.14 + next.upgrades.streakMomentum * 0.06 + paoloStreak
    const streakMult = 1 + Math.min(8, next.manual.hits * perHitStreakSlope)
    const critMult = isCrit ? getCritMultiplier(next) : 1
    const globalShelfMult = getGlobalShelfSynergyMult(next)
    const auraMult = getOddsAuraMultiplier(next)
    const blockedByHighRiskChallenge =
      next.activeChallengeId === 'high_risk_only' && stepProbability > 0.2501

    // Evaluate active Tax Office & Paparazzi Crisis proofs on manual hits!
    if (next.taxCrisis.active && !next.taxCrisis.defeated) {
      if (stepProbability <= 0.2501) next.taxCrisis.proofs[0] = true
      if (next.manual.hits >= 2 && rateInfo.bitsPerMove >= 2.0) next.taxCrisis.proofs[1] = true
      if (stepProbability <= 0.17) next.taxCrisis.proofs[2] = true
    }
    if (next.paparazziCrisis.active && !next.paparazziCrisis.defeated) {
      if (next.manual.hits >= 3) next.paparazziCrisis.proofs[0] = true
      if (next.manual.probability <= 0.0101) next.paparazziCrisis.proofs[1] = true
      if (next.rateSurgeActiveLeft > 0) next.paparazziCrisis.proofs[2] = true
    }

    const normalGained = blockedByHighRiskChallenge
      ? 0
      : stepBits *
        4 *
        ampMult *
        prestigeMult *
        karmaMult *
        taxMult *
        charmShard *
        herbertMult *
        felixMult *
        quantumCoinMult *
        rateMult *
        streakMult *
        auraMult *
        critMult *
        globalShelfMult *
        auditMult
    const gained = normalGained + smuggledShards
    next.shards += gained
    next.totalShardsThisPrestige += gained
    next.lifetimeShards += gained
    next.manual.streakShards += gained
    next.manual.lastCalc = {
      baseBits: stepBits,
      rateMult,
      streakMult,
      totalShards: gained,
      crit: isCrit,
      shielded: false,
      hit: true,
      label: outcomeLabel,
    }
    evaluateBucketAndAchievements(next)
    next.lastTickAt = Date.now()
    return { nextState: next, shardsGained: gained, shielded: false, crit: isCrit }
  }

  // Miss on manual table: check Miss Shield (disabled during "no_shield" challenge)
  if (next.activeChallengeId !== 'no_shield' && next.upgrades.missShield > 0 && next.shieldReady) {
    next.shieldReady = false
    const giselaMult = next.equippedCompanions.includes('gisela') ? 0.6 : 1
    next.shieldCooldownLeft = getShieldCooldownSec(next.upgrades.missShield, charm) * giselaMult
    next.manual.lastCalc = {
      baseBits: 0,
      rateMult: 1,
      streakMult: 1,
      totalShards: 0,
      crit: false,
      shielded: true,
      hit: true,
      label: outcomeLabel,
    }
    next.lastTickAt = Date.now()
    return { nextState: next, shardsGained: 0, shielded: true, crit: false }
  }

  next.runsCompleted += 1
  const paoloBonus = next.equippedCompanions.includes('paolo') ? 0.2 : 0
  const consolationPct = Math.min(0.95, next.upgrades.consolation * 0.15 + paoloBonus)
  const consolationShards = next.manual.streakShards * consolationPct
  if (consolationShards > 0) {
    next.shards += consolationShards
    next.totalShardsThisPrestige += consolationShards
    next.lifetimeShards += consolationShards
  }

  // Instant Flow (autoRestart >= 1): immediately resets streak & stays unlocked for 1-click rolling!
  if (next.upgrades.autoRestart > 0) {
    next.manual.probability = 1
    next.manual.hits = 0
    next.manual.streakShards = 0
    next.manual.runEnded = false
    next.manual.autoRestartTimerLeft = 0
  } else {
    next.manual.runEnded = true
    next.manual.autoRestartTimerLeft = 0
  }
  next.manual.lastCalc = {
    baseBits: 0,
    rateMult: 1,
    streakMult: 1,
    totalShards: consolationShards,
    crit: false,
    shielded: false,
    hit: false,
    label: outcomeLabel,
  }
  evaluateBucketAndAchievements(next)
  next.lastTickAt = Date.now()
  return { nextState: next, shardsGained: consolationShards, shielded: false, crit: false }
}

export function restartManualIdleRun(prev: IdleState): IdleState {
  return {
    ...prev,
    manual: {
      probability: 1,
      hits: 0,
      streakShards: 0,
      runEnded: false,
      autoRestartTimerLeft: 0,
      lastCalc: null,
    },
  }
}

export function buyIdleUpgrade(prev: IdleState, id: IdleUpgradeId): IdleState {
  return buyIdleUpgradeBulk(prev, id, 1)
}

export function buyIdleUpgradeBulk(
  prev: IdleState,
  id: IdleUpgradeId,
  amount: 1 | 5 | 'max',
): IdleState {
  const def = IDLE_UPGRADES.find((u) => u.id === id)
  if (!def || !isUpgradeUnlocked(prev, def)) return prev
  const level = prev.upgrades[id]
  if (level >= def.maxLevel) return prev
  const { count, totalCost } = getBulkUpgradeCost(def, level, amount, prev.shards)
  if (count <= 0 || prev.shards < totalCost) return prev

  const next: IdleState = structuredClone(prev)
  next.shards -= totalCost
  next.upgrades[id] = level + count
  grantAchievement(next, 'wake_and_bake')

  if (id === 'missShield' && level === 0) {
    next.shieldReady = true
    next.shieldCooldownLeft = 0
  }
  if (id === 'autoRestart' && next.manual.runEnded) {
    next.manual.runEnded = false
    next.manual.probability = 1
    next.manual.hits = 0
    next.manual.streakShards = 0
    next.manual.autoRestartTimerLeft = 0
  }
  evaluateBucketAndAchievements(next)
  return next
}

export function buyShelfUpgrade(prev: IdleState, shelfId: string): IdleState {
  const def = SHELF_UPGRADES.find((u) => u.id === shelfId)
  if (!def) return prev
  const owned = prev.purchasedShelfUpgrades ?? []
  if (owned.includes(shelfId) || !def.isUnlocked(prev) || prev.shards < def.cost) return prev

  const next: IdleState = structuredClone(prev)
  next.shards -= def.cost
  next.purchasedShelfUpgrades = [...owned, shelfId]
  grantAchievement(next, 'wake_and_bake')
  evaluateBucketAndAchievements(next)
  return next
}

export function settleTaxCrisisWithShards(prev: IdleState): IdleState {
  if (!prev.taxCrisis.active || prev.taxCrisis.defeated || prev.shards < 900) return prev
  const next: IdleState = structuredClone(prev)
  next.shards -= 900
  next.taxCrisis.proofs = [true, true, true]
  evaluateBucketAndAchievements(next)
  return next
}

export function settlePaparazziCrisisWithShards(prev: IdleState): IdleState {
  if (!prev.paparazziCrisis.active || prev.paparazziCrisis.defeated || prev.shards < 15000) {
    return prev
  }
  const next: IdleState = structuredClone(prev)
  next.shards -= 15000
  next.paparazziCrisis.proofs = [true, true, true]
  evaluateBucketAndAchievements(next)
  return next
}

function createFreshAscentCycle(prev: IdleState): IdleState {
  const fresh = createInitialIdleState(Date.now())
  fresh.paradoxCores = prev.paradoxCores
  fresh.lifetimeCoresClaimed = prev.lifetimeCoresClaimed ?? prev.paradoxCores
  fresh.ascentsCount = prev.ascentsCount
  fresh.lifetimeShards = prev.lifetimeShards
  fresh.bestIdleProbability = prev.bestIdleProbability
  fresh.bestIdleRate = prev.bestIdleRate
  fresh.everDefeatedTax = prev.everDefeatedTax || prev.taxCrisis.defeated
  fresh.everDefeatedPaparazzi = prev.everDefeatedPaparazzi || prev.paparazziCrisis.defeated
  fresh.ascentPerks = { ...fresh.ascentPerks, ...prev.ascentPerks }
  fresh.equippedCompanions =
    prev.equippedCompanions.length > 0 ? [...prev.equippedCompanions] : ['herbert']
  fresh.completedChallenges = [...(prev.completedChallenges ?? [])]
  fresh.unlockedTrophies = [...prev.unlockedTrophies]
  fresh.unlockedAchievements = [...prev.unlockedAchievements]
  fresh.seenPopups = [...prev.seenPopups]
  // Apply permanent Ascent Perks on fresh cycle
  if (fresh.ascentPerks.quantum_coin) fresh.upgrades.unlockMultiFlip = 1
  if (fresh.ascentPerks.headstart_bot) fresh.upgrades.coinBot = 1
  if (fresh.ascentPerks.instant_flow_keep) fresh.upgrades.autoRestart = 1
  if (fresh.ascentPerks.dice_headstart) {
    fresh.upgrades.unlockDice = 1
    fresh.shards = 500
    fresh.totalShardsThisPrestige = 500
  }
  return fresh
}

export function performPrestige(prev: IdleState, charm: CharmId): IdleState {
  const cores = getPrestigeCoresAvailable(prev, charm)
  if (cores <= 0) return prev
  const fresh = createFreshAscentCycle(prev)
  fresh.paradoxCores = prev.paradoxCores + cores
  fresh.lifetimeCoresClaimed = (prev.lifetimeCoresClaimed ?? prev.paradoxCores) + cores
  fresh.ascentsCount = prev.ascentsCount + 1
  fresh.activeChallengeId = null
  evaluateBucketAndAchievements(fresh)
  return fresh
}

export function startAscentChallenge(prev: IdleState, challengeId: ChallengeId): IdleState {
  if (prev.ascentsCount < 1) return prev
  if (prev.activeChallengeId === challengeId) return prev
  const fresh = createFreshAscentCycle(prev)
  fresh.activeChallengeId = challengeId
  evaluateBucketAndAchievements(fresh)
  return fresh
}

export function abandonAscentChallenge(prev: IdleState): IdleState {
  if (!prev.activeChallengeId) return prev
  return { ...prev, activeChallengeId: null }
}

function rollVisualFace(game: TowerId, hit: boolean, rng: () => number): string {
  if (game === 'coin') {
    const side: CoinSide = rng() < 0.5 ? 'Kopf' : 'Zahl'
    return side
  }
  if (game === 'dice') {
    const val = Math.floor(rng() * 6) + 1
    return `W6: ${val}`
  }
  if (game === 'card') {
    const suits = ['♥', '♦', '♠', '♣']
    const ranks = ['A', 'K', 'D', 'B', '10', '9', '7']
    const s = suits[Math.floor(rng() * suits.length)]
    const r = ranks[Math.floor(rng() * ranks.length)]
    return hit ? `${s}${r}` : `${s}${r}`
  }
  if (game === 'roulette') {
    const num = Math.floor(rng() * 37)
    return num === 0 ? '0 · GRÜN' : `#${num}`
  }
  if (game === 'lotto') {
    const ball = Math.floor(rng() * 49) + 1
    return `★ ${ball}`
  }
  const pct = (rng() * 9.9 + 0.1).toFixed(1)
  return hit ? `Ψ ${pct}%` : `Ø ${pct}%`
}

const MAX_SIM_STEPS_PER_BOT_TICK = 25

/**
 * Advances ONLY the manual Auto-Restart countdown, cooldowns, and INDEPENDENT background bots.
 * Background bots NEVER lock or reset next.manual!
 */
export function tickIdleState(
  prev: IdleState,
  deltaSeconds: number,
  charm: CharmId,
  rng: () => number,
): IdleState {
  if (deltaSeconds <= 0) return prev
  const next: IdleState = structuredClone(prev)
  const nowMs = Date.now()

  // Manual table shield cooldown
  if (next.upgrades.missShield > 0 && !next.shieldReady) {
    next.shieldCooldownLeft = Math.max(0, next.shieldCooldownLeft - deltaSeconds)
    if (next.shieldCooldownLeft <= 0) next.shieldReady = true
  }

  // Rate Surge timer
  if (next.rateSurgeActiveLeft > 0) {
    next.rateSurgeActiveLeft = Math.max(0, next.rateSurgeActiveLeft - deltaSeconds)
  }

  // Heat decay (natural + Auditor Müller + Akten-Schredder synergy) & Audit Penalty countdown
  const synergies = getActiveSynergies(next.equippedCompanions)
  if (next.heat > 0) {
    let decayPerSec = 2.5
    if (next.equippedCompanions.includes('mueller')) decayPerSec += 8
    if (synergies.some((s) => s.id === 'shredder')) decayPerSec += 4
    next.heat = Math.max(0, next.heat - decayPerSec * deltaSeconds)
  }
  if (next.auditPenaltyLeft > 0) {
    next.auditPenaltyLeft = Math.max(0, next.auditPenaltyLeft - deltaSeconds)
  }

  // Manual table Auto-Restart countdown (independent of bots)
  if (next.manual.runEnded && next.upgrades.autoRestart > 0) {
    next.manual.autoRestartTimerLeft = Math.max(0, next.manual.autoRestartTimerLeft - deltaSeconds)
    if (next.manual.autoRestartTimerLeft <= 0) {
      next.manual.runEnded = false
      next.manual.probability = 1
      next.manual.hits = 0
      next.manual.streakShards = 0
    }
  }

  let tickShards = 0
  const ampMult = 1 + next.upgrades.shardAmp * 0.25
  const prestigeMult = getPrestigeMultiplier(next.paradoxCores)
  const karmaMult = getKarmaMultiplier(next)
  const taxMult = getTaxCrisisMultiplier(next)
  const charmShard = getCharmBonus(charm).shardMult
  const herbertMult = next.equippedCompanions.includes('herbert') ? 1.15 : 1
  const auditMult = next.auditPenaltyLeft > 0 ? 0.5 : 1
  const activeBotsCount = TOWER_DEFS.filter(
    (t) => next.upgrades[t.upgradeId] > 0 && next.bots[t.id]?.enabled,
  ).length
  const lenaMult = next.equippedCompanions.includes('lena') && activeBotsCount >= 2 ? 1.25 : 1
  const extraCrit = synergies.some((s) => s.id === 'daredevil') ? 0.15 : 0
  const critProb = Math.min(0.6, next.upgrades.critChance * 0.03 + extraCrit)
  const critMultVal = getCritMultiplier(next)
  const perHitStreakSlope = 0.12 + next.upgrades.streakMomentum * 0.06
  const auraMult = getOddsAuraMultiplier(next)
  const challengeMachineMult = (next.completedChallenges ?? []).includes('tax_gauntlet') ? 1.25 : 1

  for (const towerDef of TOWER_DEFS) {
    const game = towerDef.id
    const level = next.upgrades[towerDef.upgradeId]
    const bot = next.bots[game]
    if (level <= 0 || !bot || !bot.enabled) continue

    // Machine reset cooldown after a miss (scaled down by Turbo-Reset!)
    if (bot.resetCooldownLeft > 0) {
      bot.resetCooldownLeft = Math.max(0, bot.resetCooldownLeft - deltaSeconds)
      continue
    }

    const interval = getBotIntervalSec(game, level, charm, next.equippedCompanions)
    bot.timerSec += deltaSeconds
    const stepsDue = Math.floor(bot.timerSec / interval)
    if (stepsDue <= 0) continue
    bot.timerSec -= stepsDue * interval

    const stepProb = getStrategyStepProbability(game, bot.strategy, next.rateSurgeActiveLeft > 0)
    const stepBits = -Math.log2(Math.max(stepProb, 1e-12))
    const towerMult = getTowerMilestoneAndSynergyMult(next, game)

    if (stepsDue <= MAX_SIM_STEPS_PER_BOT_TICK) {
      for (let i = 0; i < stepsDue; i++) {
        const hit = rng() < stepProb
        bot.totalRuns += 1
        bot.lastPulseAt = nowMs
        bot.lastFace = rollVisualFace(game, hit, rng)

        if (hit) {
          bot.currentProbability *= stepProb
          bot.currentHits += 1
          next.totalHits += 1
          const isCrit = rng() < critProb
          // Shield Dynamo perk: machine CRITs recharge Miss Shield faster!
          if (isCrit && next.ascentPerks.shield_battery && !next.shieldReady && next.shieldCooldownLeft > 0) {
            next.shieldCooldownLeft = Math.max(0, next.shieldCooldownLeft - 1.5)
            if (next.shieldCooldownLeft <= 0) next.shieldReady = true
          }
          const botRate = calculateRunRate(bot.currentProbability, bot.currentHits)
          const rateMult = getRateMultiplier(
            botRate.bitsPerMove,
            charm,
            next.upgrades.rateTuner,
            next.rateSurgeActiveLeft > 0,
          )
          if (next.upgrades.rateTuner > 0 && botRate.bitsPerMove >= 1.8 && next.rateSurgeActiveLeft <= 0) {
            next.rateSurgeCharge = Math.min(
              1,
              next.rateSurgeCharge + 0.06 * botRate.bitsPerMove * (isCrit ? 2 : 1),
            )
            if (next.rateSurgeCharge >= 1) {
              next.rateSurgeCharge = 0
              next.rateSurgeActiveLeft = 8 + next.upgrades.rateTuner * 0.8
            }
          }
          const streakMult = 1 + Math.min(6, bot.currentHits * perHitStreakSlope)
          const gained =
            stepBits *
            towerDef.basePayout *
            towerMult *
            auraMult *
            challengeMachineMult *
            ampMult *
            prestigeMult *
            karmaMult *
            taxMult *
            charmShard *
            herbertMult *
            lenaMult *
            auditMult *
            rateMult *
            streakMult *
            (isCrit ? critMultVal : 1)
          next.shards += gained
          next.totalShardsThisPrestige += gained
          next.lifetimeShards += gained
          tickShards += gained
          bot.lastHit = true
          bot.lastShards = gained
          bot.lastOutcome = isCrit ? 'CRIT!' : `Hit ×${bot.currentHits}`
        } else {
          bot.currentProbability = 1
          bot.currentHits = 0
          bot.lastHit = false
          bot.lastShards = 0
          bot.lastOutcome = 'Miss'
          bot.resetCooldownLeft = getAutoRestartDelaySec(next.upgrades.restartSpeed)
          break
        }
      }
    } else {
      const expectedHits = stepsDue * stepProb
      const rateMult = getRateMultiplier(
        stepBits,
        charm,
        next.upgrades.rateTuner,
        next.rateSurgeActiveLeft > 0,
      )
      const gained =
        expectedHits *
        stepBits *
        towerDef.basePayout *
        towerMult *
        auraMult *
        challengeMachineMult *
        ampMult *
        prestigeMult *
        karmaMult *
        taxMult *
        charmShard *
        herbertMult *
        lenaMult *
        auditMult *
        rateMult
      next.shards += gained
      next.totalShardsThisPrestige += gained
      next.lifetimeShards += gained
      next.totalHits += Math.round(expectedHits)
      bot.totalRuns += stepsDue
      bot.lastPulseAt = nowMs
      bot.lastHit = true
      bot.lastShards = gained
      bot.lastOutcome = `Batch ×${stepsDue}`
      tickShards += gained
    }
  }

  evaluateBucketAndAchievements(next)
  const expectedSps = getExpectedTotalSps(next, charm)
  const instantRate = tickShards / Math.max(deltaSeconds, 0.05)
  // Smooth blend anchored toward expectedSps so the displayed rate feels steady & transparent
  next.shardsPerSecond =
    expectedSps > 0 ? expectedSps * 0.7 + (next.shardsPerSecond * 0.8 + instantRate * 0.2) * 0.3 : next.shardsPerSecond * 0.8 + instantRate * 0.2
  next.lastTickAt = nowMs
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
  const maxOfflineHours = prev.ascentPerks.offline_mastery ? 24 : 8
  const cappedSec = Math.min(rawElapsedSec, maxOfflineHours * 3600)
  const chronosBonus = prev.equippedCompanions.includes('chronos') ? 0.25 : 0
  const perkOfflineBonus = prev.ascentPerks.offline_mastery ? 0.2 : 0
  const chalOfflineBonus = (prev.completedChallenges ?? []).includes('minimalist') ? 0.15 : 0
  const efficiency = Math.min(
    1.6,
    0.5 + prev.upgrades.offlineCap * 0.1 + chronosBonus + perkOfflineBonus + chalOfflineBonus,
  )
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

export function getDiceMaxSidesForIdle(state: IdleState): DiceSides[] {
  if (state.upgrades.diceBot >= 1 || state.checkedBucketIds.includes('first_class')) {
    return [4, 6, 20]
  }
  return [4, 6]
}
