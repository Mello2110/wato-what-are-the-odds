import { useEffect, useRef, useState } from 'react'
import type { CharmId } from '../game/types'
import { CharmSvg } from './CharmIcons'

interface CharmCursorProps {
  charm: CharmId
  reducedMotion: boolean
}

export function CharmCursor({ charm, reducedMotion }: CharmCursorProps) {
  const layerRef = useRef<HTMLDivElement | null>(null)
  const [pressed, setPressed] = useState(false)
  const [visible, setVisible] = useState(false)

  useEffect(() => {
    if (charm === 'none') {
      document.documentElement.classList.remove('has-charm-cursor')
      return
    }

    const isFinePointer = window.matchMedia('(pointer: fine)').matches
    if (!isFinePointer) return

    document.documentElement.classList.add('has-charm-cursor')

    let rafId = 0
    let latestX = -100
    let latestY = -100
    let isShown = false

    const applyTransform = () => {
      rafId = 0
      const el = layerRef.current
      if (el) {
        el.style.transform = `translate3d(${latestX}px, ${latestY}px, 0)`
      }
    }

    const onMove = (e: PointerEvent) => {
      latestX = e.clientX
      latestY = e.clientY
      if (!isShown) {
        isShown = true
        setVisible(true)
      }
      // Update DOM directly without React re-renders; coalesce per animation frame
      if (layerRef.current) {
        layerRef.current.style.transform = `translate3d(${latestX}px, ${latestY}px, 0)`
      } else if (!rafId) {
        rafId = window.requestAnimationFrame(applyTransform)
      }
    }
    const onDown = () => setPressed(true)
    const onUp = () => setPressed(false)
    const onLeave = () => {
      isShown = false
      setVisible(false)
    }

    window.addEventListener('pointermove', onMove, { passive: true })
    window.addEventListener('pointerdown', onDown, { passive: true })
    window.addEventListener('pointerup', onUp, { passive: true })
    document.addEventListener('mouseleave', onLeave)

    return () => {
      if (rafId) window.cancelAnimationFrame(rafId)
      document.documentElement.classList.remove('has-charm-cursor')
      window.removeEventListener('pointermove', onMove)
      window.removeEventListener('pointerdown', onDown)
      window.removeEventListener('pointerup', onUp)
      document.removeEventListener('mouseleave', onLeave)
    }
  }, [charm])

  if (charm === 'none' || !visible) return null

  return (
    <div
      ref={layerRef}
      className={`charm-cursor-layer ${pressed && !reducedMotion ? 'is-pressed' : ''}`}
      aria-hidden="true"
    >
      <CharmSvg charm={charm} active={pressed} size={28} />
      {pressed && !reducedMotion && <span className="charm-pulse-ring" />}
    </div>
  )
}
