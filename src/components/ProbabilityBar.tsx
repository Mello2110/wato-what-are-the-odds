import { calculateRunRate, formatOdds, formatPercent } from '../game/engine'
import { TRANSLATIONS, type Lang } from '../game/i18n'
import type { RunStep } from '../game/types'
import { PixelIcon } from './PixelArt'

interface ProbabilityBarProps {
  probability: number
  history: RunStep[]
  lang?: Lang
  /** Optional explicit hit count for headless/Idle runs where full step history isn't stored. */
  hitCountOverride?: number
  /** Global Odds-Aura multiplier from the current manual cumulative probability. */
  oddsAuraMult?: number
  /** Whether Miss Shield is ready for a safe push. */
  shieldReady?: boolean
}

const MAX_VISIBLE_HISTORY = 24

export function ProbabilityBar({
  probability,
  history,
  lang = 'de',
  hitCountOverride,
  oddsAuraMult,
  shieldReady = false,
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
            {isEn ? 'Risk Bonus' : 'Risiko-Bonus'}
          </div>
          <div className="prob-rate mono">
            {hitCount === 0
              ? '×1,00'
              : `×${(1 + Math.min(3.5, rate.bitsPerMove * 0.24)).toFixed(2).replace('.', isEn ? '.' : ',')}`}
          </div>
          <div className="prob-rate-sub mono">
            {hitCount > 0
              ? `${formatOdds(rate.effectiveMoveProb)} · ${rate.bitsPerMove.toFixed(1).replace('.', isEn ? '.' : ',')} bit`
              : '\u00A0'}
          </div>
        </div>

        <div style={{ textAlign: 'right' }}>
          <div className="field-label" style={{ marginBottom: 4 }}>
            {t.oddsLabel}
          </div>
          <div className="prob-odds">{formatOdds(probability)}</div>
        </div>
      </div>

      {typeof oddsAuraMult === 'number' && (
        <div className={`px-aura-strip ${oddsAuraMult > 1.005 ? 'active' : ''}`}>
          <div className="stack-row" style={{ gap: 6 }}>
            <PixelIcon
              name="bolt"
              size={12}
              color={oddsAuraMult > 1.005 ? 'var(--accent-hover)' : 'var(--text-dim)'}
            />
            <span className="px-aura-label">
              {isEn ? 'Odds Aura' : 'Odds-Aura'}:{' '}
              <strong className="mono">
                ×{oddsAuraMult.toFixed(2).replace('.', isEn ? '.' : ',')}
              </strong>
            </span>
            <span className="px-aura-sub">
              {oddsAuraMult > 1.005
                ? isEn
                  ? '→ ALL machines (parked)'
                  : '→ ALLE Automaten (geparkt)'
                : isEn
                  ? 'Lower odds to boost all machines!'
                  : 'Drücke Chance runter für globalen Boost!'}
            </span>
          </div>
          {shieldReady && (
            <span className="px-shield-push-pill stack-row" style={{ gap: 4 }}>
              <PixelIcon name="shield" size={11} color="var(--mint)" />
              <span>{isEn ? 'Shield Ready · Safe Push' : 'Schild bereit · Sicherer Push'}</span>
            </span>
          )}
        </div>
      )}

      <div className="history-strip" aria-label={isEn ? 'Recent moves' : 'Bisherige Züge'}>
        {visibleHistory.length === 0 ? (
          <span className="history-chip" style={{ opacity: 0.45 }}>
            {isEn ? 'No moves yet' : 'Noch keine Züge'}
          </span>
        ) : (
          <>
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
          </>
        )}
      </div>
    </section>
  )
}
