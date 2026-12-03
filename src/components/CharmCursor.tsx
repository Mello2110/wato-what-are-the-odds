import { useEffect, useState } from 'react'
import type { CharmId } from '../game/types'
import { CharmSvg } from './CharmIcons'

interface CharmCursorProps {
  charm: CharmId
  reducedMotion: boolean
}

export function CharmCursor({ charm, reducedMotion }: CharmCursorProps) {
  const [pos, setPos] = useState<{ x: number; y: number; visible: boolean }>({
    x: -100,
    y: -100,
    visible: false,
  })
  const [pressed, setPressed] = useState(false)

  useEffect(() => {
    if (charm === 'none') {
      document.documentElement.classList.remove('has-charm-cursor')
      return
    }

    const isFinePointer = window.matchMedia('(pointer: fine)').matches
    if (!isFinePointer) return

    document.documentElement.classList.add('has-charm-cursor')

    const onMove = (e: PointerEvent) => {
      setPos({ x: e.clientX, y: e.clientY, visible: true })
    }
    const onDown = () => setPressed(true)
    const onUp = () => setPressed(false)
    const onLeave = () => setPos((p) => ({ ...p, visible: false }))

    window.addEventListener('pointermove', onMove, { passive: true })
    window.addEventListener('pointerdown', onDown, { passive: true })
    window.addEventListener('pointerup', onUp, { passive: true })
    document.addEventListener('mouseleave', onLeave)

    return () => {
      document.documentElement.classList.remove('has-charm-cursor')
      window.removeEventListener('pointermove', onMove)
      window.removeEventListener('pointerdown', onDown)
      window.removeEventListener('pointerup', onUp)
      document.removeEventListener('mouseleave', onLeave)
    }
  }, [charm])

  if (charm === 'none' || !pos.visible) return null

  return (
    <div
      className={`charm-cursor-layer ${pressed && !reducedMotion ? 'is-pressed' : ''}`}
      style={{
        transform: `translate3d(${pos.x}px, ${pos.y}px, 0)`,
      }}
      aria-hidden="true"
    >
      <CharmSvg charm={charm} active={pressed} size={28} />
      {pressed && !reducedMotion && <span className="charm-pulse-ring" />}
    </div>
  )
}
