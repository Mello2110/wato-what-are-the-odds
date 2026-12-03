import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import {
  evaluateCardDraw,
  evaluateCoinSequence,
  evaluateDiceRoll,
  formatOdds,
  formatPercent,
  getHeatLevel,
} from '../game/engine'
import { connectTwitchChat, parseChatCommand } from '../game/twitchChat'
import type { Lang } from '../game/i18n'
import type { GameId, RunStep } from '../game/types'
import { ProbabilityEmbers } from './ProbabilityEmbers'

interface TwitchOverlayProps {
  initialChannel: string
  transparent: boolean
  reducedMotion: boolean
  lang?: Lang
  onExitStreamMode?: () => void
}

const VOTE_OPTIONS: Record<GameId, { key: string; label: string; command: string }[]> = {
  coin: [
    { key: 'kopf', label: 'Kopf', command: '!kopf' },
    { key: 'zahl', label: 'Zahl', command: '!zahl' },
  ],
  dice: [
    { key: 'w6:1', label: 'W6: 1', command: '!1' },
    { key: 'w6:2', label: 'W6: 2', command: '!2' },
    { key: 'w6:3', label: 'W6: 3', command: '!3' },
    { key: 'w6:4', label: 'W6: 4', command: '!4' },
    { key: 'w6:5', label: 'W6: 5', command: '!5' },
    { key: 'w6:6', label: 'W6: 6', command: '!6' },
  ],
  card: [
    { key: 'rot', label: 'Rot', command: '!rot' },
    { key: 'schwarz', label: 'Schwarz', command: '!schwarz' },
    { key: 'bild', label: 'Bild', command: '!bild' },
    { key: 'ass', label: 'Ass', command: '!ass' },
  ],
}

export function TwitchOverlay({
  initialChannel,
  transparent,
  reducedMotion,
  lang = 'en',
  onExitStreamMode,
}: TwitchOverlayProps) {
  const isEn = lang === 'en'
  const [channelInput, setChannelInput] = useState(initialChannel)
  const [connectedChannel, setConnectedChannel] = useState(initialChannel)
  const [status, setStatus] = useState<'connecting' | 'connected' | 'disconnected' | 'error'>(
    initialChannel ? 'connecting' : 'disconnected',
  )
  const [game, setGame] = useState<GameId>('coin')
  const [probability, setProbability] = useState(1)
  const [history, setHistory] = useState<RunStep[]>([])
  const [votes, setVotes] = useState<Record<string, number>>({})
  const [secondsLeft, setSecondsLeft] = useState(12)
  const [autoLoop, setAutoLoop] = useState(Boolean(initialChannel))
  const [lastResult, setLastResult] = useState<string | null>(null)
  const [copiedUrl, setCopiedUrl] = useState(false)

  const votersRef = useRef<Set<string>>(new Set())

  const resolveRound = useCallback(
    (currentVotes: Record<string, number>, activeGame: GameId, currentProb: number) => {
      const options = VOTE_OPTIONS[activeGame]
      let winnerKey = options[0].key
      let maxVotes = -1
      for (const opt of options) {
        const count = currentVotes[opt.key] ?? 0
        if (count > maxVotes) {
          maxVotes = count
          winnerKey = opt.key
        }
      }

      let outcomeLabel = ''
      let predictionLabel = ''
      let stepProb = 0.5
      let hit = false

      if (activeGame === 'coin') {
        const pick = winnerKey === 'zahl' ? 'Zahl' : 'Kopf'
        const res = evaluateCoinSequence([[pick]])
        outcomeLabel = res.outcomeLabel
        predictionLabel = res.predictionLabel
        stepProb = res.probability
        hit = res.hit
      } else if (activeGame === 'dice') {
        const num = Number(winnerKey.split(':')[1] || '6')
        const res = evaluateDiceRoll(6, [num])
        outcomeLabel = res.outcomeLabel
        predictionLabel = res.predictionLabel
        stepProb = res.probability
        hit = res.hit
      } else {
        const res =
          winnerKey === 'schwarz'
            ? evaluateCardDraw({ type: 'color', colors: ['Schwarz'], categories: [], suits: [], ranks: [] })
            : winnerKey === 'bild'
              ? evaluateCardDraw({ type: 'category', colors: [], categories: ['Bild'], suits: [], ranks: [] })
              : winnerKey === 'ass'
                ? evaluateCardDraw({ type: 'category', colors: [], categories: ['Ass'], suits: [], ranks: [] })
                : evaluateCardDraw({ type: 'color', colors: ['Rot'], categories: [], suits: [], ranks: [] })
        outcomeLabel = res.outcomeLabel
        predictionLabel = res.predictionLabel
        stepProb = res.probability
        hit = res.hit
      }

      const nextProb = hit ? currentProb * stepProb : currentProb
      const step: RunStep = {
        id: `${Date.now()}`,
        game: activeGame,
        predictionLabel,
        outcomeLabel,
        stepProbability: stepProb,
        cumulativeProbability: nextProb,
        hit,
      }

      setLastResult(`${hit ? 'Treffer' : 'Daneben'}: Tipp ${predictionLabel} · Ergebnis ${outcomeLabel}`)
      votersRef.current.clear()
      setVotes({})
      setSecondsLeft(12)

      window.parent?.postMessage(
        {
          source: 'wato',
          type: hit ? 'turn' : 'run_end',
          game: activeGame,
          hit,
          probability: nextProb,
          predictionLabel,
          outcomeLabel,
        },
        '*',
      )

      if (hit) {
        setProbability(nextProb)
        setHistory((prev) => [...prev, step])
      } else {
        setProbability(1)
        setHistory([])
      }
    },
    [],
  )

  useEffect(() => {
    if (!connectedChannel) return
    const disconnect = connectTwitchChat(
      connectedChannel,
      (msg) => {
        const parsed = parseChatCommand(msg.text)
        if (!parsed) return

        if (parsed.kind === 'switch') {
          if (parsed.value === 'restart') {
            setProbability(1)
            setHistory([])
            votersRef.current.clear()
            setVotes({})
          } else if (parsed.value === 'coin' || parsed.value === 'dice' || parsed.value === 'card') {
            setGame(parsed.value)
            votersRef.current.clear()
            setVotes({})
          }
          return
        }

        const validKeys = VOTE_OPTIONS[game].map((o) => o.key)
        if (!validKeys.includes(parsed.value)) return
        if (votersRef.current.has(msg.username.toLowerCase())) return
        votersRef.current.add(msg.username.toLowerCase())
        setVotes((prev) => ({
          ...prev,
          [parsed.value]: (prev[parsed.value] ?? 0) + 1,
        }))
      },
      setStatus,
    )
    return disconnect
  }, [connectedChannel, game])

  useEffect(() => {
    if (!autoLoop) return
    const timer = window.setInterval(() => {
      setSecondsLeft((prev) => {
        if (prev <= 1) {
          resolveRound(votes, game, probability)
          return 12
        }
        return prev - 1
      })
    }, 1000)
    return () => window.clearInterval(timer)
  }, [autoLoop, votes, game, probability, resolveRound])

  const obsUrl = useMemo(() => {
    const ch = encodeURIComponent(connectedChannel || channelInput || 'DEINKANAL')
    return `${window.location.origin}/?mode=twitch&channel=${ch}&transparent=1`
  }, [connectedChannel, channelInput])

  const heat = Math.min(1, getHeatLevel(probability) / 5)

  return (
    <div className={transparent ? 'obs-transparent-shell' : 'app-shell'}>
      {!transparent && (
        <header className="topbar">
          <div className="brand-link" style={{ cursor: 'default' }}>
            <img src="/logo-mark.svg" alt="" width={32} height={32} />
            <span>
              <span className="brand-title">
                {isEn ? 'WATO · Stream Mode' : 'WATO · Stream-Modus'}
              </span>
              <span className="brand-sub">Twitch Chat & OBS Overlay</span>
            </span>
          </div>
          {onExitStreamMode && (
            <button type="button" className="btn btn-secondary" onClick={onExitStreamMode}>
              {isEn ? 'Back to Game' : 'Zurück zum Spiel'}
            </button>
          )}
        </header>
      )}

      <main className="main-content">
        {!transparent && (
          <section className="panel panel-compact" style={{ marginBottom: 18 }}>
            <div className="stack-row" style={{ gap: 10 }}>
              <input
                type="text"
                className="text-input"
                style={{ flex: '1 1 200px' }}
                placeholder={isEn ? 'Twitch channel name' : 'Twitch-Kanalname'}
                value={channelInput}
                onChange={(e) => setChannelInput(e.target.value)}
                aria-label={isEn ? 'Twitch channel name' : 'Twitch-Kanalname'}
              />
              <button
                type="button"
                className="btn btn-primary"
                onClick={() => {
                  setConnectedChannel(channelInput.trim())
                  setAutoLoop(true)
                }}
                disabled={!channelInput.trim()}
              >
                {isEn ? 'Connect Chat' : 'Chat verbinden'}
              </button>
              <button
                type="button"
                className="btn btn-secondary"
                onClick={() => {
                  void navigator.clipboard?.writeText(obsUrl)
                  setCopiedUrl(true)
                  window.setTimeout(() => setCopiedUrl(false), 2000)
                }}
              >
                {copiedUrl
                  ? isEn
                    ? 'OBS URL copied'
                    : 'OBS-URL kopiert'
                  : isEn
                    ? 'Copy OBS URL'
                    : 'OBS-URL kopieren'}
              </button>
            </div>
            <p className="subtitle" style={{ marginTop: 10, fontSize: 12 }}>
              Status: <strong style={{ color: 'var(--mint)' }}>{status}</strong> ·{' '}
              {isEn ? 'Chat commands:' : 'Chat-Befehle:'}{' '}
              <span className="mono">!muenze</span>, <span className="mono">!wuerfel</span>,{' '}
              <span className="mono">!karte</span>, <span className="mono">!nochmal</span>
            </p>
          </section>
        )}

        <section
          className={`panel ${heat > 0 ? 'stage-heated' : ''}`}
          style={{ '--heat': heat, position: 'relative', overflow: 'hidden' } as React.CSSProperties}
        >
          <ProbabilityEmbers probability={probability} reducedMotion={reducedMotion} />
          <div className="stage-content" style={{ width: '100%' }}>
            <div className="stack-row" style={{ justifyContent: 'space-between', marginBottom: 14 }}>
              <div>
                <h1 className="h2" style={{ marginBottom: 2 }}>
                  {game === 'coin'
                    ? isEn
                      ? 'Coin Flip'
                      : 'Münzwurf'
                    : game === 'dice'
                      ? isEn
                        ? 'Dice Roll (d6)'
                        : 'Würfelwurf (W6)'
                      : isEn
                        ? 'Card Draw'
                        : 'Kartenziehen'}
                </h1>
                <div className="mono" style={{ fontSize: 13, color: 'var(--text-muted)' }}>
                  {autoLoop
                    ? isEn
                      ? `Voting ends in ${secondsLeft}s`
                      : `Abstimmung endet in ${secondsLeft}s`
                    : isEn
                      ? 'Manual round'
                      : 'Manuelle Runde'}
                </div>
              </div>
              <div style={{ textAlign: 'right' }}>
                <div className="prob-value" style={{ fontSize: 24 }}>
                  {formatPercent(probability)}
                </div>
                <div className="prob-odds" style={{ fontSize: 13 }}>
                  {formatOdds(probability)}
                </div>
              </div>
            </div>

            {lastResult && (
              <div className="result-banner hit" role="status" style={{ marginBottom: 14 }}>
                <span>{lastResult}</span>
              </div>
            )}

            <div className="choice-grid" style={{ marginBottom: 16 }}>
              {VOTE_OPTIONS[game].map((opt) => (
                <div key={opt.key} className="sequence-item" style={{ flex: '1 1 130px' }}>
                  <div>
                    <div style={{ fontWeight: 600 }}>{opt.label}</div>
                    <div className="mono" style={{ fontSize: 12, color: 'var(--accent)' }}>
                      {opt.command}
                    </div>
                  </div>
                  <span className="mono" style={{ fontWeight: 700, color: 'var(--mint)' }}>
                    {votes[opt.key] ?? 0}
                  </span>
                </div>
              ))}
            </div>

            {!transparent && (
              <div className="stack-row" style={{ justifyContent: 'space-between' }}>
                <div className="segmented">
                  {(['coin', 'dice', 'card'] as const).map((g) => (
                    <button
                      key={g}
                      type="button"
                      className={`segmented-btn ${game === g ? 'active' : ''}`}
                      onClick={() => {
                        setGame(g)
                        votersRef.current.clear()
                        setVotes({})
                      }}
                    >
                      {g === 'coin'
                        ? isEn
                          ? 'Coin'
                          : 'Münze'
                        : g === 'dice'
                          ? isEn
                            ? 'Dice'
                            : 'Würfel'
                          : isEn
                            ? 'Card'
                            : 'Karte'}
                    </button>
                  ))}
                </div>
                <button
                  type="button"
                  className="btn btn-primary"
                  onClick={() => resolveRound(votes, game, probability)}
                >
                  {isEn ? 'Resolve Now' : 'Jetzt auswerten'}
                </button>
              </div>
            )}

            {history.length > 0 && (
              <div className="history-strip">
                {history.map((s, idx) => (
                  <span key={s.id} className="history-chip hit">
                    #{idx + 1} {s.outcomeLabel}
                  </span>
                ))}
              </div>
            )}
          </div>
        </section>
      </main>
    </div>
  )
}
