import { useState, type ReactNode } from 'react'
import {
  CARD_RANKS,
  CARD_SUITS,
  evaluateCardDraw,
  formatOdds,
  formatPercent,
  getCardPredictionProbability,
  getHeatLevel,
  type CardPrediction,
} from '../game/engine'
import type { Lang } from '../game/i18n'
import type {
  Card,
  CardBackId,
  CardBetType,
  CardCategory,
  CardColor,
  CardRank,
  CardSuit,
} from '../game/types'
import { ProbabilityEmbers } from './ProbabilityEmbers'
import { GameActionButton } from './GameActionButton'

interface CardGameProps {
  disabled: boolean
  currentProbability: number
  reducedMotion: boolean
  cardBack: CardBackId
  unlocks: {
    canCategory: boolean
    canSuit: boolean
    canExact: boolean
  }
  lang?: Lang
  runEndedControls?: ReactNode
  onQuickRestart?: () => void
  quickRestartLabel?: string
  onResult: (result: {
    predictionLabel: string
    outcomeLabel: string
    stepProbability: number
    hit: boolean
  }) => void
}

function SuitIcon({ suit, size = 16 }: { suit: CardSuit; size?: number }) {
  if (suit === 'Herz') {
    return (
      <svg width={size} height={size} viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
        <path d="M12 21.35l-1.45-1.32C5.4 15.36 2 12.28 2 8.5 2 5.42 4.42 3 7.5 3c1.74 0 3.41.81 4.5 2.09C13.09 3.81 14.76 3 16.5 3 19.58 3 22 5.42 22 8.5c0 3.78-3.4 6.86-8.55 11.54L12 21.35z" />
      </svg>
    )
  }
  if (suit === 'Karo') {
    return (
      <svg width={size} height={size} viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
        <path d="M12 2L20 12L12 22L4 12Z" />
      </svg>
    )
  }
  if (suit === 'Pik') {
    return (
      <svg width={size} height={size} viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
        <path d="M12 2C9 6.5 4 9.8 4 14a4.5 4.5 0 0 0 7.1 3.6L9.8 21h4.4l-1.3-3.4A4.5 4.5 0 0 0 20 14c0-4.2-5-7.5-8-12z" />
      </svg>
    )
  }
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
      <path d="M12 3a4 4 0 0 0-3.3 6.3A4.2 4.2 0 0 0 4 13.5 4.2 4.2 0 0 0 10.6 17L9.5 21h5l-1.1-4A4.2 4.2 0 0 0 20 13.5a4.2 4.2 0 0 0-4.7-4.2A4 4 0 0 0 12 3z" />
    </svg>
  )
}

function shortRank(rank: CardRank): string {
  if (rank === 'Bube') return 'B'
  if (rank === 'Dame') return 'D'
  if (rank === 'König') return 'K'
  if (rank === 'Ass') return 'A'
  return rank
}

function toggleItem<T>(list: T[], item: T): T[] {
  return list.includes(item) ? list.filter((x) => x !== item) : [...list, item]
}

export function CardGame({
  disabled,
  currentProbability,
  reducedMotion,
  cardBack,
  unlocks,
  lang = 'en',
  runEndedControls,
  onQuickRestart,
  quickRestartLabel,
  onResult,
}: CardGameProps) {
  const [betType, setBetType] = useState<CardBetType>('color')
  const [colors, setColors] = useState<CardColor[]>(['Rot'])
  const [categories, setCategories] = useState<CardCategory[]>(['Zahl'])
  const [suits, setSuits] = useState<CardSuit[]>(['Herz'])
  const [ranks, setRanks] = useState<CardRank[]>(['Ass'])
  const [lastCard, setLastCard] = useState<Card | null>(null)
  const [drawKey, setDrawKey] = useState<number>(0)

  const prediction: CardPrediction = { type: betType, colors, categories, suits, ranks }
  const previewProb = getCardPredictionProbability(prediction)
  const isValid = previewProb > 0

  const handlePlay = () => {
    if (disabled || !isValid) return
    const res = evaluateCardDraw(prediction)
    setLastCard(res.card)
    setDrawKey((k) => k + 1)
    onResult({
      predictionLabel: res.predictionLabel,
      outcomeLabel: res.outcomeLabel,
      stepProbability: res.probability,
      hit: res.hit,
    })
  }

  const isEn = lang === 'en'
  const colorLabel = (c: CardColor) => (isEn ? (c === 'Rot' ? 'Red' : 'Black') : c)
  const suitLabel = (s: CardSuit) =>
    isEn
      ? { Herz: 'Hearts', Karo: 'Diamonds', Pik: 'Spades', Kreuz: 'Clubs' }[s]
      : s
  const heat = Math.min(1, getHeatLevel(currentProbability) / 5)

  return (
    <div>
      <div
        className={`stage-box ${heat > 0 ? 'stage-heated' : ''}`}
        style={{ '--heat': heat } as React.CSSProperties}
        aria-live="polite"
      >
        <ProbabilityEmbers probability={currentProbability} reducedMotion={reducedMotion} />
        <div className="stage-content">
          {lastCard ? (
            <div
              key={drawKey}
              className={`playing-card anim-card ${lastCard.color === 'Rot' ? 'red' : ''}`}
              aria-label={
                isEn
                  ? `Drawn card: ${suitLabel(lastCard.suit)} ${lastCard.rank}`
                  : `Gezogene Karte: ${lastCard.suit} ${lastCard.rank}`
              }
            >
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <span className="mono">{shortRank(lastCard.rank)}</span>
                <SuitIcon suit={lastCard.suit} size={14} />
              </div>
              <div style={{ display: 'flex', justifyContent: 'center' }}>
                <SuitIcon suit={lastCard.suit} size={28} />
              </div>
              <div
                style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  transform: 'rotate(180deg)',
                }}
              >
                <span className="mono">{shortRank(lastCard.rank)}</span>
                <SuitIcon suit={lastCard.suit} size={14} />
              </div>
            </div>
          ) : (
            <div
              className={`playing-card-back back-${cardBack}`}
              aria-label={isEn ? 'Face-down 52-card deck' : 'Verdecktes 52er-Kartenblatt'}
            >
              {cardBack === 'wato-monogram' ? 'WATO' : isEn ? '52' : '52er'}
            </div>
          )}
        </div>
      </div>

      <div style={{ marginBottom: 18 }}>
        <div className="field-label" id="card-bet-label">
          {isEn ? 'Category (52-card deck)' : 'Kategorie (52er-Blatt)'}
        </div>
        <div
          className="segmented"
          style={{ flexWrap: 'wrap' }}
          role="tablist"
          aria-labelledby="card-bet-label"
        >
          {(
            [
              {
                id: 'color' as const,
                label: isEn ? 'Red / Black' : 'Rot / Schwarz',
                unlocked: true,
              },
              {
                id: 'category' as const,
                label: isEn ? 'Face / Number / Ace' : 'Bild / Zahl / Ass',
                unlocked: unlocks.canCategory,
              },
              {
                id: 'suit' as const,
                label: isEn ? 'Suit' : 'Symbol',
                unlocked: unlocks.canSuit,
              },
              {
                id: 'exact' as const,
                label: isEn ? 'Exact Card (1:52)' : 'Exakte Karte (1:52)',
                unlocked: unlocks.canExact,
              },
            ]
          )
            .filter((item) => item.unlocked)
            .map((item) => (
              <button
                key={item.id}
                type="button"
                role="tab"
                aria-selected={betType === item.id}
                className={`segmented-btn ${betType === item.id ? 'active' : ''}`}
                onClick={() => setBetType(item.id)}
                disabled={disabled}
              >
                {item.label}
              </button>
            ))}
        </div>
      </div>

      <div style={{ marginBottom: 22 }}>
        <div className="field-label">
          {isEn
            ? 'Your Prediction (multi-select allowed)'
            : 'Deine Vorhersage (Mehrfachauswahl möglich)'}
        </div>

        {betType === 'color' && (
          <div className="choice-grid" role="group" aria-label={isEn ? 'Card color' : 'Kartenfarbe'}>
            {(['Rot', 'Schwarz'] as const).map((c) => {
              const selected = colors.includes(c)
              return (
                <button
                  key={c}
                  type="button"
                  aria-pressed={selected}
                  className={`choice-btn ${selected ? 'selected' : ''}`}
                  onClick={() => setColors((prev) => toggleItem(prev, c))}
                  disabled={disabled}
                >
                  {colorLabel(c)}
                </button>
              )
            })}
          </div>
        )}

        {betType === 'category' && (
          <div
            className="choice-grid"
            role="group"
            aria-label={isEn ? 'Card category' : 'Kartenkategorie'}
          >
            {(['Zahl', 'Bild', 'Ass'] as const).map((cat) => {
              const selected = categories.includes(cat)
              return (
                <button
                  key={cat}
                  type="button"
                  aria-pressed={selected}
                  className={`choice-btn ${selected ? 'selected' : ''}`}
                  onClick={() => setCategories((prev) => toggleItem(prev, cat))}
                  disabled={disabled}
                >
                  {isEn
                    ? cat === 'Zahl'
                      ? 'Number (2–10)'
                      : cat === 'Bild'
                        ? 'Face (J, Q, K)'
                        : 'Ace'
                    : cat === 'Zahl'
                      ? 'Zahl (2–10)'
                      : cat === 'Bild'
                        ? 'Bild (B, D, K)'
                        : 'Ass'}
                </button>
              )
            })}
          </div>
        )}

        {betType === 'suit' && (
          <div className="choice-grid" role="group" aria-label={isEn ? 'Card suit' : 'Kartensymbol'}>
            {CARD_SUITS.map((s) => {
              const selected = suits.includes(s)
              return (
                <button
                  key={s}
                  type="button"
                  aria-pressed={selected}
                  className={`choice-btn stack-row ${selected ? 'selected' : ''}`}
                  onClick={() => setSuits((prev) => toggleItem(prev, s))}
                  disabled={disabled}
                >
                  <SuitIcon suit={s} size={15} />
                  <span>{suitLabel(s)}</span>
                </button>
              )
            })}
          </div>
        )}

        {betType === 'exact' && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
            <div>
              <div className="field-label" style={{ fontSize: 12 }}>
                {isEn ? `Suits (${suits.length}/4)` : `Symbole (${suits.length}/4)`}
              </div>
              <div className="choice-grid" role="group" aria-label={isEn ? 'Suits' : 'Symbole'}>
                {CARD_SUITS.map((s) => {
                  const selected = suits.includes(s)
                  return (
                    <button
                      key={s}
                      type="button"
                      aria-pressed={selected}
                      className={`choice-btn stack-row ${selected ? 'selected' : ''}`}
                      onClick={() => setSuits((prev) => toggleItem(prev, s))}
                      disabled={disabled}
                    >
                      <SuitIcon suit={s} size={14} />
                      <span>{suitLabel(s)}</span>
                    </button>
                  )
                })}
              </div>
            </div>
            <div>
              <div className="field-label" style={{ fontSize: 12 }}>
                {isEn ? `Ranks (${ranks.length}/13)` : `Werte (${ranks.length}/13)`}
              </div>
              <div
                className="choice-grid"
                role="group"
                aria-label={isEn ? 'Card ranks' : 'Kartenwerte'}
              >
                {CARD_RANKS.map((r) => {
                  const selected = ranks.includes(r)
                  return (
                    <button
                      key={r}
                      type="button"
                      aria-pressed={selected}
                      className={`choice-btn mono ${selected ? 'selected' : ''}`}
                      style={{ minWidth: 44, textAlign: 'center', padding: '7px 10px' }}
                      onClick={() => setRanks((prev) => toggleItem(prev, r))}
                      disabled={disabled}
                    >
                      {shortRank(r)}
                    </button>
                  )
                })}
              </div>
            </div>
          </div>
        )}
      </div>

      <div className="stack-row" style={{ justifyContent: 'space-between' }}>
        <span className="mono" style={{ fontSize: 13, color: 'var(--text-muted)' }}>
          {!isValid
            ? isEn
              ? 'Select at least 1 option'
              : 'Mindestens 1 Option wählen'
            : `${isEn ? 'Move odds' : 'Zug-Chance'}: ${formatPercent(previewProb)} (${formatOdds(previewProb)})`}
        </span>
        <div className="stack-row">
          {runEndedControls}
          <GameActionButton
            playLabel={isEn ? 'Draw Card' : 'Karte ziehen'}
            restartLabel={quickRestartLabel ?? (isEn ? 'Quick Restart' : 'Direkt neu starten')}
            isRestart={disabled}
            disabled={disabled || !isValid}
            onPlay={handlePlay}
            onRestart={onQuickRestart}
          />
        </div>
      </div>
    </div>
  )
}
