import { calculateRunRate, formatOdds, formatPercent } from '../game/engine'
import { TRANSLATIONS, type Lang } from '../game/i18n'
import type { RunStep } from '../game/types'

interface ProbabilityBarProps {
  probability: number
  history: RunStep[]
  lang?: Lang
  /** Optional explicit hit count for headless/Idle runs where full step history isn't stored. */
  hitCountOverride?: number
}

const MAX_VISIBLE_HISTORY = 24

export function ProbabilityBar({
  probability,
  history,
  lang = 'de',
  hitCountOverride,
}: ProbabilityBarProps) {
  const t = TRANSLATIONS[lang]
  const isEn = lang === 'en'
  const hitCount = hitCountOverride ?? history.filter((s) => s.hit).length
  const rate = calculateRunRate(probability, hitCount)

  const visibleHistory =
    history.length > MAX_VISIBLE_HISTORY ? history.slice(-MAX_VISIBLE_HISTORY) : history
  const hiddenCount = history.length - visibleHistory.length

  return (
    <section
      className="prob-bar"
      aria-label={t.cumProb}
      aria-live="polite"
      aria-atomic="true"
    >
      <div className="prob-bar-main">
        <div>
          <div className="field-label" style={{ marginBottom: 4 }}>
            {t.cumProb}
          </div>
          <div className="prob-value">{formatPercent(probability)}</div>
        </div>

        <div style={{ textAlign: 'center' }}>
          <div className="field-label" style={{ marginBottom: 4 }}>
            {isEn ? 'Risk Rate' : 'Risiko-Rate'}
          </div>
          <div className="prob-rate mono">
            {hitCount === 0
              ? '—'
              : `${rate.bitsPerMove.toFixed(2).replace('.', isEn ? '.' : ',')} bit/${isEn ? 'move' : 'Zug'}`}
          </div>
          {hitCount > 0 && (
            <div className="prob-rate-sub mono">
              {isEn ? 'Avg' : 'Ø'} {formatPercent(rate.effectiveMoveProb)}
            </div>
          )}
        </div>

        <div style={{ textAlign: 'right' }}>
          <div className="field-label" style={{ marginBottom: 4 }}>
            {t.oddsLabel}
          </div>
          <div className="prob-odds">{formatOdds(probability)}</div>
        </div>
      </div>

      {visibleHistory.length > 0 && (
        <div className="history-strip" aria-label={isEn ? 'Recent moves' : 'Bisherige Züge'}>
          {hiddenCount > 0 && (
            <span className="history-chip" style={{ opacity: 0.7 }}>
              +{hiddenCount}
            </span>
          )}
          {visibleHistory.map((step, index) => (
            <span
              key={step.id}
              className={`history-chip ${step.hit ? 'hit' : 'miss'}`}
              title={`${t.tipLabel}: ${step.predictionLabel} | ${t.resultLabel}: ${step.outcomeLabel}`}
            >
              #{hiddenCount + index + 1} {step.outcomeLabel}
            </span>
          ))}
        </div>
      )}
    </section>
  )
}
