import { useState, type ReactNode } from 'react'
import { evaluateCoinSequence, formatOdds, formatPercent, getHeatLevel } from '../game/engine'
import type { Lang } from '../game/i18n'
import type { CoinSide, CoinSkinId } from '../game/types'
import { ProbabilityEmbers } from './ProbabilityEmbers'
import { GameActionButton } from './GameActionButton'

interface CoinGameProps {
  disabled: boolean
  currentProbability: number
  reducedMotion: boolean
  coinSkin: CoinSkinId
  unlocks: {
    can2x: boolean
    can3x: boolean
    canX: boolean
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

type CoinMode = '1' | '2' | '3' | 'x'

export function CoinGame({
  disabled,
  currentProbability,
  reducedMotion,
  coinSkin,
  unlocks,
  lang = 'en',
  runEndedControls,
  onQuickRestart,
  quickRestartLabel,
  onResult,
}: CoinGameProps) {
  const [mode, setMode] = useState<CoinMode>('1')
  const [sequence, setSequence] = useState<CoinSide[][]>([['Kopf'], ['Kopf'], ['Kopf']])
  const [xCount, setXCount] = useState<number>(5)
  const [xSide, setXSide] = useState<CoinSide>('Kopf')
  const [lastOutcomes, setLastOutcomes] = useState<CoinSide[] | null>(null)
  const [rollKey, setRollKey] = useState<number>(0)

  const countNum = mode === '1' ? 1 : mode === '2' ? 2 : mode === '3' ? 3 : xCount
  const activePrediction: CoinSide[][] =
    mode === 'x'
      ? Array.from({ length: Math.max(2, Math.min(25, xCount)) }, () => [xSide])
      : sequence.slice(0, countNum)

  const isValid = activePrediction.every((slot) => slot.length > 0)
  const previewProb = activePrediction.reduce((acc, slot) => acc * (slot.length / 2), 1)

  const toggleSlotOption = (index: number, side: CoinSide) => {
    setSequence((prev) => {
      const next = prev.map((slot) => [...slot])
      const current = next[index]
      if (current.includes(side)) {
        next[index] = current.filter((s) => s !== side)
      } else {
        next[index] = [...current, side]
      }
      return next
    })
  }

  const handlePlay = () => {
    if (disabled || !isValid) return
    const res = evaluateCoinSequence(activePrediction)
    setLastOutcomes(res.outcomes)
    setRollKey((k) => k + 1)
    onResult({
      predictionLabel:
        mode === 'x' ? `${activePrediction.length}× ${xSide}` : res.predictionLabel,
      outcomeLabel:
        res.outcomes.length > 4
          ? `${res.outcomes.filter((o) => o === xSide).length}/${res.outcomes.length} ${xSide}`
          : res.outcomeLabel,
      stepProbability: res.probability,
      hit: res.hit,
    })
  }

  const isEn = lang === 'en'
  const sideLabel = (side: CoinSide) => (isEn ? (side === 'Kopf' ? 'Heads' : 'Tails') : side)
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
          {lastOutcomes ? (
            lastOutcomes.length <= 4 ? (
              <div key={rollKey} className="stack-row" style={{ justifyContent: 'center' }}>
                {lastOutcomes.map((side, idx) => (
                  <div
                    key={idx}
                    className={`coin-disc anim-coin skin-${coinSkin} ${side === 'Kopf' ? 'kopf' : 'zahl'}`}
                  >
                    {sideLabel(side)}
                  </div>
                ))}
              </div>
            ) : (
              <div
                key={rollKey}
                className="choice-grid anim-coin"
                style={{ justifyContent: 'center', maxWidth: 420 }}
              >
                {lastOutcomes.map((side, idx) => (
                  <span
                    key={idx}
                    className={`history-chip ${side === xSide ? 'hit' : 'miss'}`}
                  >
                    #{idx + 1} {sideLabel(side)}
                  </span>
                ))}
              </div>
            )
          ) : (
            <div
              className={`coin-disc skin-${coinSkin}`}
              aria-label={isEn ? 'No coin flip yet' : 'Noch kein Münzwurf'}
            >
              ?
            </div>
          )}
        </div>
      </div>

      <div style={{ marginBottom: 18 }}>
        <div className="field-label" id="coin-count-label">
          {isEn ? 'Consecutive Flips' : 'Anzahl Würfe in Folge'}
        </div>
        <div className="segmented" role="tablist" aria-labelledby="coin-count-label">
          <button
            type="button"
            role="tab"
            aria-selected={mode === '1'}
            className={`segmented-btn ${mode === '1' ? 'active' : ''}`}
            onClick={() => setMode('1')}
            disabled={disabled}
          >
            {isEn ? '1× Flip' : '1× Wurf'}
          </button>
          {unlocks.can2x && (
            <button
              type="button"
              role="tab"
              aria-selected={mode === '2'}
              className={`segmented-btn ${mode === '2' ? 'active' : ''}`}
              onClick={() => setMode('2')}
              disabled={disabled}
            >
              {isEn ? '2× Flip' : '2× Wurf'}
            </button>
          )}
          {unlocks.can3x && (
            <button
              type="button"
              role="tab"
              aria-selected={mode === '3'}
              className={`segmented-btn ${mode === '3' ? 'active' : ''}`}
              onClick={() => setMode('3')}
              disabled={disabled}
            >
              {isEn ? '3× Flip' : '3× Wurf'}
            </button>
          )}
          {unlocks.canX && (
            <button
              type="button"
              role="tab"
              aria-selected={mode === 'x'}
              className={`segmented-btn ${mode === 'x' ? 'active' : ''}`}
              onClick={() => setMode('x')}
              disabled={disabled}
            >
              {isEn ? 'X× Flip' : 'X× Wurf'}
            </button>
          )}
        </div>
      </div>

      {mode === 'x' ? (
        <div style={{ marginBottom: 22, display: 'flex', flexDirection: 'column', gap: 14 }}>
          <div>
            <label className="field-label" htmlFor="coin-x-count">
              {isEn
                ? `Streak Count (${xCount}× in a row)`
                : `Anzahl in Folge (${xCount}× hintereinander)`}
            </label>
            <div className="stack-row">
              <input
                id="coin-x-count"
                type="number"
                className="text-input mono"
                style={{ width: 96 }}
                min={2}
                max={25}
                value={xCount}
                disabled={disabled}
                onChange={(e) => {
                  const v = Math.max(2, Math.min(25, Number(e.target.value) || 2))
                  setXCount(v)
                }}
              />
              <div className="choice-grid">
                {[5, 10, 15, 20].map((preset) => (
                  <button
                    key={preset}
                    type="button"
                    className={`choice-btn mono ${xCount === preset ? 'selected' : ''}`}
                    onClick={() => setXCount(preset)}
                    disabled={disabled}
                  >
                    {preset}×
                  </button>
                ))}
              </div>
            </div>
          </div>

          <div>
            <div className="field-label">
              {isEn ? `Side for all ${xCount} flips` : `Seite für alle ${xCount} Würfe`}
            </div>
            <div className="choice-grid">
              {(['Kopf', 'Zahl'] as const).map((side) => (
                <button
                  key={side}
                  type="button"
                  aria-pressed={xSide === side}
                  className={`choice-btn ${xSide === side ? 'selected' : ''}`}
                  onClick={() => setXSide(side)}
                  disabled={disabled}
                >
                  {sideLabel(side)}
                </button>
              ))}
            </div>
          </div>
        </div>
      ) : (
        <div style={{ marginBottom: 22 }}>
          <div className="field-label">
            {isEn
              ? 'Your Prediction (multi-select allowed)'
              : 'Deine Vorhersage (Mehrfachauswahl möglich)'}
          </div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
            {activePrediction.map((slot, idx) => (
              <div key={idx} className="stack-row">
                {countNum > 1 && (
                  <span
                    className="mono"
                    style={{ width: 64, fontSize: 13, color: 'var(--text-dim)' }}
                  >
                    {isEn ? `Flip ${idx + 1}` : `Wurf ${idx + 1}`}
                  </span>
                )}
                <div
                  className="choice-grid"
                  role="group"
                  aria-label={isEn ? `Flip ${idx + 1}` : `Wurf ${idx + 1}`}
                >
                  {(['Kopf', 'Zahl'] as const).map((option) => {
                    const selected = slot.includes(option)
                    return (
                      <button
                        key={option}
                        type="button"
                        aria-pressed={selected}
                        className={`choice-btn ${selected ? 'selected' : ''}`}
                        onClick={() => toggleSlotOption(idx, option)}
                        disabled={disabled}
                      >
                        {sideLabel(option)}
                      </button>
                    )
                  })}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      <div className="stack-row" style={{ justifyContent: 'space-between' }}>
        <span className="mono" style={{ fontSize: 13, color: 'var(--text-muted)' }}>
          {!isValid
            ? isEn
              ? 'Pick at least 1 side per flip'
              : 'Mindestens 1 Seite pro Wurf wählen'
            : `${isEn ? 'Move odds' : 'Zug-Chance'}: ${formatPercent(previewProb)} (${formatOdds(previewProb)})`}
        </span>
        <div className="stack-row">
          {runEndedControls}
          <GameActionButton
            playLabel={isEn ? 'Flip Coin' : 'Münze werfen'}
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
