import { useState, type ReactNode } from 'react'
import { evaluateDiceRoll, formatOdds, formatPercent, getHeatLevel } from '../game/engine'
import type { Lang } from '../game/i18n'
import type { DiceSides, DiceSkinId } from '../game/types'
import { ProbabilityEmbers } from './ProbabilityEmbers'
import { GameActionButton } from './GameActionButton'

interface DiceGameProps {
  disabled: boolean
  currentProbability: number
  reducedMotion: boolean
  diceSkin: DiceSkinId
  unlocks: {
    canW4: boolean
    canW20: boolean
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

export function DiceGame({
  disabled,
  currentProbability,
  reducedMotion,
  diceSkin,
  unlocks,
  lang = 'en',
  runEndedControls,
  onQuickRestart,
  quickRestartLabel,
  onResult,
}: DiceGameProps) {
  const [sides, setSides] = useState<DiceSides>(6)
  const [selectedValues, setSelectedValues] = useState<number[]>([6])
  const [lastOutcome, setLastOutcome] = useState<{ sides: DiceSides; value: number } | null>(null)
  const [rollKey, setRollKey] = useState<number>(0)

  const handleSidesChange = (nextSides: DiceSides) => {
    setSides(nextSides)
    setSelectedValues((prev) => {
      const filtered = prev.filter((v) => v <= nextSides)
      return filtered.length > 0 ? filtered : [nextSides]
    })
  }

  const toggleValue = (val: number) => {
    setSelectedValues((prev) => {
      if (prev.includes(val)) {
        return prev.filter((v) => v !== val)
      }
      return [...prev, val].sort((a, b) => a - b)
    })
  }

  const handlePlay = () => {
    if (disabled || selectedValues.length === 0) return
    const res = evaluateDiceRoll(sides, selectedValues)
    setLastOutcome({ sides, value: res.outcome })
    setRollKey((k) => k + 1)
    onResult({
      predictionLabel: res.predictionLabel,
      outcomeLabel: res.outcomeLabel,
      stepProbability: res.probability,
      hit: res.hit,
    })
  }

  const previewProb = selectedValues.length / sides
  const values = Array.from({ length: sides }, (_, i) => i + 1)
  const heat = Math.min(1, getHeatLevel(currentProbability) / 5)

  const availableSides: DiceSides[] = [
    ...(unlocks.canW4 ? ([4] as const) : []),
    6,
    ...(unlocks.canW20 ? ([20] as const) : []),
  ]

  const isEn = lang === 'en'
  const diePrefix = isEn ? 'd' : 'W'

  return (
    <div>
      <div
        className={`stage-box ${heat > 0 ? 'stage-heated' : ''}`}
        style={{ '--heat': heat } as React.CSSProperties}
        aria-live="polite"
      >
        <ProbabilityEmbers probability={currentProbability} reducedMotion={reducedMotion} />
        <div className="stage-content">
          <div key={rollKey} className={`die-box skin-${diceSkin} ${lastOutcome ? 'anim-dice' : ''}`}>
            <span>{lastOutcome ? lastOutcome.value : '?'}</span>
            <span className="die-sub">
              {lastOutcome ? `${diePrefix}${lastOutcome.sides}` : `${diePrefix}${sides}`}
            </span>
          </div>
        </div>
      </div>

      <div style={{ marginBottom: 18 }}>
        <div className="field-label" id="dice-type-label">
          {isEn ? 'Die Type' : 'Würfeltyp'}
        </div>
        <div className="segmented" role="tablist" aria-labelledby="dice-type-label">
          {availableSides.map((s) => (
            <button
              key={s}
              type="button"
              role="tab"
              aria-selected={sides === s}
              className={`segmented-btn ${sides === s ? 'active' : ''}`}
              onClick={() => handleSidesChange(s)}
              disabled={disabled}
            >
              {diePrefix}
              {s} ({s} {isEn ? 'sides' : 'Seiten'})
            </button>
          ))}
        </div>
      </div>

      <div style={{ marginBottom: 22 }}>
        <div className="field-label" id="dice-values-label">
          {isEn
            ? `Your Prediction (multi-select · ${selectedValues.length}/${sides})`
            : `Deine Vorhersage (Mehrfachauswahl möglich · ${selectedValues.length}/${sides})`}
        </div>
        <div className="choice-grid" role="group" aria-labelledby="dice-values-label">
          {values.map((v) => {
            const selected = selectedValues.includes(v)
            return (
              <button
                key={v}
                type="button"
                aria-pressed={selected}
                className={`choice-btn mono ${selected ? 'selected' : ''}`}
                style={{ minWidth: 44, textAlign: 'center' }}
                onClick={() => toggleValue(v)}
                disabled={disabled}
              >
                {v}
              </button>
            )
          })}
        </div>
      </div>

      <div className="stack-row" style={{ justifyContent: 'space-between' }}>
        <span className="mono" style={{ fontSize: 13, color: 'var(--text-muted)' }}>
          {selectedValues.length === 0
            ? isEn
              ? 'Select at least 1 number'
              : 'Mindestens 1 Zahl wählen'
            : `${isEn ? 'Move odds' : 'Zug-Chance'}: ${formatPercent(previewProb)} (${formatOdds(previewProb)})`}
        </span>
        <div className="stack-row">
          {runEndedControls}
          <GameActionButton
            playLabel={isEn ? 'Roll Dice' : 'Würfeln'}
            restartLabel={quickRestartLabel ?? (isEn ? 'Quick Restart' : 'Direkt neu starten')}
            isRestart={disabled}
            disabled={disabled || selectedValues.length === 0}
            onPlay={handlePlay}
            onRestart={onQuickRestart}
          />
        </div>
      </div>
    </div>
  )
}
