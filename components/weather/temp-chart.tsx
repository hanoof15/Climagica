'use client'

import { motion } from 'framer-motion'
import type { HourlyPoint } from '@/lib/types'

export function TempChart({ hourly }: { hourly: HourlyPoint[] }) {
  const data = hourly.slice(0, 24)
  if (data.length < 2) return null

  const W = 720
  const H = 220
  const padX = 16
  const padY = 34

  const temps = data.map((d) => d.temp)
  const min = Math.min(...temps)
  const max = Math.max(...temps)
  const range = max - min || 1

  const xFor = (i: number) => padX + (i / (data.length - 1)) * (W - padX * 2)
  const yFor = (t: number) => padY + (1 - (t - min) / range) * (H - padY * 2)

  const linePts = data.map((d, i) => `${xFor(i)},${yFor(d.temp)}`).join(' ')
  const areaPts = `${padX},${H - padY} ${linePts} ${W - padX},${H - padY}`

  // label every 4 hours
  const labelIdx = data.map((_, i) => i).filter((i) => i % 4 === 0)

  return (
    <div className="glass rounded-3xl p-5 sm:p-6">
      <div className="mb-1 flex items-baseline justify-between">
        <h3 className="text-sm font-medium text-muted-foreground">24-Hour Temperature</h3>
        <span className="font-mono text-xs text-muted-foreground">
          {min}° / {max}°
        </span>
      </div>

      <svg viewBox={`0 0 ${W} ${H}`} className="w-full" preserveAspectRatio="none">
        <defs>
          <linearGradient id="tempFill" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="oklch(0.66 0.19 250)" stopOpacity="0.45" />
            <stop offset="100%" stopColor="oklch(0.66 0.19 250)" stopOpacity="0" />
          </linearGradient>
          <linearGradient id="tempLine" x1="0" y1="0" x2="1" y2="0">
            <stop offset="0%" stopColor="oklch(0.66 0.19 250)" />
            <stop offset="100%" stopColor="oklch(0.82 0.13 210)" />
          </linearGradient>
        </defs>

        <motion.polygon
          points={areaPts}
          fill="url(#tempFill)"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ duration: 0.8, delay: 0.3 }}
        />
        <motion.polyline
          points={linePts}
          fill="none"
          stroke="url(#tempLine)"
          strokeWidth="2.5"
          strokeLinecap="round"
          strokeLinejoin="round"
          initial={{ pathLength: 0 }}
          animate={{ pathLength: 1 }}
          transition={{ duration: 1.4, ease: 'easeInOut' }}
          style={{ filter: 'drop-shadow(0 0 6px oklch(0.66 0.19 250 / 0.6))' }}
        />

        {labelIdx.map((i) => (
          <g key={i}>
            <circle cx={xFor(i)} cy={yFor(data[i].temp)} r="3" fill="oklch(0.82 0.13 210)" />
            <text
              x={xFor(i)}
              y={yFor(data[i].temp) - 12}
              textAnchor="middle"
              className="fill-foreground font-mono"
              fontSize="13"
            >
              {data[i].temp}°
            </text>
            <text
              x={xFor(i)}
              y={H - 10}
              textAnchor="middle"
              className="fill-muted-foreground"
              fontSize="12"
            >
              {data[i].hour}
            </text>
          </g>
        ))}
      </svg>
    </div>
  )
}
