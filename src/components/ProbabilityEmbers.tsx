import { useEffect, useRef } from 'react'
import { getHeatLevel } from '../game/engine'

interface Particle {
  x: number
  y: number
  vx: number
  vy: number
  size: number
  alpha: number
  life: number
  maxLife: number
  hueShift: number
}

interface ProbabilityEmbersProps {
  probability: number
  reducedMotion: boolean
}

export function ProbabilityEmbers({ probability, reducedMotion }: ProbabilityEmbersProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const heat = getHeatLevel(probability)

  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas || heat <= 0 || reducedMotion) return
    const ctx = canvas.getContext('2d')
    if (!ctx) return

    let animId = 0
    const particles: Particle[] = []
    // Stufenlose logarithmische Skalierung ab 10 % abwärts
    const maxCount = Math.min(130, Math.round(6 + heat * 18))
    const speedScale = 0.4 + Math.min(2.4, heat * 0.36)
    const intensity = Math.min(1, heat / 5)

    const resize = () => {
      const rect = canvas.getBoundingClientRect()
      const dpr = Math.min(window.devicePixelRatio || 1, 2)
      canvas.width = Math.max(1, Math.floor(rect.width * dpr))
      canvas.height = Math.max(1, Math.floor(rect.height * dpr))
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
    }

    resize()
    window.addEventListener('resize', resize)

    const spawn = (width: number, height: number): Particle => {
      const spread = width * (0.34 + intensity * 0.28)
      const cx = width / 2 + (Math.random() - 0.5) * spread
      const cy = height * (0.52 + Math.random() * 0.4)
      return {
        x: cx,
        y: cy,
        vx: (Math.random() - 0.5) * 0.5 * speedScale,
        vy: -(0.35 + Math.random() * 0.9) * speedScale,
        size: 1.0 + Math.random() * (1.2 + intensity * 1.6),
        alpha: 0.28 + Math.random() * (0.35 + intensity * 0.35),
        life: 0,
        maxLife: 45 + Math.random() * 65,
        hueShift: Math.random(),
      }
    }

    const tick = () => {
      const rect = canvas.getBoundingClientRect()
      const w = rect.width
      const h = rect.height
      ctx.clearRect(0, 0, w, h)

      while (particles.length < maxCount) {
        particles.push(spawn(w, h))
      }

      for (let i = particles.length - 1; i >= 0; i--) {
        const p = particles[i]
        p.life += 1
        p.x += p.vx + Math.sin(p.life * 0.08 + i) * (0.14 + intensity * 0.22)
        p.y += p.vy

        const progress = p.life / p.maxLife
        const fade = progress < 0.2 ? progress / 0.2 : Math.max(0, 1 - (progress - 0.2) / 0.8)
        const alpha = p.alpha * fade

        if (intensity > 0.45 && p.hueShift > 0.78) {
          ctx.fillStyle = `rgba(255, 224, 194, ${alpha})`
        } else if (p.hueShift > 0.42) {
          ctx.fillStyle = `rgba(234, 186, 196, ${alpha})`
        } else if (intensity < 0.4 && p.hueShift < 0.25) {
          ctx.fillStyle = `rgba(130, 196, 182, ${alpha})`
        } else {
          ctx.fillStyle = `rgba(229, 152, 134, ${alpha})`
        }

        ctx.beginPath()
        ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2)
        ctx.fill()

        if (p.life >= p.maxLife || p.y < -10) {
          particles.splice(i, 1)
        }
      }

      animId = window.requestAnimationFrame(tick)
    }

    animId = window.requestAnimationFrame(tick)
    return () => {
      window.cancelAnimationFrame(animId)
      window.removeEventListener('resize', resize)
    }
  }, [heat, reducedMotion])

  if (heat <= 0 || reducedMotion) return null

  return <canvas ref={canvasRef} className="ember-canvas" aria-hidden="true" />
}
