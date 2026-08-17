'use client'

import { useEffect, useState } from 'react'
import { motion } from 'framer-motion'
import { Check, TriangleAlert, Plane } from 'lucide-react'
import type { TravelIntelligence } from '@/lib/types'

const LEVEL_COLOR: Record<string, string> = {
  excellent: 'oklch(0.78 0.16 155)',
  good: 'oklch(0.82 0.13 210)',
  fair: 'oklch(0.83 0.15 85)',
  poor: 'oklch(0.64 0.2 25)',
}

export function TravelScore({ travel }: { travel: TravelIntelligence }) {
  const color = LEVEL_COLOR[travel.level] ?? LEVEL_COLOR.good
  const radius = 78
  const circumference = 2 * Math.PI * radius
  const [progress, setProgress] = useState(0)

  useEffect(() => {
    const t = setTimeout(() => setProgress(travel.score), 250)
    return () => clearTimeout(t)
  }, [travel.score])

  const offset = circumference - (progress / 100) * circumference

  return (
    <div className="glass flex h-full flex-col items-center rounded-3xl p-6 sm:p-8">
      <div className="flex items-center gap-2 text-sm font-medium text-muted-foreground">
        <Plane className="size-4 text-accent" />
        Travel Intelligence
      </div>

      <div className="relative mt-6 flex size-[200px] items-center justify-center">
        <svg className="size-full -rotate-90" viewBox="0 0 180 180">
          <circle
            cx="90"
            cy="90"
            r={radius}
            fill="none"
            stroke="oklch(1 0 0 / 0.08)"
            strokeWidth="10"
          />
          <motion.circle
            cx="90"
            cy="90"
            r={radius}
            fill="none"
            stroke={color}
            strokeWidth="10"
            strokeLinecap="round"
            strokeDasharray={circumference}
            initial={{ strokeDashoffset: circumference }}
            animate={{ strokeDashoffset: offset }}
            transition={{ duration: 1.4, ease: [0.22, 1, 0.36, 1] }}
            style={{ filter: `drop-shadow(0 0 8px ${color})` }}
          />
        </svg>
        <div className="absolute flex flex-col items-center">
          <span
            className="font-mono text-5xl font-semibold tabular-nums"
            style={{ color, textShadow: `0 0 22px ${color}66` }}
          >
            {Math.round(progress)}
          </span>
          <span className="text-xs text-muted-foreground">out of 100</span>
        </div>
      </div>

      <div
        className="mt-6 rounded-full px-4 py-1.5 text-sm font-semibold"
        style={{ background: `${color}22`, color, border: `1px solid ${color}55` }}
      >
        {travel.badge}
      </div>

      <ul className="mt-6 w-full space-y-2">
        {travel.reasons.map((r) => (
          <li key={r} className="flex items-center gap-2.5 text-sm text-foreground/90">
            <Check className="size-4 shrink-0 text-[oklch(0.78_0.16_155)]" strokeWidth={2.5} />
            {r}
          </li>
        ))}
        {travel.warnings.map((w) => (
          <li key={w} className="flex items-center gap-2.5 text-sm text-foreground/90">
            <TriangleAlert
              className="size-4 shrink-0 text-[oklch(0.83_0.15_85)]"
              strokeWidth={2.25}
            />
            {w}
          </li>
        ))}
      </ul>
    </div>
  )
}
