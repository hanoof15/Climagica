'use client'

import { useRef, useState } from 'react'
import { motion } from 'framer-motion'
import { Loader2, Search, AlertCircle } from 'lucide-react'

const SUGGESTIONS = ['Tokyo', 'Reykjavik', 'Dubai', 'Santorini', 'Cape Town']

export function SearchOverlay({
  onSearch,
  loading,
  error,
}: {
  onSearch: (city: string) => void
  loading: boolean
  error: string | null
}) {
  const [value, setValue] = useState('')
  const composing = useRef(false)

  function submit(city?: string) {
    const q = (city ?? value).trim()
    if (!q || loading) return
    onSearch(q)
  }

  return (
    <div className="pointer-events-none absolute inset-x-0 top-0 z-30 flex flex-col items-center px-6 pt-28">
      <motion.div
        initial={{ opacity: 0, y: -20, filter: 'blur(8px)' }}
        animate={{ opacity: 1, y: 0, filter: 'blur(0px)' }}
        transition={{ duration: 0.7, ease: [0.22, 1, 0.36, 1] }}
        className="pointer-events-auto w-full max-w-xl"
      >
        <div className="mb-5 text-center">
          <h2 className="text-balance text-2xl font-semibold tracking-tight sm:text-3xl">
            Search any destination
          </h2>
          <p className="mt-1.5 text-sm text-muted-foreground">
            We&apos;ll chart a course and read the skies.
          </p>
        </div>

        <div
          className={`glass-strong flex items-center gap-3 rounded-2xl px-4 py-3 transition-shadow ${
            loading ? 'glow-ring' : ''
          }`}
        >
          {loading ? (
            <Loader2 className="size-5 shrink-0 animate-spin text-accent" />
          ) : (
            <Search className="size-5 shrink-0 text-accent" strokeWidth={2} />
          )}
          <input
            autoFocus
            value={value}
            onChange={(e) => setValue(e.target.value)}
            onCompositionStart={() => (composing.current = true)}
            onCompositionEnd={() => (composing.current = false)}
            onKeyDown={(e) => {
              if (
                e.key === 'Enter' &&
                !composing.current &&
                !e.nativeEvent.isComposing &&
                e.keyCode !== 229
              ) {
                submit()
              }
            }}
            placeholder="Search any city..."
            disabled={loading}
            className="w-full bg-transparent text-base text-foreground placeholder:text-muted-foreground/70 focus:outline-none disabled:opacity-60"
            aria-label="Search any city"
          />
          <button
            type="button"
            onClick={() => submit()}
            disabled={loading || !value.trim()}
            className="btn-glow hidden rounded-xl px-5 py-2 text-sm font-semibold text-primary-foreground disabled:opacity-40 disabled:animate-none sm:block"
          >
            Explore
          </button>
        </div>

        {error ? (
          <p className="mt-3 flex items-center justify-center gap-1.5 text-sm text-destructive">
            <AlertCircle className="size-4" /> {error}
          </p>
        ) : (
          <div className="mt-4 flex flex-wrap items-center justify-center gap-2">
            {SUGGESTIONS.map((city) => (
              <button
                key={city}
                type="button"
                onClick={() => {
                  setValue(city)
                  submit(city)
                }}
                disabled={loading}
                className="btn-chip rounded-full px-4 py-2 text-xs font-medium text-muted-foreground disabled:opacity-50"
              >
                {city}
              </button>
            ))}
          </div>
        )}
      </motion.div>
    </div>
  )
}
