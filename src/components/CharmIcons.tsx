import type { CharmId } from '../game/types'

export function CharmSvg({
  charm,
  active = false,
  size = 26,
}: {
  charm: Exclude<CharmId, 'none'>
  active?: boolean
  size?: number
}) {
  if (charm === 'lucky-cat') {
    return (
      <svg width={size} height={size} viewBox="0 0 32 32" fill="none" aria-hidden="true">
        <path
          d="M8 12L10 6L14 10H18L22 6L24 12C25.5 14 26 17 25 21C24 25 20.5 27 16 27C11.5 27 8 25 7 21C6 17 6.5 14 8 12Z"
          fill="#221B22"
          stroke="#DFA5B1"
          strokeWidth="2"
          strokeLinejoin="round"
        />
        <circle cx="13" cy="15.5" r="1.2" fill="#F3F1F4" />
        <circle cx="19" cy="15.5" r="1.2" fill="#F3F1F4" />
        <path d="M14.5 18.5C15.5 19.3 16.5 19.3 17.5 18.5" stroke="#82C4B6" strokeWidth="1.6" strokeLinecap="round" />
        <path
          d={active ? 'M24 16L27 11' : 'M24 15L26 8'}
          stroke="#DFA5B1"
          strokeWidth="2.4"
          strokeLinecap="round"
        />
      </svg>
    )
  }

  if (charm === 'horseshoe') {
    return (
      <svg width={size} height={size} viewBox="0 0 32 32" fill="none" aria-hidden="true">
        <path
          d="M9 8V16C9 21 12 25 16 25C20 25 23 21 23 16V8"
          stroke={active ? '#82C4B6' : '#DFA5B1'}
          strokeWidth="3.2"
          strokeLinecap="round"
        />
        <circle cx="9" cy="8" r="1.8" fill="#F3F1F4" />
        <circle cx="23" cy="8" r="1.8" fill="#F3F1F4" />
      </svg>
    )
  }

  if (charm === 'clover') {
    return (
      <svg width={size} height={size} viewBox="0 0 32 32" fill="none" aria-hidden="true">
        <g transform={active ? 'rotate(18 16 15)' : undefined}>
          <circle cx="12.5" cy="11.5" r="4.2" fill="#20302C" stroke="#82C4B6" strokeWidth="1.8" />
          <circle cx="19.5" cy="11.5" r="4.2" fill="#20302C" stroke="#82C4B6" strokeWidth="1.8" />
          <circle cx="12.5" cy="18.5" r="4.2" fill="#20302C" stroke="#82C4B6" strokeWidth="1.8" />
          <circle cx="19.5" cy="18.5" r="4.2" fill="#20302C" stroke="#82C4B6" strokeWidth="1.8" />
        </g>
        <path d="M16 20V28" stroke="#82C4B6" strokeWidth="2" strokeLinecap="round" />
      </svg>
    )
  }

  if (charm === 'fortune-coin') {
    return (
      <svg width={size} height={size} viewBox="0 0 32 32" fill="none" aria-hidden="true">
        <rect
          x="3"
          y="3"
          width="26"
          height="26"
          rx="8"
          fill="#1B1820"
          stroke={active ? '#82C4B6' : '#DFA5B1'}
          strokeWidth="2"
        />
        <path
          d="M8.5 10.5L12 21.5L16 12.5L20 21.5L23.5 10.5"
          stroke={active ? '#EABAC4' : '#F3F1F4'}
          strokeWidth="2.4"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </svg>
    )
  }

  // rabbit-foot
  return (
    <svg width={size} height={size} viewBox="0 0 32 32" fill="none" aria-hidden="true">
      <g transform={active ? 'translate(0, 2) rotate(-12 16 16)' : undefined}>
        <ellipse
          cx="16"
          cy="18"
          rx="5.5"
          ry="8.5"
          fill="#262028"
          stroke="#DFA5B1"
          strokeWidth="2"
        />
        <circle cx="13" cy="8.5" r="2" fill="#DFA5B1" />
        <circle cx="16.5" cy="7" r="2" fill="#EABAC4" />
        <circle cx="19.5" cy="9" r="2" fill="#DFA5B1" />
        <ellipse cx="16" cy="18" rx="2.4" ry="4" fill="#82C4B6" fillOpacity="0.45" />
      </g>
    </svg>
  )
}
