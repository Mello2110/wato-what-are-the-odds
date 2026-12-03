import type {
  CardBackId,
  CharmId,
  CoinSkinId,
  DiceSkinId,
  GameId,
  PlayerCosmetics,
  PlayerProfile,
  RunStep,
  ThemeId,
} from './types'

export type AchievementCategory = 'Wahrscheinlichkeit' | 'Kunststücke' | 'Run-Stil' | 'Ausdauer'

export interface AchievementDef {
  id: string
  title: string
  titleEn: string
  description: string
  descriptionEn: string
  category: AchievementCategory
  rewardLabel?: string
  rewardLabelEn?: string
}

export const CATEGORY_LABELS_EN: Record<AchievementCategory, string> = {
  Wahrscheinlichkeit: 'Probability',
  Kunststücke: 'Feats',
  'Run-Stil': 'Run Style',
  Ausdauer: 'Endurance',
}

export const ACHIEVEMENTS: AchievementDef[] = [
  // A. Wahrscheinlichkeits-Meilensteine (8)
  {
    id: 'prob_25',
    title: 'Erster Funken',
    titleEn: 'First Spark',
    description: 'Erreiche eine Run-Wahrscheinlichkeit unter 25 % (1 : 4).',
    descriptionEn: 'Reach a run probability under 25% (1 : 4).',
    category: 'Wahrscheinlichkeit',
    rewardLabel: 'Kartenrücken: Geo-Gitter',
    rewardLabelEn: 'Card Back: Geo Grid',
  },
  {
    id: 'prob_10',
    title: 'Einstellig',
    titleEn: 'Single Digit',
    description: 'Erreiche eine Run-Wahrscheinlichkeit unter 10 % (1 : 10).',
    descriptionEn: 'Reach a run probability under 10% (1 : 10).',
    category: 'Wahrscheinlichkeit',
    rewardLabel: 'Würfel-Skin: Mint-Etched',
    rewardLabelEn: 'Dice Skin: Mint-Etched',
  },
  {
    id: 'prob_5',
    title: 'Unterm Radar',
    titleEn: 'Under the Radar',
    description: 'Erreiche eine Run-Wahrscheinlichkeit unter 5 % (1 : 20).',
    descriptionEn: 'Reach a run probability under 5% (1 : 20).',
    category: 'Wahrscheinlichkeit',
    rewardLabel: 'Titel: Unterm Radar',
    rewardLabelEn: 'Title: Under the Radar',
  },
  {
    id: 'prob_1',
    title: 'Eins zu Hundert',
    titleEn: 'One in a Hundred',
    description: 'Erreiche eine Run-Wahrscheinlichkeit unter 1 % (1 : 100).',
    descriptionEn: 'Reach a run probability under 1% (1 : 100).',
    category: 'Wahrscheinlichkeit',
    rewardLabel: 'Theme: Obsidian & Eisblau',
    rewardLabelEn: 'Theme: Obsidian & Ice Blue',
  },
  {
    id: 'prob_0_1',
    title: 'Promille-Club',
    titleEn: 'One in a Thousand',
    description: 'Erreiche eine Run-Wahrscheinlichkeit unter 0,1 % (1 : 1.000).',
    descriptionEn: 'Reach a run probability under 0.1% (1 : 1,000).',
    category: 'Wahrscheinlichkeit',
    rewardLabel: 'Theme: Mitternacht & Champagner + UI-Studio',
    rewardLabelEn: 'Theme: Midnight & Champagne + UI Studio',
  },
  {
    id: 'prob_0_01',
    title: 'Zehntausendstel',
    titleEn: 'Ten Thousandth',
    description: 'Erreiche eine Run-Wahrscheinlichkeit unter 0,01 % (1 : 10.000).',
    descriptionEn: 'Reach a run probability under 0.01% (1 : 10,000).',
    category: 'Wahrscheinlichkeit',
    rewardLabel: 'Münz-Skin: Obsidian Gold-Rim',
    rewardLabelEn: 'Coin Skin: Obsidian Gold-Rim',
  },
  {
    id: 'prob_0_0001',
    title: 'Millionen-Schuss',
    titleEn: 'One in a Million',
    description: 'Erreiche eine Run-Wahrscheinlichkeit unter 0,0001 % (1 : 1.000.000).',
    descriptionEn: 'Reach a run probability under 0.0001% (1 : 1,000,000).',
    category: 'Wahrscheinlichkeit',
    rewardLabel: 'Titel: 1:1M',
    rewardLabelEn: 'Title: 1:1M',
  },
  {
    id: 'prob_0_00001',
    title: 'Jenseits der Statistik',
    titleEn: 'Beyond Statistics',
    description: 'Erreiche eine Run-Wahrscheinlichkeit unter 0,00001 % (1 : 10.000.000).',
    descriptionEn: 'Reach a run probability under 0.00001% (1 : 10,000,000).',
    category: 'Wahrscheinlichkeit',
    rewardLabel: 'Titel: Legende',
    rewardLabelEn: 'Title: Legend',
  },

  // B. Spiel-Kunststücke
  {
    id: 'dice_w4',
    title: 'W4-Scharfschütze',
    titleEn: 'd4 Sharpshooter',
    description: 'Triff eine exakte Einzelzahl auf dem W4 (25 %).',
    descriptionEn: 'Hit an exact single number on a d4 (25%).',
    category: 'Kunststücke',
    rewardLabel: 'Titel: W4-Ass',
    rewardLabelEn: 'Title: d4 Ace',
  },
  {
    id: 'dice_w6',
    title: 'Sechser-König',
    titleEn: 'd6 King',
    description: 'Triff eine exakte Einzelzahl auf dem W6 (16,67 %).',
    descriptionEn: 'Hit an exact single number on a d6 (16.67%).',
    category: 'Kunststücke',
    rewardLabel: 'Kartenrücken: Diagonal-Linien',
    rewardLabelEn: 'Card Back: Diagonal Lines',
  },
  {
    id: 'dice_w20',
    title: 'Zwanziger-Jäger',
    titleEn: 'd20 Hunter',
    description: 'Triff eine exakte Einzelzahl auf dem W20 (5 %).',
    descriptionEn: 'Hit an exact single number on a d20 (5%).',
    category: 'Kunststücke',
    rewardLabel: 'Münz-Skin: Frosted Pearl',
    rewardLabelEn: 'Coin Skin: Frosted Pearl',
  },
  {
    id: 'dice_w20_double',
    title: 'Doppelter W20',
    titleEn: 'Double d20',
    description: 'Triff zweimal hintereinander eine Einzelzahl auf dem W20 (1 : 400).',
    descriptionEn: 'Hit an exact d20 number twice in a row (1 : 400).',
    category: 'Kunststücke',
    rewardLabel: 'Würfel-Skin: Chrome Edge',
    rewardLabelEn: 'Dice Skin: Chrome Edge',
  },
  {
    id: 'card_suit',
    title: 'Farb-Ass',
    titleEn: 'Suit Master',
    description: 'Triff ein einzelnes Kartensymbol exakt (25 %).',
    descriptionEn: 'Hit an exact single card suit (25%).',
    category: 'Kunststücke',
    rewardLabel: 'Titel: Symbol-Jäger',
    rewardLabelEn: 'Title: Suit Hunter',
  },
  {
    id: 'card_ace',
    title: 'Ass im Ärmel',
    titleEn: 'Ace Up Your Sleeve',
    description: 'Sage „Ass“ an und ziehe tatsächlich ein Ass (7,69 %).',
    descriptionEn: 'Call Ace and draw an Ace (7.69%).',
    category: 'Kunststücke',
    rewardLabel: 'Würfel-Skin: Velvet Plum',
    rewardLabelEn: 'Dice Skin: Velvet Plum',
  },
  {
    id: 'card_1_52',
    title: 'Eins zu Zweiundfünfzig',
    titleEn: 'One in Fifty-Two',
    description: 'Triff eine einzige exakte Karte aus dem 52er-Blatt (1 : 52).',
    descriptionEn: 'Hit a single exact card from the 52-card deck (1 : 52).',
    category: 'Kunststücke',
    rewardLabel: 'Theme: Graphit & Violett + Titel: 1:52',
    rewardLabelEn: 'Theme: Graphite & Plum + Title: 1:52',
  },
  {
    id: 'coin_same_3',
    title: 'Dreierpasch',
    titleEn: 'Triple Streak',
    description: 'Triff 3× hintereinander dasselbe beim Münzwurf (Kopf oder Zahl).',
    descriptionEn: 'Hit the same coin side 3× in a row (Heads or Tails).',
    category: 'Kunststücke',
    rewardLabel: 'Münz-Skin: Satin Mint',
    rewardLabelEn: 'Coin Skin: Satin Mint',
  },
  {
    id: 'coin_same_5',
    title: 'Fünfer-Serie',
    titleEn: 'Five-in-a-Row',
    description: 'Triff 5× hintereinander dasselbe beim Münzwurf (1 : 32).',
    descriptionEn: 'Hit the same coin side 5× in a row (1 : 32).',
    category: 'Kunststücke',
    rewardLabel: 'Titel: 5er-Serie',
    rewardLabelEn: 'Title: 5-Streak',
  },
  {
    id: 'coin_same_10',
    title: 'Zehner-Serie',
    titleEn: 'Ten-in-a-Row',
    description: 'Triff 10× hintereinander dasselbe beim Münzwurf (1 : 1.024).',
    descriptionEn: 'Hit the same coin side 10× in a row (1 : 1,024).',
    category: 'Kunststücke',
    rewardLabel: 'Titel: 10er-Serie',
    rewardLabelEn: 'Title: 10-Streak',
  },
  {
    id: 'coin_same_25',
    title: 'Chaos',
    titleEn: 'Chaos',
    description: 'Triff 25× hintereinander dasselbe beim Münzwurf (ca. 1 : 33,5 Mio. – irgendwas ist kaputt).',
    descriptionEn: 'Hit the same coin side 25× in a row (~1 : 33.5M – something is broken).',
    category: 'Kunststücke',
    rewardLabel: 'Titel: Chaos',
    rewardLabelEn: 'Title: Chaos',
  },

  // C. Run-Stil & Mut
  {
    id: 'style_allrounder',
    title: 'Allrounder',
    titleEn: 'Allrounder',
    description: 'Triff Münze, Würfel und Karte innerhalb eines einzigen Runs.',
    descriptionEn: 'Win a Coin, Dice, and Card move within a single run.',
    category: 'Run-Stil',
    rewardLabel: 'Kartenrücken: WATO-Monogramm',
    rewardLabelEn: 'Card Back: WATO Monogram',
  },
  {
    id: 'style_marathon',
    title: 'Marathon',
    titleEn: 'Marathon',
    description: 'Schaffe 8 erfolgreiche Züge in einem einzigen Run.',
    descriptionEn: 'Reach 8 successful moves in a single run.',
    category: 'Run-Stil',
    rewardLabel: 'Titel: Marathon',
    rewardLabelEn: 'Title: Marathon',
  },
  {
    id: 'style_full_throttle',
    title: 'Vollgas',
    titleEn: 'Full Throttle',
    description: 'Falle gleich mit dem ersten Zug unter 5 % (z. B. W20 oder 1 : 52).',
    descriptionEn: 'Drop under 5% on your very first move (e.g. d20 or 1:52).',
    category: 'Run-Stil',
    rewardLabel: 'Titel: Vollgas',
    rewardLabelEn: 'Title: Full Throttle',
  },
  {
    id: 'style_blitz_1',
    title: 'Blitzschlag',
    titleEn: 'Lightning Strike',
    description: 'Erreiche unter 1 % in höchstens 2 Zügen.',
    descriptionEn: 'Reach under 1% in 2 moves or fewer.',
    category: 'Run-Stil',
    rewardLabel: 'Titel: Blitzschlag',
    rewardLabelEn: 'Title: Lightning',
  },
  {
    id: 'style_precision_01',
    title: 'Präzisionsschlag',
    titleEn: 'Precision Strike',
    description: 'Erreiche unter 0,1 % in höchstens 3 Zügen.',
    descriptionEn: 'Reach under 0.1% in 3 moves or fewer.',
    category: 'Run-Stil',
    rewardLabel: 'Titel: Präzision',
    rewardLabelEn: 'Title: Precision',
  },
  {
    id: 'style_cool_head',
    title: 'Kühler Kopf',
    titleEn: 'Cool Head',
    description: 'Überlebe 3 Züge in einem Run, die jeweils mindestens 50 % Chance hatten.',
    descriptionEn: 'Survive 3 moves in a run that each had at least 50% odds.',
    category: 'Run-Stil',
    rewardLabel: 'Münzwurf: X× Wurf (Wunschfolge)',
    rewardLabelEn: 'Coin Flip: X× Flip (Custom Streak)',
  },
  {
    id: 'style_risk_taker',
    title: 'Risikofreude',
    titleEn: 'Risk Taker',
    description: 'Triff 3 Züge in Folge mit jeweils höchstens 25 % Einzelchance.',
    descriptionEn: 'Hit 3 moves in a row each with at most 25% single-move odds.',
    category: 'Run-Stil',
    rewardLabel: 'Titel: Risiko',
    rewardLabelEn: 'Title: Risk',
  },
  {
    id: 'style_top100',
    title: 'Top-100-Anwärter',
    titleEn: 'Top 100 Contender',
    description: 'Platziere einen Run in den Top 100 der Bestenliste.',
    descriptionEn: 'Place a run inside the Top 100 of the leaderboard.',
    category: 'Run-Stil',
    rewardLabel: 'Titel: Top 100',
    rewardLabelEn: 'Title: Top 100',
  },

  // D. Ausdauer & Sammlung
  {
    id: 'meta_runs_5',
    title: 'Aufwärmen',
    titleEn: 'Warm Up',
    description: 'Schließe 5 Runs ab.',
    descriptionEn: 'Complete 5 runs.',
    category: 'Ausdauer',
    rewardLabel: 'Münzwurf: 2× Wurf in Folge',
    rewardLabelEn: 'Coin Flip: 2× Flip Sequence',
  },
  {
    id: 'meta_runs_25',
    title: 'Dauerbrenner',
    titleEn: 'Endurance',
    description: 'Schließe 25 Runs ab.',
    descriptionEn: 'Complete 25 runs.',
    category: 'Ausdauer',
    rewardLabel: 'Münzwurf: 3× Wurf in Folge',
    rewardLabelEn: 'Coin Flip: 3× Flip Sequence',
  },
  {
    id: 'meta_runs_100',
    title: 'Veteran',
    titleEn: 'Veteran',
    description: 'Schließe 100 Runs ab.',
    descriptionEn: 'Complete 100 runs.',
    category: 'Ausdauer',
    rewardLabel: 'Titel: Veteran',
    rewardLabelEn: 'Title: Veteran',
  },
  {
    id: 'meta_runs_1000',
    title: 'Großmeister',
    titleEn: 'Grandmaster',
    description: 'Schließe 1.000 Runs ab.',
    descriptionEn: 'Complete 1,000 runs.',
    category: 'Ausdauer',
    rewardLabel: 'Titel: Großmeister',
    rewardLabelEn: 'Title: Grandmaster',
  },
  {
    id: 'meta_runs_10000',
    title: 'Unsterblich',
    titleEn: 'Immortal',
    description: 'Schließe 10.000 Runs ab.',
    descriptionEn: 'Complete 10,000 runs.',
    category: 'Ausdauer',
    rewardLabel: 'Titel: Unsterblich',
    rewardLabelEn: 'Title: Immortal',
  },
  {
    id: 'meta_hits_100',
    title: '100 Treffer',
    titleEn: '100 Hits',
    description: 'Sammle insgesamt 100 richtige Vorhersagen über alle Runs.',
    descriptionEn: 'Collect 100 correct predictions across all runs.',
    category: 'Ausdauer',
    rewardLabel: 'Titel: 100 Treffer',
    rewardLabelEn: 'Title: 100 Hits',
  },
  {
    id: 'meta_collector_10',
    title: 'Sammler',
    titleEn: 'Collector',
    description: 'Schalte mindestens 10 Erfolge frei (schaltet auch das UI-Studio frei).',
    descriptionEn: 'Unlock at least 10 achievements (also unlocks the UI Studio).',
    category: 'Ausdauer',
    rewardLabel: 'UI-Studio (Stufenlose Anpassung)',
    rewardLabelEn: 'UI Studio (Custom Styling)',
  },
]

export const DEFAULT_COSMETICS: PlayerCosmetics = {
  theme: 'vintage-rose',
  coinSkin: 'brushed-rose',
  diceSkin: 'studio-glass',
  cardBack: 'minimal-52',
  charm: 'none',
  badge: '',
  customStudio: {
    enabled: false,
    accentHex: '#dfa5b1',
    glassOpacity: 0.58,
    glassBlur: 22,
  },
}

export const DEFAULT_PROFILE: PlayerProfile = {
  unlockedIds: [],
  stats: {
    runsPlayed: 0,
    totalHits: 0,
    bestProbability: null,
    totalMoves: 0,
    sumStepProbability: 0,
  },
  cosmetics: DEFAULT_COSMETICS,
}

export interface CosmeticOption<T extends string> {
  id: T
  label: string
  labelEn?: string
  unlockBy?: string
}

export const THEME_OPTIONS: CosmeticOption<ThemeId>[] = [
  { id: 'vintage-rose', label: 'Vintage Rosé & Mint (Standard)', labelEn: 'Vintage Rosé & Mint (Default)' },
  { id: 'obsidian-ice', label: 'Obsidian & Eisblau', labelEn: 'Obsidian & Ice Blue', unlockBy: 'prob_1' },
  { id: 'midnight-champagne', label: 'Mitternacht & Champagner', labelEn: 'Midnight & Champagne', unlockBy: 'prob_0_1' },
  { id: 'graphite-plum', label: 'Graphit & Violett', labelEn: 'Graphite & Plum', unlockBy: 'card_1_52' },
]

export const COIN_SKIN_OPTIONS: CosmeticOption<CoinSkinId>[] = [
  { id: 'brushed-rose', label: 'Brushed Rosé (Standard)', labelEn: 'Brushed Rosé (Default)' },
  { id: 'satin-mint', label: 'Satin Mint', unlockBy: 'coin_same_3' },
  { id: 'frosted-pearl', label: 'Frosted Pearl', unlockBy: 'dice_w20' },
  { id: 'obsidian-gold', label: 'Obsidian Gold-Rim', unlockBy: 'prob_0_01' },
]

export const DICE_SKIN_OPTIONS: CosmeticOption<DiceSkinId>[] = [
  { id: 'studio-glass', label: 'Studio Glass (Standard)', labelEn: 'Studio Glass (Default)' },
  { id: 'mint-etched', label: 'Mint-Etched', unlockBy: 'prob_10' },
  { id: 'velvet-plum', label: 'Velvet Plum', unlockBy: 'card_ace' },
  { id: 'chrome-edge', label: 'Chrome Edge', unlockBy: 'dice_w20_double' },
]

export const CARD_BACK_OPTIONS: CosmeticOption<CardBackId>[] = [
  { id: 'minimal-52', label: 'Minimal 52er (Standard)', labelEn: 'Minimal 52 (Default)' },
  { id: 'geo-grid', label: 'Geo-Gitter', labelEn: 'Geo Grid', unlockBy: 'prob_25' },
  { id: 'diagonal-lines', label: 'Diagonal-Linien', labelEn: 'Diagonal Lines', unlockBy: 'dice_w6' },
  { id: 'wato-monogram', label: 'WATO-Monogramm', labelEn: 'WATO Monogram', unlockBy: 'style_allrounder' },
]

export const CHARM_OPTIONS: CosmeticOption<CharmId>[] = [
  { id: 'none', label: 'Standard-Cursor', labelEn: 'Default Cursor' },
  { id: 'lucky-cat', label: 'Winkekatze', labelEn: 'Lucky Cat', unlockBy: 'coin_same_3' },
  { id: 'horseshoe', label: 'Hufeisen', labelEn: 'Horseshoe', unlockBy: 'dice_w6' },
  { id: 'clover', label: 'Vierblatt-Klee', labelEn: 'Four-Leaf Clover', unlockBy: 'prob_10' },
  { id: 'fortune-coin', label: 'W', labelEn: 'W', unlockBy: 'coin_same_5' },
  { id: 'rabbit-foot', label: 'Hasenpfote', labelEn: 'Rabbit Foot', unlockBy: 'prob_1' },
]

export const BADGE_OPTIONS: CosmeticOption<string>[] = [
  { id: '', label: 'Kein Titel', labelEn: 'No Title' },
  { id: 'W4-Ass', label: 'W4-Ass', labelEn: 'd4 Ace', unlockBy: 'dice_w4' },
  { id: 'Symbol-Jäger', label: 'Symbol-Jäger', labelEn: 'Suit Hunter', unlockBy: 'card_suit' },
  { id: '5er-Serie', label: '5er-Serie', labelEn: '5-Streak', unlockBy: 'coin_same_5' },
  { id: '10er-Serie', label: '10er-Serie', labelEn: '10-Streak', unlockBy: 'coin_same_10' },
  { id: 'Vollgas', label: 'Vollgas', labelEn: 'Full Throttle', unlockBy: 'style_full_throttle' },
  { id: 'Blitzschlag', label: 'Blitzschlag', labelEn: 'Lightning', unlockBy: 'style_blitz_1' },
  { id: 'Präzision', label: 'Präzision', labelEn: 'Precision', unlockBy: 'style_precision_01' },
  { id: 'Risiko', label: 'Risiko', labelEn: 'Risk', unlockBy: 'style_risk_taker' },
  { id: 'Unterm Radar', label: 'Unterm Radar', labelEn: 'Under Radar', unlockBy: 'prob_5' },
  { id: '1:52', label: '1:52', unlockBy: 'card_1_52' },
  { id: 'Marathon', label: 'Marathon', unlockBy: 'style_marathon' },
  { id: 'Top 100', label: 'Top 100', unlockBy: 'style_top100' },
  { id: '100 Treffer', label: '100 Treffer', labelEn: '100 Hits', unlockBy: 'meta_hits_100' },
  { id: 'Veteran', label: 'Veteran', unlockBy: 'meta_runs_100' },
  { id: 'Großmeister', label: 'Großmeister', labelEn: 'Grandmaster', unlockBy: 'meta_runs_1000' },
  { id: 'Unsterblich', label: 'Unsterblich', labelEn: 'Immortal', unlockBy: 'meta_runs_10000' },
  { id: '1:1M', label: '1:1M', unlockBy: 'prob_0_0001' },
  { id: 'Legende', label: 'Legende', labelEn: 'Legend', unlockBy: 'prob_0_00001' },
  { id: 'Chaos', label: 'Chaos', unlockBy: 'coin_same_25' },
]

export function getCoinUnlockState(unlockedIds: string[]): {
  can2x: boolean
  can3x: boolean
  canX: boolean
} {
  const set = new Set(unlockedIds)
  return {
    can2x: set.has('meta_runs_5') || set.has('prob_25'),
    can3x: set.has('meta_runs_25') || set.has('prob_10'),
    canX: set.has('style_cool_head') || set.has('prob_1'),
  }
}

export function getDiceUnlockState(unlockedIds: string[]): {
  canW4: boolean
  canW20: boolean
} {
  const set = new Set(unlockedIds)
  return {
    canW4: set.has('dice_w6') || set.has('prob_25'),
    canW20: set.has('dice_w4') || set.has('prob_10'),
  }
}

export function getCardUnlockState(unlockedIds: string[]): {
  canCategory: boolean
  canSuit: boolean
  canExact: boolean
} {
  const set = new Set(unlockedIds)
  return {
    canCategory: set.has('meta_runs_5') || set.has('prob_25'),
    canSuit: set.has('card_ace') || set.has('prob_10'),
    canExact: set.has('card_suit') || set.has('prob_5'),
  }
}

export function isStudioUnlocked(unlockedIds: string[]): boolean {
  return unlockedIds.includes('prob_0_1') || unlockedIds.includes('meta_collector_10')
}

export function evaluateTurnAchievements(
  profile: PlayerProfile,
  hitsInRun: RunStep[],
  latestStep: RunStep,
  cumulativeProbability: number,
): string[] {
  if (!latestStep.hit) return []
  const already = new Set(profile.unlockedIds)
  const newlyUnlocked: string[] = []

  const unlock = (id: string) => {
    if (!already.has(id)) {
      already.add(id)
      newlyUnlocked.push(id)
    }
  }

  // Wahrscheinlichkeits-Meilensteine
  if (cumulativeProbability < 0.25) unlock('prob_25')
  if (cumulativeProbability < 0.1) unlock('prob_10')
  if (cumulativeProbability < 0.05) unlock('prob_5')
  if (cumulativeProbability < 0.01) unlock('prob_1')
  if (cumulativeProbability < 0.001) unlock('prob_0_1')
  if (cumulativeProbability < 0.0001) unlock('prob_0_01')
  if (cumulativeProbability < 0.000001) unlock('prob_0_0001')
  if (cumulativeProbability < 0.0000001) unlock('prob_0_00001')

  // Münz-Kunststücke (homogene Serien: 3×, 5×, 10×, 25×, 100× dasselbe)
  if (latestStep.game === 'coin') {
    const streakMatch = latestStep.outcomeLabel.match(/^(\d+)\/(\d+)\s+(Kopf|Zahl)$/)
    let sameCount = 0
    if (streakMatch && streakMatch[1] === streakMatch[2]) {
      sameCount = Number(streakMatch[1])
    } else {
      const parts = latestStep.outcomeLabel.split(' → ')
      if (parts.length >= 2 && parts.every((p) => p === parts[0])) {
        sameCount = parts.length
      }
    }
    if (sameCount >= 3) unlock('coin_same_3')
    if (sameCount >= 5) unlock('coin_same_5')
    if (sameCount >= 10) unlock('coin_same_10')
    if (sameCount >= 25) unlock('coin_same_25')
  }

  // Würfel-Kunststücke
  if (latestStep.game === 'dice') {
    if (Math.abs(latestStep.stepProbability - 0.25) < 1e-9) unlock('dice_w4')
    if (Math.abs(latestStep.stepProbability - 1 / 6) < 1e-9) unlock('dice_w6')
    if (Math.abs(latestStep.stepProbability - 0.05) < 1e-9) unlock('dice_w20')

    if (hitsInRun.length >= 2) {
      const prev = hitsInRun[hitsInRun.length - 2]
      if (
        prev.game === 'dice' &&
        Math.abs(prev.stepProbability - 0.05) < 1e-9 &&
        Math.abs(latestStep.stepProbability - 0.05) < 1e-9
      ) {
        unlock('dice_w20_double')
      }
    }
  }

  // Karten-Kunststücke
  if (latestStep.game === 'card') {
    if (Math.abs(latestStep.stepProbability - 0.25) < 1e-9) unlock('card_suit')
    if (
      Math.abs(latestStep.stepProbability - 4 / 52) < 1e-9 &&
      latestStep.predictionLabel.includes('Ass')
    ) {
      unlock('card_ace')
    }
    if (Math.abs(latestStep.stepProbability - 1 / 52) < 1e-9) unlock('card_1_52')
  }

  // Run-Stil
  const gamesUsed = new Set<GameId>(hitsInRun.map((s) => s.game))
  if (gamesUsed.has('coin') && gamesUsed.has('dice') && gamesUsed.has('card')) {
    unlock('style_allrounder')
  }
  if (hitsInRun.length >= 8) unlock('style_marathon')
  if (hitsInRun.length === 1 && cumulativeProbability < 0.05) unlock('style_full_throttle')
  if (hitsInRun.length <= 2 && cumulativeProbability < 0.01) unlock('style_blitz_1')
  if (hitsInRun.length <= 3 && cumulativeProbability < 0.001) unlock('style_precision_01')
  if (hitsInRun.filter((s) => s.stepProbability >= 0.5).length >= 3) unlock('style_cool_head')

  if (hitsInRun.length >= 3) {
    const last3 = hitsInRun.slice(-3)
    if (last3.every((s) => s.stepProbability <= 0.250001)) {
      unlock('style_risk_taker')
    }
  }

  // Meta / Ausdauer (inkl. totalHits live)
  const projectedHits = profile.stats.totalHits + 1
  if (projectedHits >= 100) unlock('meta_hits_100')
  if (already.size >= 10) unlock('meta_collector_10')

  return newlyUnlocked
}

export function evaluateRunEndAchievements(
  profile: PlayerProfile,
  rank: number | null,
): string[] {
  const already = new Set(profile.unlockedIds)
  const newlyUnlocked: string[] = []

  const unlock = (id: string) => {
    if (!already.has(id)) {
      already.add(id)
      newlyUnlocked.push(id)
    }
  }

  if (rank !== null && rank <= 100) unlock('style_top100')
  if (profile.stats.runsPlayed >= 5) unlock('meta_runs_5')
  if (profile.stats.runsPlayed >= 25) unlock('meta_runs_25')
  if (profile.stats.runsPlayed >= 100) unlock('meta_runs_100')
  if (profile.stats.runsPlayed >= 1000) unlock('meta_runs_1000')
  if (profile.stats.runsPlayed >= 10000) unlock('meta_runs_10000')
  if (already.size >= 10) unlock('meta_collector_10')

  return newlyUnlocked
}
