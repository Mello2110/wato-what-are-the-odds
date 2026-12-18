import type { CompanionId } from '../game/companions'
import type { IdleAchievementCategory } from '../game/idleAchievements'
import type { IdleEra, TowerId, TrophyId } from '../game/idleEngine'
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

export type PixelIconName =
  | 'lock'
  | 'star'
  | 'bolt'
  | 'shield'
  | 'alert'
  | 'check'
  | 'box'
  | 'camera'
  | 'synergy'
  | 'soundOn'
  | 'soundOff'

export function PixelIcon({
  name,
  size = 14,
  color = 'currentColor',
}: {
  name: PixelIconName
  size?: number
  color?: string
}) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 12 12"
      shapeRendering="crispEdges"
      className="px-sprite px-inline-icon"
      aria-hidden="true"
    >
      {name === 'lock' && (
        <>
          <rect x="4" y="1" width="4" height="1" fill={color} />
          <rect x="3" y="2" width="1" height="3" fill={color} />
          <rect x="8" y="2" width="1" height="3" fill={color} />
          <rect x="2" y="5" width="8" height="6" fill={color} />
          <rect x="5" y="7" width="2" height="2" fill="#0c0806" />
        </>
      )}
      {name === 'star' && (
        <>
          <rect x="5" y="1" width="2" height="2" fill={color} />
          <rect x="1" y="4" width="10" height="2" fill={color} />
          <rect x="3" y="6" width="6" height="2" fill={color} />
          <rect x="2" y="8" width="3" height="2" fill={color} />
          <rect x="7" y="8" width="3" height="2" fill={color} />
        </>
      )}
      {name === 'bolt' && (
        <>
          <rect x="6" y="1" width="3" height="2" fill={color} />
          <rect x="4" y="3" width="4" height="2" fill={color} />
          <rect x="3" y="5" width="6" height="2" fill={color} />
          <rect x="5" y="7" width="3" height="2" fill={color} />
          <rect x="3" y="9" width="3" height="2" fill={color} />
        </>
      )}
      {name === 'shield' && (
        <>
          <rect x="2" y="1" width="8" height="2" fill={color} />
          <rect x="2" y="3" width="8" height="4" fill={color} />
          <rect x="3" y="7" width="6" height="2" fill={color} />
          <rect x="5" y="9" width="2" height="2" fill={color} />
          <rect x="5" y="3" width="2" height="4" fill="#0c0806" />
        </>
      )}
      {name === 'alert' && (
        <>
          <rect x="5" y="1" width="2" height="2" fill={color} />
          <rect x="4" y="3" width="4" height="2" fill={color} />
          <rect x="3" y="5" width="6" height="3" fill={color} />
          <rect x="2" y="8" width="8" height="2" fill={color} />
          <rect x="5" y="4" width="2" height="3" fill="#0c0806" />
          <rect x="5" y="8" width="2" height="1" fill="#0c0806" />
        </>
      )}
      {name === 'check' && (
        <>
          <rect x="9" y="2" width="2" height="2" fill={color} />
          <rect x="7" y="4" width="2" height="2" fill={color} />
          <rect x="5" y="6" width="2" height="2" fill={color} />
          <rect x="3" y="8" width="2" height="2" fill={color} />
          <rect x="1" y="6" width="2" height="2" fill={color} />
        </>
      )}
      {name === 'box' && (
        <>
          <rect x="2" y="2" width="8" height="1" fill={color} />
          <rect x="2" y="9" width="8" height="1" fill={color} />
          <rect x="2" y="2" width="1" height="8" fill={color} />
          <rect x="9" y="2" width="1" height="8" fill={color} />
        </>
      )}
      {name === 'camera' && (
        <>
          <rect x="4" y="2" width="4" height="2" fill={color} />
          <rect x="1" y="4" width="10" height="6" fill={color} />
          <rect x="4" y="5" width="4" height="4" fill="#0c0806" />
          <rect x="5" y="6" width="2" height="2" fill="#38bdf8" />
        </>
      )}
      {name === 'synergy' && (
        <>
          <rect x="1" y="4" width="4" height="4" fill={color} />
          <rect x="2" y="5" width="2" height="2" fill="#0c0806" />
          <rect x="7" y="4" width="4" height="4" fill={color} />
          <rect x="8" y="5" width="2" height="2" fill="#0c0806" />
          <rect x="4" y="5" width="4" height="2" fill={color} />
          <rect x="5" y="2" width="2" height="2" fill="#fde047" />
          <rect x="5" y="8" width="2" height="2" fill="#fde047" />
        </>
      )}
      {name === 'soundOn' && (
        <>
          <rect x="1" y="4" width="2" height="4" fill={color} />
          <rect x="3" y="3" width="2" height="6" fill={color} />
          <rect x="5" y="2" width="2" height="8" fill={color} />
          <rect x="8" y="4" width="1" height="4" fill={color} />
          <rect x="10" y="2" width="1" height="8" fill={color} />
        </>
      )}
      {name === 'soundOff' && (
        <>
          <rect x="1" y="4" width="2" height="4" fill={color} />
          <rect x="3" y="3" width="2" height="6" fill={color} />
          <rect x="5" y="2" width="2" height="8" fill={color} />
          <rect x="8" y="4" width="1" height="1" fill="#fb7185" />
          <rect x="10" y="4" width="1" height="1" fill="#fb7185" />
          <rect x="9" y="5" width="1" height="2" fill="#fb7185" />
          <rect x="8" y="7" width="1" height="1" fill="#fb7185" />
          <rect x="10" y="7" width="1" height="1" fill="#fb7185" />
        </>
      )}
    </svg>
  )
}

export function PixelRouletteSprite({ spinning = false, size = 48 }: { spinning?: boolean; size?: number }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 16 16"
      shapeRendering="crispEdges"
      className={`px-sprite ${spinning ? 'px-dice-tumble' : ''}`}
      aria-hidden="true"
    >
      {/* Outer dark wood rim */}
      <rect x="4" y="1" width="8" height="1" fill="#2c160c" />
      <rect x="2" y="2" width="2" height="1" fill="#2c160c" />
      <rect x="12" y="2" width="2" height="1" fill="#2c160c" />
      <rect x="1" y="4" width="1" height="8" fill="#2c160c" />
      <rect x="14" y="4" width="1" height="8" fill="#2c160c" />
      <rect x="2" y="13" width="2" height="1" fill="#2c160c" />
      <rect x="12" y="13" width="2" height="1" fill="#2c160c" />
      <rect x="4" y="14" width="8" height="1" fill="#2c160c" />

      {/* Mahogany bowl */}
      <rect x="4" y="2" width="8" height="12" fill="#7c2d12" />
      <rect x="2" y="4" width="12" height="8" fill="#7c2d12" />
      <rect x="3" y="3" width="10" height="10" fill="#9a3412" />

      {/* Alternating Red / Black / Green Zero wheel ring */}
      <rect x="5" y="3" width="2" height="2" fill="#22c55e" />
      <rect x="7" y="3" width="2" height="2" fill="#e11d48" />
      <rect x="9" y="3" width="2" height="2" fill="#0f172a" />
      <rect x="11" y="5" width="2" height="2" fill="#e11d48" />
      <rect x="11" y="7" width="2" height="2" fill="#0f172a" />
      <rect x="11" y="9" width="2" height="2" fill="#e11d48" />
      <rect x="9" y="11" width="2" height="2" fill="#0f172a" />
      <rect x="7" y="11" width="2" height="2" fill="#e11d48" />
      <rect x="5" y="11" width="2" height="2" fill="#0f172a" />
      <rect x="3" y="9" width="2" height="2" fill="#e11d48" />
      <rect x="3" y="7" width="2" height="2" fill="#0f172a" />
      <rect x="3" y="5" width="2" height="2" fill="#e11d48" />

      {/* Brass turret hub */}
      <rect x="5" y="5" width="6" height="6" fill="#ca8a04" />
      <rect x="6" y="6" width="4" height="4" fill="#facc15" />
      <rect x="7" y="7" width="2" height="2" fill="#fef08a" />
      <rect x="7" y="5" width="2" height="1" fill="#fef9c3" />
      <rect x="5" y="7" width="1" height="2" fill="#fef9c3" />
      <rect x="10" y="7" width="1" height="2" fill="#92400e" />
      <rect x="7" y="10" width="2" height="1" fill="#92400e" />

      {/* Ivory ball */}
      <rect x="10" y="4" width="2" height="2" fill="#f8fafc" />
    </svg>
  )
}

export function PixelLottoSprite({ spinning = false, size = 48 }: { spinning?: boolean; size?: number }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 16 16"
      shapeRendering="crispEdges"
      className={`px-sprite ${spinning ? 'px-dice-tumble' : ''}`}
      aria-hidden="true"
    >
      {/* Stand base */}
      <rect x="3" y="13" width="10" height="2" fill="#92400e" />
      <rect x="4" y="12" width="8" height="1" fill="#eab308" />
      <rect x="4" y="9" width="1" height="4" fill="#ca8a04" />
      <rect x="11" y="9" width="1" height="4" fill="#ca8a04" />

      {/* Golden wire drum */}
      <rect x="5" y="2" width="6" height="1" fill="#facc15" />
      <rect x="3" y="3" width="2" height="1" fill="#eab308" />
      <rect x="11" y="3" width="2" height="1" fill="#eab308" />
      <rect x="2" y="4" width="1" height="5" fill="#eab308" />
      <rect x="13" y="4" width="1" height="5" fill="#eab308" />
      <rect x="3" y="9" width="2" height="1" fill="#ca8a04" />
      <rect x="11" y="9" width="2" height="1" fill="#ca8a04" />
      <rect x="5" y="10" width="6" height="1" fill="#ca8a04" />

      {/* Dark drum interior */}
      <rect x="3" y="4" width="10" height="5" fill="#1e1b2e" />
      <rect x="5" y="3" width="6" height="7" fill="#1e1b2e" />

      {/* Colorful pixel lottery balls */}
      <rect x="4" y="5" width="2" height="2" fill="#fb7185" />
      <rect x="7" y="4" width="2" height="2" fill="#facc15" />
      <rect x="10" y="5" width="2" height="2" fill="#38bdf8" />
      <rect x="6" y="7" width="2" height="2" fill="#4ade80" />
      <rect x="9" y="7" width="2" height="2" fill="#c084fc" />
      {/* Specular dots */}
      <rect x="7" y="4" width="1" height="1" fill="#fef9c3" />
      <rect x="10" y="5" width="1" height="1" fill="#e0f2fe" />

      {/* Brass crank handle */}
      <rect x="14" y="6" width="1" height="2" fill="#facc15" />
      <rect x="14" y="5" width="2" height="1" fill="#fef08a" />
    </svg>
  )
}

export function PixelOracleSprite({ pulsing = false, size = 48 }: { pulsing?: boolean; size?: number }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 16 16"
      shapeRendering="crispEdges"
      className={`px-sprite ${pulsing ? 'px-coin-spin' : ''}`}
      aria-hidden="true"
    >
      {/* Orbiting quantum ring */}
      <rect x="1" y="7" width="2" height="2" fill="#38bdf8" />
      <rect x="13" y="7" width="2" height="2" fill="#38bdf8" />
      <rect x="3" y="3" width="2" height="1" fill="#a855f7" />
      <rect x="11" y="3" width="2" height="1" fill="#a855f7" />
      <rect x="3" y="12" width="2" height="1" fill="#a855f7" />
      <rect x="11" y="12" width="2" height="1" fill="#a855f7" />

      {/* Crystal diamond core */}
      <rect x="7" y="1" width="2" height="14" fill="#7c3aed" />
      <rect x="5" y="3" width="6" height="10" fill="#9333ea" />
      <rect x="4" y="5" width="8" height="6" fill="#a855f7" />

      {/* Glowing eye / probability pupil */}
      <rect x="5" y="6" width="6" height="4" fill="#0f172a" />
      <rect x="6" y="7" width="4" height="2" fill="#38bdf8" />
      <rect x="7" y="7" width="2" height="2" fill="#fef08a" />
      <rect x="7" y="2" width="1" height="2" fill="#f5d0fe" />
    </svg>
  )
}

export function PixelTowerSprite({
  id,
  era = 'kitchen',
  size = 44,
  animating = false,
  face,
}: {
  id: TowerId
  era?: IdleEra
  size?: number
  animating?: boolean
  face?: string
}) {
  if (id === 'coin') {
    return (
      <PixelCoinSprite
        side={face === 'Zahl' ? 'Zahl' : 'Kopf'}
        flipping={animating}
        size={size}
        era={era}
      />
    )
  }
  if (id === 'dice') {
    const num = face ? Number(face.replace(/\D/g, '')) || 6 : 6
    return <PixelDiceSprite value={num} sides={6} rolling={animating} size={size} era={era} />
  }
  if (id === 'card') {
    const label = face || 'A♥'
    return (
      <PixelCardSprite
        label={label}
        isRed={label.includes('♥') || label.includes('♦')}
        flipping={animating}
        size={size}
      />
    )
  }
  if (id === 'roulette') {
    return <PixelRouletteSprite spinning={animating} size={size} />
  }
  if (id === 'lotto') {
    return <PixelLottoSprite spinning={animating} size={size} />
  }
  return <PixelOracleSprite pulsing={animating} size={size} />
}

const COMPANION_PALETTES: Record<
  CompanionId,
  { bg: string; hair: string; skin: string; coat: string; accent: string; animal?: 'cat' | 'fox' }
> = {
  herbert: { bg: '#2c241d', hair: '#d6d3d1', skin: '#fed7aa', coat: '#65a30d', accent: '#fef08a' },
  schnurri: { bg: '#2e1d14', hair: '#f97316', skin: '#fdba74', coat: '#ea580c', accent: '#fef08a', animal: 'cat' },
  mueller: { bg: '#162420', hair: '#475569', skin: '#fed7aa', coat: '#1e293b', accent: '#4ade80' },
  walter: { bg: '#261e1a', hair: '#e2e8f0', skin: '#fdba74', coat: '#2563eb', accent: '#f59e0b' },
  lena: { bg: '#1a2433', hair: '#facc15', skin: '#fed7aa', coat: '#0284c7', accent: '#38bdf8' },
  kevin: { bg: '#2e1622', hair: '#92400e', skin: '#fed7aa', coat: '#e11d48', accent: '#fde047' },
  gisela: { bg: '#1e1b2e', hair: '#0f172a', skin: '#fed7aa', coat: '#f8fafc', accent: '#60a5fa' },
  paolo: { bg: '#241a29', hair: '#1c1917', skin: '#fdba74', coat: '#7c3aed', accent: '#38bdf8' },
  felix: { bg: '#2b1812', hair: '#ea580c', skin: '#fff7ed', coat: '#9f1239', accent: '#facc15', animal: 'fox' },
  chronos: { bg: '#1f1c12', hair: '#cbd5e1', skin: '#fed7aa', coat: '#b45309', accent: '#fde047' },
  nova: { bg: '#181030', hair: '#a855f7', skin: '#fed7aa', coat: '#f8fafc', accent: '#38bdf8' },
  fortuna: { bg: '#261433', hair: '#facc15', skin: '#fef08a', coat: '#9333ea', accent: '#f472b6', animal: 'cat' },
}

export function PixelCompanionSprite({ id, size = 38 }: { id: CompanionId; size?: number }) {
  const p = COMPANION_PALETTES[id]
  return (
    <svg width={size} height={size} viewBox="0 0 16 16" shapeRendering="crispEdges" className="px-sprite" aria-hidden="true">
      <rect x="0" y="0" width="16" height="16" fill={p.bg} />
      {p.animal ? (
        <>
          {/* Cat / Fox ears */}
          <rect x="3" y="2" width="2" height="3" fill={p.hair} />
          <rect x="11" y="2" width="2" height="3" fill={p.hair} />
          <rect x="4" y="4" width="8" height="7" fill={p.hair} />
          <rect x="5" y="7" width="6" height="4" fill={p.skin} />
          <rect x="5" y="6" width="2" height="2" fill="#0f172a" />
          <rect x="9" y="6" width="2" height="2" fill="#0f172a" />
          <rect x="5" y="6" width="1" height="1" fill={p.accent} />
          <rect x="9" y="6" width="1" height="1" fill={p.accent} />
          <rect x="7" y="8" width="2" height="1" fill="#0f172a" />
          <rect x="3" y="11" width="10" height="5" fill={p.coat} />
          <rect x="6" y="11" width="4" height="2" fill={p.accent} />
        </>
      ) : (
        <>
          <rect x="4" y="2" width="8" height="3" fill={p.hair} />
          <rect x="4" y="5" width="8" height="6" fill={p.skin} />
          <rect x="5" y="7" width="1" height="1" fill="#0f172a" />
          <rect x="10" y="7" width="1" height="1" fill="#0f172a" />
          <rect x="6" y="9" width="4" height="1" fill="#9a3412" />
          <rect x="2" y="11" width="12" height="5" fill={p.coat} />
          <rect x="6" y="11" width="4" height="2" fill={p.accent} />
        </>
      )}
    </svg>
  )
}

const TIER_COLORS: Record<number, { border: string; bg: string; icon: string }> = {
  1: { border: '#b45309', bg: '#2b1b10', icon: '#fbbf24' },
  2: { border: '#94a3b8', bg: '#1e242e', icon: '#e2e8f0' },
  3: { border: '#eab308', bg: '#2e240c', icon: '#fef08a' },
  4: { border: '#f43f5e', bg: '#33111c', icon: '#fda4af' },
  5: { border: '#a855f7', bg: '#221038', icon: '#e9d5ff' },
}

export function PixelAchievementBadge({
  category,
  tier,
  unlocked,
  size = 32,
}: {
  category: IdleAchievementCategory
  tier: 1 | 2 | 3 | 4 | 5
  unlocked: boolean
  size?: number
}) {
  const pal = unlocked
    ? TIER_COLORS[tier] ?? TIER_COLORS[1]
    : { border: '#3f352e', bg: '#14100d', icon: '#574c44' }

  return (
    <svg width={size} height={size} viewBox="0 0 16 16" shapeRendering="crispEdges" className="px-sprite" aria-hidden="true">
      <rect x="1" y="1" width="14" height="14" fill={pal.border} />
      <rect x="2" y="2" width="12" height="12" fill={pal.bg} />
      {/* Corner pixel studs */}
      <rect x="2" y="2" width="1" height="1" fill={pal.border} />
      <rect x="13" y="2" width="1" height="1" fill={pal.border} />
      <rect x="2" y="13" width="1" height="1" fill={pal.border} />
      <rect x="13" y="13" width="1" height="1" fill={pal.border} />
      {!unlocked ? (
        <>
          <rect x="6" y="4" width="4" height="1" fill={pal.icon} />
          <rect x="5" y="5" width="1" height="2" fill={pal.icon} />
          <rect x="10" y="5" width="1" height="2" fill={pal.icon} />
          <rect x="4" y="7" width="8" height="5" fill={pal.icon} />
        </>
      ) : category === 'bucket' ? (
        <>
          <rect x="4" y="5" width="2" height="6" fill={pal.icon} />
          <rect x="7" y="4" width="2" height="7" fill={pal.icon} />
          <rect x="10" y="5" width="2" height="6" fill={pal.icon} />
          <rect x="4" y="9" width="8" height="3" fill={pal.icon} />
        </>
      ) : category === 'wealth' ? (
        <>
          <rect x="7" y="3" width="2" height="10" fill={pal.icon} />
          <rect x="5" y="4" width="6" height="2" fill={pal.icon} />
          <rect x="5" y="7" width="6" height="2" fill={pal.icon} />
          <rect x="5" y="10" width="6" height="2" fill={pal.icon} />
        </>
      ) : category === 'odds' ? (
        <>
          <rect x="4" y="4" width="8" height="8" fill={pal.icon} />
          <rect x="5" y="5" width="2" height="2" fill={pal.bg} />
          <rect x="9" y="9" width="2" height="2" fill={pal.bg} />
          <rect x="7" y="7" width="2" height="2" fill={pal.bg} />
        </>
      ) : category === 'machines' ? (
        <>
          <rect x="6" y="3" width="4" height="2" fill={pal.icon} />
          <rect x="6" y="11" width="4" height="2" fill={pal.icon} />
          <rect x="3" y="6" width="2" height="4" fill={pal.icon} />
          <rect x="11" y="6" width="2" height="4" fill={pal.icon} />
          <rect x="5" y="5" width="6" height="6" fill={pal.icon} />
          <rect x="7" y="7" width="2" height="2" fill={pal.bg} />
        </>
      ) : category === 'ascent' ? (
        <>
          <rect x="7" y="3" width="2" height="10" fill={pal.icon} />
          <rect x="5" y="5" width="6" height="2" fill={pal.icon} />
          <rect x="3" y="7" width="10" height="2" fill={pal.icon} />
        </>
      ) : (
        <>
          <rect x="7" y="3" width="2" height="2" fill={pal.icon} />
          <rect x="3" y="6" width="10" height="2" fill={pal.icon} />
          <rect x="5" y="8" width="6" height="2" fill={pal.icon} />
          <rect x="4" y="10" width="3" height="2" fill={pal.icon} />
          <rect x="9" y="10" width="3" height="2" fill={pal.icon} />
        </>
      )}
    </svg>
  )
}

