import { useEffect, useRef, useState } from 'react'

export default function RequestSpinner() {
  const [pending, setPending] = useState(0)
  const canvasRef = useRef<HTMLCanvasElement>(null)

  useEffect(() => {
    const start = () => setPending(count => count + 1)
    const end = () => setPending(count => Math.max(0, count - 1))
    window.addEventListener('priority-request-start', start)
    window.addEventListener('priority-request-end', end)
    return () => {
      window.removeEventListener('priority-request-start', start)
      window.removeEventListener('priority-request-end', end)
    }
  }, [])

  useEffect(() => {
    if (!pending) return
    const canvas = canvasRef.current
    const context = canvas?.getContext('2d')
    if (!canvas || !context) return
    const width = 76
    const height = 44
    const pixelRatio = window.devicePixelRatio || 1
    canvas.width = width * pixelRatio
    canvas.height = height * pixelRatio
    context.scale(pixelRatio, pixelRatio)

    let animation = 0
    const draw = (time: number) => {
      context.clearRect(0, 0, width, height)
      const rotation = time * 0.0018
      const radius = 14
      const tube = 4.5
      const majorSegments = 48
      const minorSegments = 12
      const points: Array<{ x: number; y: number; z: number; color: string }> = []

      for (let i = 0; i < majorSegments; i += 1) {
        const u = (i / majorSegments) * Math.PI * 2
        for (let j = 0; j < minorSegments; j += 1) {
          const v = (j / minorSegments) * Math.PI * 2
          const x = (radius + tube * Math.cos(v)) * Math.cos(u)
          const y = (radius + tube * Math.cos(v)) * Math.sin(u)
          const z = tube * Math.sin(v)
          const y1 = y * Math.cos(0.9) - z * Math.sin(0.9)
          const z1 = y * Math.sin(0.9) + z * Math.cos(0.9)
          const x2 = x * Math.cos(rotation) + z1 * Math.sin(rotation)
          const z2 = -x * Math.sin(rotation) + z1 * Math.cos(rotation)
          const perspective = 150 / (150 + z2)
          const shade = Math.max(0, Math.min(1, (z2 + tube + radius) / (2 * (tube + radius))))
          points.push({ x: width / 2 + x2 * perspective, y: height / 2 + y1 * perspective, z: z2, color: `rgba(${Math.round(213 - shade * 24)},${Math.round(162 + shade * 34)},${Math.round(78 + shade * 89)},${0.28 + shade * 0.72})` })
        }
      }

      points.sort((a, b) => a.z - b.z)
      for (const point of points) {
        const size = 1 + ((point.z + radius + tube) / (2 * (radius + tube))) * 1.15
        context.beginPath()
        context.fillStyle = point.color
        context.arc(point.x, point.y, size, 0, Math.PI * 2)
        context.fill()
      }

      animation = window.requestAnimationFrame(draw)
    }
    animation = window.requestAnimationFrame(draw)
    return () => window.cancelAnimationFrame(animation)
  }, [pending > 0])

  if (!pending) return null
  return <div className="request-spinner" role="status" aria-live="polite"><canvas ref={canvasRef} className="request-spinner-canvas" aria-hidden="true"/><span>Loading</span></div>
}
