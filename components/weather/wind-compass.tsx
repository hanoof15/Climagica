'use client'

import { motion } from 'framer-motion'
import { Navigation } from 'lucide-react'

function dirLabel(deg: number): string {
  const dirs = ['N', 'NE', 'E', 'SE', 'S', 'SW', 'W', 'NW']
  return dirs[Math.round(deg / 45) % 8]
}

export function WindCompass({ speed, direction }: { speed: number; direction: number }) {
  return (
    <div className="glass flex flex-col rounded-3xl p-5">
      <span className="text-sm font-medium text-muted-foreground">Wind</span>
      <div className="mt-3 flex items-center gap-4">
        <div className="relative flex size-24 items-center justify-center rounded-full border border-border">
          {['N', 'E', 'S', 'W'].map((d, i) => (
            <span
              key={d}
              className="absolute text-[10px] font-medium text-muted-foreground"
              style={{
                transform: `rotate(${i * 90}deg) translateY(-42px) rotate(${-i * 90}deg)`,
              }}
            >
              {d}
            </span>
          ))}
          <motion.div
            initial={{ rotate: 0 }}
            animate={{ rotate: direction }}
            transition={{ duration: 1, ease: [0.22, 1, 0.36, 1] }}
          >
            <Navigation
              className="size-7 text-accent"
              fill="currentColor"
              style={{ filter: 'drop-shadow(0 0 6px oklch(0.82 0.13 210 / 0.6))' }}
            />
          </motion.div>
        </div>
        <div>
          <p className="font-mono text-3xl font-semibold tabular-nums">{speed}</p>
          <p className="text-xs text-muted-foreground">km/h · {dirLabel(direction)}</p>
        </div>
      </div>
    </div>
  )
}
