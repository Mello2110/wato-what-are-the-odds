import { formatOdds, formatPercent } from '../game/engine'
import { TRANSLATIONS, type Lang } from '../game/i18n'
import type { RunStep } from '../game/types'

interface ProbabilityBarProps {
  probability: number
  history: RunStep[]
  lang?: Lang
}

export function ProbabilityBar({ probability, history, lang = 'de' }: ProbabilityBarProps) {
  const t = TRANSLATIONS[lang]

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
        <div style={{ textAlign: 'right' }}>
          <div className="field-label" style={{ marginBottom: 4 }}>
            {t.oddsLabel}
          </div>
          <div className="prob-odds">{formatOdds(probability)}</div>
        </div>
      </div>

      {history.length > 0 && (
        <div className="history-strip" aria-label="Bisherige Züge">
          {history.map((step, index) => (
            <span
              key={step.id}
              className={`history-chip ${step.hit ? 'hit' : 'miss'}`}
              title={`Tipp: ${step.predictionLabel} | Ergebnis: ${step.outcomeLabel}`}
            >
              #{index + 1} {step.outcomeLabel}
            </span>
          ))}
        </div>
      )}
    </section>
  )
}
