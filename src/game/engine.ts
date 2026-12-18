import type {
  Card,
  CardBetType,
  CardCategory,
  CardColor,
  CardRank,
  CardSuit,
  CoinSide,
  DiceSides,
} from './types'

export const CARD_SUITS: CardSuit[] = ['Herz', 'Karo', 'Pik', 'Kreuz']
export const CARD_RANKS: CardRank[] = [
  '2',
  '3',
  '4',
  '5',
  '6',
  '7',
  '8',
  '9',
  '10',
  'Bube',
  'Dame',
  'König',
  'Ass',
]

function randomInt(maxExclusive: number): number {
  const buf = new Uint32Array(1)
  const limit = Math.floor(0x100000000 / maxExclusive) * maxExclusive
  let val = 0
  do {
    crypto.getRandomValues(buf)
    val = buf[0]
  } while (val >= limit)
  return val % maxExclusive
}

export function flipCoin(): CoinSide {
  return randomInt(2) === 0 ? 'Kopf' : 'Zahl'
}

export function evaluateCoinSequence(prediction: CoinSide[][]): {
  outcomes: CoinSide[]
  hit: boolean
  probability: number
  predictionLabel: string
  outcomeLabel: string
} {
  const outcomes: CoinSide[] = []
  let hit = true
  let probability = 1
  const labelParts: string[] = []

  for (let i = 0; i < prediction.length; i++) {
    const allowed = Array.from(new Set(prediction[i]))
    const result = flipCoin()
    outcomes.push(result)
    probability *= allowed.length / 2
    if (!allowed.includes(result)) {
      hit = false
    }
    labelParts.push(allowed.join('/'))
  }

  return {
    outcomes,
    hit,
    probability,
    predictionLabel: labelParts.join(' → '),
    outcomeLabel: outcomes.join(' → '),
  }
}

export function rollDice(sides: DiceSides): number {
  return randomInt(sides) + 1
}

export function evaluateDiceRoll(
  sides: DiceSides,
  predictedValues: number[],
): {
  outcome: number
  hit: boolean
  probability: number
  predictionLabel: string
  outcomeLabel: string
} {
  const unique = Array.from(new Set(predictedValues))
    .filter((v) => Number.isInteger(v) && v >= 1 && v <= sides)
    .sort((a, b) => a - b)

  const outcome = rollDice(sides)
  return {
    outcome,
    hit: unique.includes(outcome),
    probability: unique.length / sides,
    predictionLabel: `W${sides}: ${unique.join(', ')}`,
    outcomeLabel: `W${sides}: ${outcome}`,
  }
}

export function getCardMeta(suit: CardSuit, rank: CardRank): Card {
  const color: CardColor = suit === 'Herz' || suit === 'Karo' ? 'Rot' : 'Schwarz'
  let category: CardCategory = 'Zahl'
  if (rank === 'Ass') category = 'Ass'
  else if (rank === 'Bube' || rank === 'Dame' || rank === 'König') category = 'Bild'

  return { suit, rank, color, category }
}

export function drawCard(): Card {
  const suit = CARD_SUITS[randomInt(CARD_SUITS.length)]
  const rank = CARD_RANKS[randomInt(CARD_RANKS.length)]
  return getCardMeta(suit, rank)
}

export interface CardPrediction {
  type: CardBetType
  colors: CardColor[]
  categories: CardCategory[]
  suits: CardSuit[]
  ranks: CardRank[]
}

export function getCardPredictionProbability(pred: CardPrediction): number {
  switch (pred.type) {
    case 'color': {
      const count = new Set(pred.colors).size
      return (count * 26) / 52
    }
    case 'category': {
      const unique = new Set(pred.categories)
      let cards = 0
      if (unique.has('Zahl')) cards += 36
      if (unique.has('Bild')) cards += 12
      if (unique.has('Ass')) cards += 4
      return cards / 52
    }
    case 'suit': {
      const count = new Set(pred.suits).size
      return (count * 13) / 52
    }
    case 'exact': {
      const suitCount = new Set(pred.suits).size
      const rankCount = new Set(pred.ranks).size
      return (suitCount * rankCount) / 52
    }
  }
}

export function formatCardPrediction(pred: CardPrediction): string {
  switch (pred.type) {
    case 'color':
      return pred.colors.join(' / ')
    case 'category':
      return pred.categories.join(' / ')
    case 'suit':
      return pred.suits.join(' / ')
    case 'exact':
      return `${pred.suits.join('/')} · ${pred.ranks.join('/')}`
  }
}

export function evaluateCardDraw(pred: CardPrediction): {
  card: Card
  hit: boolean
  probability: number
  predictionLabel: string
  outcomeLabel: string
} {
  const card = drawCard()
  let hit = false
  if (pred.type === 'color') hit = pred.colors.includes(card.color)
  else if (pred.type === 'category') hit = pred.categories.includes(card.category)
  else if (pred.type === 'suit') hit = pred.suits.includes(card.suit)
  else if (pred.type === 'exact')
    hit = pred.suits.includes(card.suit) && pred.ranks.includes(card.rank)

  return {
    card,
    hit,
    probability: getCardPredictionProbability(pred),
    predictionLabel: formatCardPrediction(pred),
    outcomeLabel: `${card.suit} ${card.rank}`,
  }
}

const SUPERSCRIPTS: Record<string, string> = {
  '-': '⁻',
  '+': '',
  '0': '⁰',
  '1': '¹',
  '2': '²',
  '3': '³',
  '4': '⁴',
  '5': '⁵',
  '6': '⁶',
  '7': '⁷',
  '8': '⁸',
  '9': '⁹',
}

function toSuperscript(exp: number): string {
  return String(exp)
    .split('')
    .map((ch) => SUPERSCRIPTS[ch] ?? ch)
    .join('')
}

export function formatPercent(probability: number): string {
  const pct = probability * 100
  if (pct <= 0) return '0 %'
  if (pct >= 10) return `${pct.toFixed(1).replace('.', ',')} %`
  if (pct >= 1) return `${pct.toFixed(2).replace('.', ',')} %`
  if (pct >= 0.01) return `${pct.toFixed(3).replace('.', ',')} %`
  if (pct >= 0.0001) return `${pct.toFixed(4).replace('.', ',')} %`
  const exp = Math.floor(Math.log10(pct))
  const mantissa = pct / Math.pow(10, exp)
  return `${mantissa.toFixed(2).replace('.', ',')} × 10${toSuperscript(exp)} %`
}

export function getHeatLevel(probability: number): number {
  if (probability >= 0.1 || probability <= 0) return 0
  const logDrop = -Math.log10(Math.max(probability, 1e-12)) - 1
  return Math.max(0, logDrop)
}

export function formatOdds(probability: number): string {
  if (probability >= 1) return '1 : 1'
  const denom = 1 / probability
  if (denom < 10 && Math.abs(denom - Math.round(denom)) > 0.05) {
    return `1 : ${denom.toFixed(2).replace('.', ',')}`
  }
  return `1 : ${Math.round(denom).toLocaleString('de-DE')}`
}

export interface RunRateMetrics {
  totalBits: number
  bitsPerMove: number
  effectiveMoveProb: number
}

/**
 * Calculates surprisal (bits) and per-move risk rate so 100% bets (0 bits, +1 move)
 * visibly dilute the run's risk efficiency.
 */
export function calculateRunRate(probability: number, hitCount: number): RunRateMetrics {
  if (hitCount <= 0) {
    return { totalBits: 0, bitsPerMove: 0, effectiveMoveProb: 1 }
  }
  const clamped = Math.max(Math.min(probability, 1), 1e-300)
  const totalBits = -Math.log2(clamped)
  const bitsPerMove = totalBits / hitCount
  const effectiveMoveProb = Math.pow(clamped, 1 / hitCount)
  return { totalBits, bitsPerMove, effectiveMoveProb }
}

/**
 * Fast Mulberry32 PRNG for high-throughput Idle simulations (keeps Classic mode on crypto.getRandomValues).
 */
export function createFastRng(seed = Date.now()): () => number {
  let state = seed >>> 0
  return () => {
    state = (state + 0x6d2b79f5) | 0
    let t = Math.imul(state ^ (state >>> 15), 1 | state)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

const COMPACT_SUFFIXES = [
  '',
  'K',
  'M',
  'B',
  'T',
  'Qa',
  'Qi',
  'Sx',
  'Sp',
  'Oc',
  'No',
  'Dc',
  'Ud',
  'Dd',
]

export function formatCompact(value: number, lang: 'de' | 'en' = 'de'): string {
  if (!Number.isFinite(value)) return '∞'
  const abs = Math.abs(value)
  const sep = lang === 'de' ? ',' : '.'
  if (abs < 1000) {
    if (abs >= 100 || Number.isInteger(value)) return String(Math.round(value))
    return value.toFixed(1).replace('.', sep)
  }
  const tier = Math.floor(Math.log10(abs) / 3)
  if (tier < COMPACT_SUFFIXES.length) {
    const scaled = value / Math.pow(10, tier * 3)
    return `${scaled.toFixed(2).replace('.', sep)}${COMPACT_SUFFIXES[tier]}`
  }
  return value.toExponential(2).replace('.', sep)
}
