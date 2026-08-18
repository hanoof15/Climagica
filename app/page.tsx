'use client'

import { useCallback,useEffect,useRef, useState } from 'react'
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
  const speak = useCallback(
    (message: string, onEnd?: () => void) => {
      if (typeof window === 'undefined') return
  
      const synth = window.speechSynthesis
  
      synth.cancel()
  
      const voices = synth.getVoices()
  
      const preferredVoiceNames = [
        'Samantha',
        'Karen',
        'Moira',
        'Google UK English Female',
        'Google US English Female',
        'Microsoft Zira',
        'Microsoft Jenny',
      ]
  
      const femaleVoice = voices.find((voice) =>
        preferredVoiceNames.some((name) =>
          voice.name.toLowerCase().includes(name.toLowerCase())
        )
      )
  
      const englishVoice =
        femaleVoice ??
        voices.find((voice) =>
          voice.lang.toLowerCase().startsWith('en')
        )
  
      const utterance = new SpeechSynthesisUtterance(message)
  
      if (englishVoice) {
        utterance.voice = englishVoice
      }
  
      utterance.rate = 0.9
      utterance.pitch = 1.08
      utterance.volume = 1
  
      if (onEnd) {
        utterance.onend = onEnd
      }
  
      synth.speak(utterance)
    },
    []
  )
  useEffect(() => {
    const synth = window.speechSynthesis
  
    const speakWelcome = () => {
      speak('Welcome to Climagica. Where would you like to travel today?')
    }
  
    if (synth.getVoices().length > 0) {
      speakWelcome()
    } else {
      synth.addEventListener('voiceschanged', speakWelcome, { once: true })
    }
  
    return () => {
      synth.removeEventListener('voiceschanged', speakWelcome)
    }
  }, [speak])
  const [phase, setPhase] = useState<Phase>('idle')
  const [target, setTarget] = useState<{ lat: number; lng: number } | null>(null)
  const [data, setData] = useState<WeatherData | null>(null)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null)
  const recommendationTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null)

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
      
      speak(`Charting your flight to ${weather.location.name}.`)
      
      setPhase('loading')
      if (timerRef.current) clearTimeout(timerRef.current)
        timerRef.current = setTimeout(() => {
          setPhase('result')
        
          speak(
            `We've arrived at your destination, ${weather.location.name}.`,
            () => {
              const shouldRecommend =
                weather.travel.level === 'excellent' ||
                weather.travel.level === 'good'
        
              if (shouldRecommend) {
                speak(
                  `I would recommend visiting ${weather.location.name} today.`
                )
              } else {
                speak(
                  `I would not recommend visiting ${weather.location.name} today.`
                )
              }
            }
          )
        }, (FLIGHT_DURATION + 1.2) * 1000)
    } catch {
      setError('Network error. Please try again.')
      setLoading(false)
      speak('Network error. Please try again.')
    }
  }, [speak])

  const handleClose = useCallback(() => {
    if (timerRef.current) clearTimeout(timerRef.current)
    if (recommendationTimerRef.current) {
      clearTimeout(recommendationTimerRef.current)
    }
  
    window.speechSynthesis.cancel()
  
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
      <div className="pointer-events-none absolute bottom-4 inset-x-0 z-40 flex justify-center">
  <p className="text-xs text-muted-foreground/60">
    © 2026 Sayeeda Hanoof Marium. All rights reserved.
  </p>
</div>


  </section>
    </main>
  )
}
