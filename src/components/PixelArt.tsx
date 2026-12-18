import type { IdleEra, TrophyId } from '../game/idleEngine'
import type { CoinSide } from '../game/types'

interface PixelCoinProps {
  side: CoinSide | null
  flipping?: boolean
  size?: number
  era?: IdleEra
}

export function PixelCoinSprite({ side, flipping = false, size = 84, era = 'kitchen' }: PixelCoinProps) {
  const palette =
    era === 'cosmic'
      ? { rim: '#6b3fa0', mid: '#c084fc', hi: '#f5d0fe', dark: '#2e1065', inner: '#fde047' }
      : era === 'gold'
        ? { rim: '#92400e', mid: '#f59e0b', hi: '#fef08a', dark: '#451a03', inner: '#fffbeb' }
        : era === 'velvet'
          ? { rim: '#9f1239', mid: '#fb7185', hi: '#ffe4e6', dark: '#4c0519', inner: '#fde68a' }
          : { rim: '#854d0e', mid: '#eab308', hi: '#fef9c3', dark: '#422006', inner: '#fef08a' }

  const isHeads = side !== 'Zahl'

  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 16 16"
      shapeRendering="crispEdges"
      className={`px-sprite ${flipping ? 'px-coin-spin' : ''}`}
      aria-hidden="true"
    >
      {/* Outer dark pixel outline */}
      <rect x="5" y="1" width="6" height="1" fill={palette.dark} />
      <rect x="3" y="2" width="2" height="1" fill={palette.dark} />
      <rect x="11" y="2" width="2" height="1" fill={palette.dark} />
      <rect x="2" y="3" width="1" height="2" fill={palette.dark} />
      <rect x="13" y="3" width="1" height="2" fill={palette.dark} />
      <rect x="1" y="5" width="1" height="6" fill={palette.dark} />
      <rect x="14" y="5" width="1" height="6" fill={palette.dark} />
      <rect x="2" y="11" width="1" height="2" fill={palette.dark} />
      <rect x="13" y="11" width="1" height="2" fill={palette.dark} />
      <rect x="3" y="13" width="2" height="1" fill={palette.dark} />
      <rect x="11" y="13" width="2" height="1" fill={palette.dark} />
      <rect x="5" y="14" width="6" height="1" fill={palette.dark} />

      {/* Main coin fill */}
      <rect x="5" y="2" width="6" height="12" fill={palette.mid} />
      <rect x="3" y="3" width="10" height="10" fill={palette.mid} />
      <rect x="2" y="5" width="12" height="6" fill={palette.mid} />

      {/* Top-left specular highlight rim */}
      <rect x="5" y="2" width="5" height="1" fill={palette.hi} />
      <rect x="3" y="3" width="2" height="1" fill={palette.hi} />
      <rect x="2" y="5" width="1" height="4" fill={palette.hi} />

      {/* Bottom-right shadow bevel */}
      <rect x="6" y="13" width="5" height="1" fill={palette.rim} />
      <rect x="11" y="12" width="2" height="1" fill={palette.rim} />
      <rect x="13" y="7" width="1" height="4" fill={palette.rim} />

      {/* Inner engraved ring */}
      <rect x="5" y="4" width="6" height="1" fill={palette.rim} />
      <rect x="4" y="5" width="1" height="6" fill={palette.rim} />
      <rect x="11" y="5" width="1" height="6" fill={palette.rim} />
      <rect x="5" y="11" width="6" height="1" fill={palette.rim} />

      {/* Center emblem: Crown (Kopf) vs Star/1 (Zahl) */}
      {isHeads ? (
        <>
          <rect x="6" y="6" width="1" height="1" fill={palette.inner} />
          <rect x="8" y="5" width="1" height="2" fill={palette.inner} />
          <rect x="10" y="6" width="1" height="1" fill={palette.inner} />
          <rect x="6" y="7" width="5" height="3" fill={palette.inner} />
          <rect x="6" y="10" width="5" height="1" fill={palette.dark} />
        </>
      ) : (
        <>
          <rect x="7" y="5" width="2" height="6" fill={palette.inner} />
          <rect x="5" y="7" width="6" height="2" fill={palette.inner} />
          <rect x="6" y="6" width="1" height="1" fill={palette.hi} />
        </>
      )}
    </svg>
  )
}

interface PixelDiceProps {
  value: number | null
  sides: number
  rolling?: boolean
  size?: number
  era?: IdleEra
}

export function PixelDiceSprite({ value, sides, rolling = false, size = 84, era = 'kitchen' }: PixelDiceProps) {
  const face = value ?? 6
  const body = era === 'cosmic' ? '#312e81' : era === 'gold' ? '#fef3c7' : '#f8fafc'
  const shade = era === 'cosmic' ? '#1e1b4b' : era === 'gold' ? '#d97706' : '#cbd5e1'
  const border = era === 'cosmic' ? '#a78bfa' : '#0f172a'
  const pip = era === 'cosmic' ? '#fde047' : '#0f172a'

  const renderPips = () => {
    if (sides > 6 || face > 6) {
      return (
        <text
          x="8"
          y="10.5"
          textAnchor="middle"
          fill={pip}
          fontSize="6"
          fontWeight="800"
          fontFamily="monospace"
        >
          {face}
        </text>
      )
    }
    const coords: Record<number, [number, number][]> = {
      1: [[7, 7]],
      2: [
        [4, 4],
        [10, 10],
      ],
      3: [
        [4, 4],
        [7, 7],
        [10, 10],
      ],
      4: [
        [4, 4],
        [10, 4],
        [4, 10],
        [10, 10],
      ],
      5: [
        [4, 4],
        [10, 4],
        [7, 7],
        [4, 10],
        [10, 10],
      ],
      6: [
        [4, 4],
        [10, 4],
        [4, 7],
        [10, 7],
        [4, 10],
        [10, 10],
      ],
    }
    return (coords[face] ?? coords[6]).map(([x, y], i) => (
      <rect key={i} x={x} y={y} width="2" height="2" fill={pip} />
    ))
  }

  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 16 16"
      shapeRendering="crispEdges"
      className={`px-sprite ${rolling ? 'px-dice-tumble' : ''}`}
      aria-hidden="true"
    >
      <rect x="2" y="1" width="12" height="1" fill={border} />
      <rect x="1" y="2" width="1" height="12" fill={border} />
      <rect x="14" y="2" width="1" height="12" fill={border} />
      <rect x="2" y="14" width="12" height="1" fill={border} />
      <rect x="2" y="2" width="12" height="12" fill={body} />
      {/* Bottom & right 3D bevel */}
      <rect x="2" y="12" width="12" height="2" fill={shade} />
      <rect x="12" y="2" width="2" height="12" fill={shade} />
      {renderPips()}
    </svg>
  )
}

interface PixelCardProps {
  label?: string
  isRed?: boolean
  flipping?: boolean
  size?: number
}

export function PixelCardSprite({ label = 'A♥', isRed = true, flipping = false, size = 84 }: PixelCardProps) {
  const suitColor = isRed ? '#e11d48' : '#0f172a'
  return (
    <svg
      width={Math.round(size * 0.78)}
      height={size}
      viewBox="0 0 16 20"
      shapeRendering="crispEdges"
      className={`px-sprite ${flipping ? 'px-coin-spin' : ''}`}
      aria-hidden="true"
    >
      <rect x="2" y="1" width="12" height="1" fill="#0f172a" />
      <rect x="1" y="2" width="1" height="16" fill="#0f172a" />
      <rect x="14" y="2" width="1" height="16" fill="#0f172a" />
      <rect x="2" y="18" width="12" height="1" fill="#0f172a" />
      <rect x="2" y="2" width="12" height="16" fill="#f8fafc" />
      <rect x="2" y="16" width="12" height="2" fill="#cbd5e1" />
      <rect x="13" y="2" width="1" height="16" fill="#e2e8f0" />
      <text
        x="8"
        y="12"
        textAnchor="middle"
        fill={suitColor}
        fontSize="6"
        fontWeight="800"
        fontFamily="monospace"
      >
        {label}
      </text>
    </svg>
  )
}

export function PixelOmiPortrait({ era, size = 64 }: { era: IdleEra; size?: number }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 16 16"
      shapeRendering="crispEdges"
      className="px-sprite"
      aria-hidden="true"
    >
      {/* Background tile */}
      <rect
        x="0"
        y="0"
        width="16"
        height="16"
        fill={
          era === 'cosmic'
            ? '#1e1b4b'
            : era === 'gold'
              ? '#451a03'
              : era === 'velvet'
                ? '#4c0519'
                : '#292524'
        }
      />
      {/* Hair bun */}
      <rect x="5" y="1" width="6" height="2" fill="#e2e8f0" />
      <rect x="4" y="3" width="8" height="2" fill="#cbd5e1" />
      {/* Era accessory on top: Crown in gold/cosmic */}
      {(era === 'gold' || era === 'cosmic') && (
        <>
          <rect x="5" y="1" width="1" height="2" fill="#facc15" />
          <rect x="7" y="0" width="2" height="3" fill="#facc15" />
          <rect x="10" y="1" width="1" height="2" fill="#facc15" />
          <rect x="5" y="2" width="6" height="1" fill="#eab308" />
        </>
      )}
      {/* Face */}
      <rect x="4" y="5" width="8" height="6" fill="#fed7aa" />
      <rect x="3" y="6" width="1" height="4" fill="#cbd5e1" />
      <rect x="12" y="6" width="1" height="4" fill="#cbd5e1" />
      {/* Eyes / Glasses / Visor */}
      {era === 'cosmic' ? (
        <>
          <rect x="4" y="6" width="8" height="2" fill="#38bdf8" />
          <rect x="5" y="6" width="2" height="1" fill="#e0f2fe" />
        </>
      ) : era === 'velvet' || era === 'gold' ? (
        <>
          <rect x="4" y="6" width="3" height="2" fill="#0f172a" />
          <rect x="9" y="6" width="3" height="2" fill="#0f172a" />
          <rect x="7" y="6" width="2" height="1" fill="#facc15" />
          <rect x="5" y="6" width="1" height="1" fill="#f8fafc" />
        </>
      ) : (
        <>
          <rect x="5" y="7" width="1" height="1" fill="#1c1917" />
          <rect x="10" y="7" width="1" height="1" fill="#1c1917" />
        </>
      )}
      {/* Smile + Gold tooth from velvet onward */}
      <rect x="6" y="9" width="4" height="1" fill="#9a3412" />
      {era !== 'kitchen' && <rect x="8" y="9" width="1" height="1" fill="#facc15" />}
      {/* Shoulders / Coat */}
      <rect
        x="2"
        y="11"
        width="12"
        height="5"
        fill={
          era === 'cosmic'
            ? '#7c3aed'
            : era === 'gold'
              ? '#b45309'
              : era === 'velvet'
                ? '#be123c'
                : '#57534e'
        }
      />
      <rect x="6" y="11" width="4" height="2" fill="#fef3c7" />
    </svg>
  )
}

export function PixelTrophySprite({ id, size = 34 }: { id: TrophyId; size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 16 16" shapeRendering="crispEdges" className="px-sprite" aria-hidden="true">
      {id === 'croissant' && (
        <>
          <rect x="4" y="6" width="8" height="4" fill="#d97706" />
          <rect x="2" y="8" width="3" height="3" fill="#b45309" />
          <rect x="11" y="8" width="3" height="3" fill="#b45309" />
          <rect x="5" y="5" width="6" height="2" fill="#fbbf24" />
          <rect x="6" y="6" width="4" height="1" fill="#fef08a" />
        </>
      )}
      {id === 'ticket' && (
        <>
          <rect x="2" y="4" width="12" height="8" fill="#fb7185" />
          <rect x="3" y="5" width="10" height="6" fill="#ffe4e6" />
          <rect x="5" y="7" width="6" height="2" fill="#be123c" />
          <rect x="10" y="5" width="1" height="6" fill="#fb7185" />
        </>
      )}
      {id === 'coin_gold' && <PixelCoinSprite side="Kopf" size={16} era="gold" />}
      {id === 'dollar' && (
        <>
          <rect x="7" y="1" width="2" height="14" fill="#22c55e" />
          <rect x="4" y="3" width="8" height="2" fill="#4ade80" />
          <rect x="4" y="5" width="2" height="3" fill="#4ade80" />
          <rect x="4" y="7" width="8" height="2" fill="#4ade80" />
          <rect x="10" y="9" width="2" height="3" fill="#4ade80" />
          <rect x="4" y="11" width="8" height="2" fill="#4ade80" />
        </>
      )}
      {id === 'camera' && (
        <>
          <rect x="5" y="3" width="6" height="2" fill="#94a3b8" />
          <rect x="2" y="5" width="12" height="8" fill="#334155" />
          <rect x="6" y="7" width="4" height="4" fill="#38bdf8" />
          <rect x="7" y="8" width="2" height="2" fill="#e0f2fe" />
          <rect x="11" y="6" width="2" height="1" fill="#facc15" />
        </>
      )}
      {id === 'crown' && (
        <>
          <rect x="2" y="5" width="2" height="7" fill="#eab308" />
          <rect x="7" y="3" width="2" height="9" fill="#facc15" />
          <rect x="12" y="5" width="2" height="7" fill="#eab308" />
          <rect x="2" y="9" width="12" height="4" fill="#facc15" />
          <rect x="4" y="10" width="2" height="2" fill="#ef4444" />
          <rect x="10" y="10" width="2" height="2" fill="#38bdf8" />
        </>
      )}
      {id === 'crystal' && (
        <>
          <rect x="7" y="1" width="2" height="14" fill="#c084fc" />
          <rect x="5" y="3" width="6" height="10" fill="#a855f7" />
          <rect x="4" y="5" width="8" height="6" fill="#7c3aed" />
          <rect x="6" y="4" width="2" height="4" fill="#f5d0fe" />
        </>
      )}
    </svg>
  )
}
