'use client'

import { useCallback, useRef, useState } from 'react'
import dynamic from 'next/dynamic'
import { AnimatePresence, motion } from 'framer-motion'
import { FLIGHT_DURATION, type Phase } from '@/lib/geo'
import type { WeatherData } from '@/lib/types'
import { SiteNav } from '@/components/site-nav'
import { HeroOverlay } from '@/components/hero-overlay'
import { SearchOverlay } from '@/components/search-overlay'
import { WeatherDashboard } from '@/components/weather/weather-dashboard'


const EarthScene = dynamic(() => import('@/components/earth/earth-scene'), {
  ssr: false,
})

export default function Page() {
  const [phase, setPhase] = useState<Phase>('idle')
  const [target, setTarget] = useState<{ lat: number; lng: number } | null>(null)
  const [data, setData] = useState<WeatherData | null>(null)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null)

  const enterSearch = useCallback(() => {
    setPhase((p) => (p === 'idle' ? 'search' : p))
  }, [])

  const handleSearch = useCallback(async (city: string) => {
    setLoading(true)
    setError(null)
    try {
      const res = await fetch(`/api/weather?city=${encodeURIComponent(city)}`)
      const json = await res.json()
      if (!res.ok) {
        setError(json.error ?? 'Something went wrong.')
        setLoading(false)
        return
      }
      const weather = json as WeatherData
      setData(weather)
      setTarget({ lat: weather.location.lat, lng: weather.location.lng })
      setPhase('loading')
      setLoading(false)
      if (timerRef.current) clearTimeout(timerRef.current)
      // hold on loading phase long enough for the full flight arc + brief pause
      timerRef.current = setTimeout(() => setPhase('result'), (FLIGHT_DURATION + 1.2) * 1000)
    } catch {
      setError('Network error. Please try again.')
      setLoading(false)
    }
  }, [])

  const handleClose = useCallback(() => {
    if (timerRef.current) clearTimeout(timerRef.current)
    setPhase('search')
    setData(null)
    setTarget(null)
    setError(null)
  }, [])

  const darkenLevel =
    phase === 'result' ? 0.72 : phase === 'loading' ? 0.5 : phase === 'search' ? 0.32 : 0

  return (
    <main className="bg-background">

<section
    id="home"
    className="relative h-screen overflow-hidden">
      {/* Ambient background glow */}
      <div
        aria-hidden
        className="pointer-events-none absolute inset-0 z-0"
        style={{
          background:
            'radial-gradient(ellipse 80% 60% at 50% 45%, oklch(0.28 0.09 255 / 0.55), transparent 70%), radial-gradient(circle at 50% 120%, oklch(0.5 0.15 235 / 0.25), transparent 55%)',
        }}
      />

      {/* 3D Earth */}
      <div className="absolute inset-0 z-10">
        <EarthScene phase={phase} target={target} onEarthClick={enterSearch} />
      </div>

      {/* Darkening overlay */}
      <motion.div
        aria-hidden
        className="pointer-events-none absolute inset-0 z-20 bg-background"
        animate={{ opacity: darkenLevel }}
        transition={{ duration: 0.9, ease: 'easeInOut' }}
      />

      <SiteNav />

      <AnimatePresence mode="wait">
        {phase === 'idle' && (
          <motion.div key="hero" exit={{ opacity: 0 }} transition={{ duration: 0.5 }}>
            <HeroOverlay onHint={enterSearch} />
          </motion.div>
        )}

        {(phase === 'search' || phase === 'loading') && (
          <motion.div key="search" exit={{ opacity: 0, y: -20 }} transition={{ duration: 0.5 }}>
            <SearchOverlay onSearch={handleSearch} loading={loading || phase === 'loading'} error={error} />
          </motion.div>
        )}
      </AnimatePresence>

      {/* Loading caption during flight animation */}
      <AnimatePresence>
        {phase === 'loading' && data && (
          <motion.div
            key="loading-caption"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="pointer-events-none absolute inset-x-0 bottom-16 z-30 flex justify-center"
          >
            <div className="glass flex items-center gap-3 rounded-full px-5 py-2.5">
              <span className="size-2 rounded-full bg-accent animate-pulse-glow" />
              <span className="text-sm text-muted-foreground">
                Charting course to{' '}
                <span className="font-medium text-foreground">{data.location.name}</span>…
              </span>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Weather dashboard */}
      <AnimatePresence>
        {phase === 'result' && data && (
          <WeatherDashboard key="dashboard" data={data} onClose={handleClose} />
        )}
      </AnimatePresence>
  </section>
    </main>
  )
}
