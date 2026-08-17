'use client'

import { motion } from 'framer-motion'
import { MousePointerClick } from 'lucide-react'

export function HeroOverlay({ onHint }: { onHint: () => void }) {
  return (
<div className="pointer-events-none absolute inset-0 z-30 flex flex-col items-center justify-between px-6 py-24">
      {/* Headline */}
      <motion.div
        initial={{ opacity: 0, y: 24 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 1, delay: 0.2, ease: [0.22, 1, 0.36, 1] }}
        className="mt-8 max-w-2xl text-center"
      >
        <span className="mb-4 inline-flex items-center gap-2 rounded-full border border-border bg-foreground/5 px-3.5 py-1.5 text-xs font-medium tracking-wide text-muted-foreground backdrop-blur-md">
          <span className="size-1.5 rounded-full bg-accent animate-pulse-glow" aria-hidden />
          Real-time weather intelligence
        </span>
        <h1 className="text-balance text-4xl font-semibold leading-[1.05] tracking-tight text-glow sm:text-6xl">
          Where will you go next?
        </h1>
        <p className="mx-auto mt-5 max-w-md text-pretty text-base text-muted-foreground sm:text-lg">
          Explore weather before you travel.
        </p>
      </motion.div>

      {/* Click the Earth hint */}
      <motion.button
        type="button"
        onClick={onHint}
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ duration: 1, delay: 1 }}
        className="pointer-events-auto group mb-4 flex flex-col items-center gap-3"
      >
        <span className="btn-glow flex items-center gap-2.5 rounded-full px-6 py-3 text-sm font-semibold tracking-wide text-primary-foreground">
          <MousePointerClick className="size-4.5 animate-pulse-glow" strokeWidth={2.25} />
          Click the Earth
        </span>
      </motion.button>
    </div>
  )
}
