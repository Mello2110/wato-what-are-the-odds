export type GameId = 'coin' | 'dice' | 'card'

export type CoinSide = 'Kopf' | 'Zahl'
export type DiceSides = 4 | 6 | 20
export type CardSuit = 'Herz' | 'Karo' | 'Pik' | 'Kreuz'
export type CardColor = 'Rot' | 'Schwarz'
export type CardRank =
  | '2'
  | '3'
  | '4'
  | '5'
  | '6'
  | '7'
  | '8'
  | '9'
  | '10'
  | 'Bube'
  | 'Dame'
  | 'König'
  | 'Ass'

export type CardCategory = 'Zahl' | 'Bild' | 'Ass'

export type CardBetType = 'color' | 'category' | 'suit' | 'exact'

export interface Card {
  suit: CardSuit
  rank: CardRank
  color: CardColor
  category: CardCategory
}

export interface RunStep {
  id: string
  game: GameId
  predictionLabel: string
  outcomeLabel: string
  stepProbability: number
  cumulativeProbability: number
  hit: boolean
}

export interface LeaderboardStepDetail {
  game: GameId
  predictionLabel: string
  outcomeLabel: string
  stepProbability: number
}

export interface LeaderboardEntry {
  id: string
  playerName: string
  badge?: string
  probability: number
  steps: number
  summary: string
  details?: LeaderboardStepDetail[]
  createdAt: string
}

export type ThemeId = 'vintage-rose' | 'obsidian-ice' | 'midnight-champagne' | 'graphite-plum'
export type CoinSkinId = 'brushed-rose' | 'satin-mint' | 'frosted-pearl' | 'obsidian-gold'
export type DiceSkinId = 'studio-glass' | 'mint-etched' | 'velvet-plum' | 'chrome-edge'
export type CardBackId = 'minimal-52' | 'geo-grid' | 'diagonal-lines' | 'wato-monogram'
export type CharmId =
  | 'none'
  | 'lucky-cat'
  | 'horseshoe'
  | 'clover'
  | 'fortune-coin'
  | 'rabbit-foot'

export interface CustomStudioSettings {
  enabled: boolean
  accentHex: string
  glassOpacity: number
  glassBlur: number
}

export interface PlayerCosmetics {
  theme: ThemeId
  coinSkin: CoinSkinId
  diceSkin: DiceSkinId
  cardBack: CardBackId
  charm: CharmId
  badge: string
  customStudio: CustomStudioSettings
}

export interface PlayerStats {
  runsPlayed: number
  totalHits: number
  bestProbability: number | null
  totalMoves?: number
  sumStepProbability?: number
}

export interface PublicPlayerProfile {
  playerName: string
  badge: string
  unlockedIds: string[]
  runsPlayed: number
  totalHits: number
  bestProbability: number | null
  avgMoveProbability: number | null
}

export interface PlayerProfile {
  unlockedIds: string[]
  stats: PlayerStats
  cosmetics: PlayerCosmetics
}
