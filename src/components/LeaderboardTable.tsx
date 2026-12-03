import { formatOdds, formatPercent } from '../game/engine'
import { TRANSLATIONS, type Lang } from '../game/i18n'
import type { LeaderboardEntry } from '../game/types'

interface LeaderboardTableProps {
  entries: LeaderboardEntry[]
  highlightId?: string | null
  limit?: number
  page?: number
  pageSize?: number
  totalPages?: number
  totalCount?: number
  lang?: Lang
  onPageChange?: (nextPage: number) => void
  loading?: boolean
  error?: string | null
  onRetry?: () => void
  onSelectEntry?: (entry: LeaderboardEntry) => void
  onSelectPlayer?: (playerName: string) => void
}

export function LeaderboardTable({
  entries,
  highlightId = null,
  limit,
  page = 1,
  pageSize = 100,
  totalPages = 1,
  totalCount,
  lang = 'de',
  onPageChange,
  loading = false,
  error = null,
  onRetry,
  onSelectEntry,
  onSelectPlayer,
}: LeaderboardTableProps) {
  const t = TRANSLATIONS[lang]

  if (loading) {
    return (
      <p className="subtitle" style={{ padding: '12px 0' }} role="status">
        {t.loadingLeaderboard}
      </p>
    )
  }

  if (error) {
    return (
      <div className="result-banner miss" style={{ marginBottom: 0 }}>
        <span>{error}</span>
        {onRetry && (
          <button type="button" className="btn btn-secondary" onClick={onRetry}>
            {t.retry}
          </button>
        )}
      </div>
    )
  }

  const visible = typeof limit === 'number' ? entries.slice(0, limit) : entries
  const startRank = (page - 1) * pageSize

  if (visible.length === 0) {
    return (
      <p className="subtitle" style={{ padding: '12px 0' }}>
        {t.emptyLeaderboard}
      </p>
    )
  }

  return (
    <div>
      <table className="leaderboard-table">
        <thead>
          <tr>
            <th scope="col" style={{ width: 50 }}>
              #
            </th>
            <th scope="col">{t.colPlayer}</th>
            <th scope="col">{t.colChance}</th>
            <th scope="col" className="col-odds">
              {t.colOdds}
            </th>
            <th scope="col" style={{ width: 58 }}>
              {t.colMoves}
            </th>
          </tr>
        </thead>
        <tbody>
          {visible.map((entry, idx) => (
            <tr
              key={entry.id}
              className={[
                entry.id === highlightId ? 'highlight' : '',
                onSelectEntry ? 'leaderboard-row-clickable' : '',
              ]
                .filter(Boolean)
                .join(' ')}
              onClick={onSelectEntry ? () => onSelectEntry(entry) : undefined}
            >
              <td className="mono" style={{ color: 'var(--text-dim)' }}>
                {startRank + idx + 1}
              </td>
              <td>
                {onSelectPlayer ? (
                  <button
                    type="button"
                    className="leaderboard-player-btn"
                    onClick={(e) => {
                      e.stopPropagation()
                      onSelectPlayer(entry.playerName)
                    }}
                    aria-label={
                      lang === 'en'
                        ? `Inspect player profile of ${entry.playerName}`
                        : `Spielerprofil von ${entry.playerName} ansehen`
                    }
                  >
                    {entry.playerName}
                  </button>
                ) : (
                  <span>{entry.playerName}</span>
                )}
                {entry.badge && <span className="player-badge-tag">{entry.badge}</span>}
              </td>
              <td className="mono">
                {onSelectEntry ? (
                  <button
                    type="button"
                    className="leaderboard-entry-btn"
                    onClick={(e) => {
                      e.stopPropagation()
                      onSelectEntry(entry)
                    }}
                    aria-label={`Gewinnsequenz von ${entry.playerName} (${formatPercent(entry.probability)}) anzeigen`}
                  >
                    <span>{formatPercent(entry.probability)}</span>
                    <span className="mobile-odds-sub">{formatOdds(entry.probability)}</span>
                  </button>
                ) : (
                  <>
                    <div>{formatPercent(entry.probability)}</div>
                    <div className="mobile-odds-sub">{formatOdds(entry.probability)}</div>
                  </>
                )}
              </td>
              <td className="mono col-odds" style={{ color: 'var(--text-muted)' }}>
                {formatOdds(entry.probability)}
              </td>
              <td className="mono">{entry.steps}</td>
            </tr>
          ))}
        </tbody>
      </table>

      {onPageChange && totalPages > 1 && (
        <nav
          className="stack-row"
          style={{
            justifyContent: 'space-between',
            marginTop: 16,
            paddingTop: 14,
            borderTop: '1px solid var(--border)',
          }}
          aria-label="Bestenliste Seitennavigation"
        >
          <button
            type="button"
            className="btn btn-secondary"
            disabled={page <= 1}
            onClick={() => onPageChange(page - 1)}
          >
            {t.previousPage}
          </button>
          <span className="mono" style={{ fontSize: 13, color: 'var(--text-muted)' }}>
            {t.pageOf(page, totalPages)}
            {typeof totalCount === 'number'
              ? ` · ${t.entriesCount(totalCount.toLocaleString('de-DE'))}`
              : ''}
          </span>
          <button
            type="button"
            className="btn btn-secondary"
            disabled={page >= totalPages}
            onClick={() => onPageChange(page + 1)}
          >
            {t.nextPage}
          </button>
        </nav>
      )}
    </div>
  )
}
