'use client'

import { motion } from 'framer-motion'
import {
  Thermometer,
  Droplets,
  Gauge,
  Eye,
  Sunrise,
  Sunset,
  CloudRain,
  MapPin,
  X,
  Wind as WindIcon,
} from 'lucide-react'
import type { WeatherData } from '@/lib/types'
import { WeatherIcon } from './weather-icon'
import { TravelScore } from './travel-score'
import { TempChart } from './temp-chart'
import { UvGauge } from './uv-gauge'
import { WindCompass } from './wind-compass'
import { MoonPhase } from './moon-phase'

function StatCard({
  icon: Icon,
  label,
  value,
  unit,
  sub,
  delay = 0,
}: {
  icon: typeof Thermometer
  label: string
  value: string | number
  unit?: string
  sub?: string
  delay?: number
}) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 16 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.5, delay, ease: [0.22, 1, 0.36, 1] }}
      className="glass flex flex-col justify-between rounded-2xl p-4"
    >
      <div className="flex items-center gap-2 text-xs font-medium text-muted-foreground">
        <Icon className="size-4 text-accent" strokeWidth={1.75} />
        {label}
      </div>
      <div className="mt-3 flex items-baseline gap-1">
        <span className="font-mono text-2xl font-semibold tabular-nums text-foreground">
          {value}
        </span>
        {unit && <span className="text-sm text-muted-foreground">{unit}</span>}
      </div>
      {sub && <span className="mt-0.5 text-xs text-muted-foreground">{sub}</span>}
    </motion.div>
  )
}

function AqiCard({ aqi, category, pm25 }: { aqi: number; category: string; pm25: number }) {
  const color =
    aqi <= 50
      ? 'oklch(0.78 0.16 155)'
      : aqi <= 100
        ? 'oklch(0.83 0.15 85)'
        : aqi <= 150
          ? 'oklch(0.72 0.18 55)'
          : 'oklch(0.64 0.2 25)'
  return (
    <div className="glass flex flex-col rounded-3xl p-5">
      <span className="text-sm font-medium text-muted-foreground">Air Quality</span>
      <div className="mt-2 flex items-baseline gap-2">
        <span className="font-mono text-4xl font-semibold tabular-nums" style={{ color }}>
          {aqi}
        </span>
        <span className="text-sm font-medium" style={{ color }}>
          US AQI
        </span>
      </div>
      <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-foreground/10">
        <div
          className="h-full rounded-full"
          style={{ width: `${Math.min(100, (aqi / 200) * 100)}%`, background: color }}
        />
      </div>
      <span className="mt-2 text-sm" style={{ color }}>
        {category}
      </span>
      <span className="mt-0.5 font-mono text-xs text-muted-foreground">
        PM2.5 · {pm25} µg/m³
      </span>
    </div>
  )
}

export function WeatherDashboard({ data, onClose }: { data: WeatherData; onClose: () => void }) {
  const { location, current, airQuality, sun, rainProbability } = data

  return (
    <motion.section
      initial={{ y: '100%' }}
      animate={{ y: 0 }}
      exit={{ y: '100%' }}
      transition={{ type: 'spring', damping: 30, stiffness: 220 }}
      className="glass-strong no-scrollbar fixed inset-x-0 bottom-0 z-40 max-h-[86vh] overflow-y-auto rounded-t-[2rem] border-t"
      aria-label={`Weather for ${location.name}`}
    >
      {/* Sticky header */}
      <div className="glass-strong sticky top-0 z-10 border-b border-border px-5 py-4 sm:px-8">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-4">
          <div className="flex items-center gap-4">
            <div className="flex size-14 items-center justify-center rounded-2xl bg-primary/15">
              <WeatherIcon
                code={current.code}
                isDay={current.isDay}
                className="size-8 text-accent"
              />
            </div>
            <div>
              <div className="flex items-center gap-1.5 text-sm text-muted-foreground">
                <MapPin className="size-3.5 text-accent" />
                {[location.admin, location.country].filter(Boolean).join(', ')}
              </div>
              <h2 className="text-xl font-semibold tracking-tight sm:text-2xl">
                {location.name}
              </h2>
            </div>
          </div>

          <div className="flex items-center gap-4">
            <div className="text-right">
              <div className="flex items-start">
                <span className="font-mono text-4xl font-semibold tabular-nums text-glow sm:text-5xl">
                  {current.temp}
                </span>
                <span className="mt-1 text-xl text-muted-foreground">°C</span>
              </div>
              <p className="text-sm text-muted-foreground">{current.condition}</p>
            </div>
            <button
              type="button"
              onClick={onClose}
              className="flex size-10 items-center justify-center rounded-full border border-border bg-foreground/5 transition-colors hover:bg-foreground/10"
              aria-label="Close weather dashboard"
            >
              <X className="size-5" />
            </button>
          </div>
        </div>
      </div>

      {/* Content */}
      <div className="mx-auto max-w-6xl space-y-4 px-5 py-6 sm:px-8">
        {/* Main grid: travel score + current stats + chart */}
        <div className="grid gap-4 lg:grid-cols-3">
          <div className="lg:col-span-1">
            <TravelScore travel={data.travel} />
          </div>

          <div className="flex flex-col gap-4 lg:col-span-2">
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
              <StatCard
                icon={Thermometer}
                label="Feels Like"
                value={current.feelsLike}
                unit="°C"
                delay={0.05}
              />
              <StatCard
                icon={Droplets}
                label="Humidity"
                value={current.humidity}
                unit="%"
                delay={0.1}
              />
              <StatCard
                icon={Gauge}
                label="Pressure"
                value={current.pressure}
                unit="hPa"
                delay={0.15}
              />
              <StatCard
                icon={Eye}
                label="Visibility"
                value={(current.visibility / 1000).toFixed(1)}
                unit="km"
                delay={0.2}
              />
              <StatCard
                icon={CloudRain}
                label="Rain Chance"
                value={rainProbability}
                unit="%"
                delay={0.25}
              />
              <StatCard
                icon={WindIcon}
                label="Wind"
                value={current.wind}
                unit="km/h"
                delay={0.3}
              />
              <StatCard
                icon={Sunrise}
                label="Sunrise"
                value={sun.sunrise}
                delay={0.35}
              />
              <StatCard icon={Sunset} label="Sunset" value={sun.sunset} delay={0.4} />
            </div>

            <TempChart hourly={data.hourly} />
          </div>
        </div>

        {/* Insights: UV, Wind, AQI, Moon */}
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <UvGauge uv={current.uvIndex} />
          <WindCompass speed={current.wind} direction={current.windDir} />
          <AqiCard aqi={airQuality.usAqi} category={airQuality.category} pm25={airQuality.pm25} />
          <MoonPhase />
        </div>

        {/* 7-day forecast */}
        <div className="glass rounded-3xl p-5 sm:p-6">
          <h3 className="mb-4 text-sm font-medium text-muted-foreground">7-Day Forecast</h3>
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4 lg:grid-cols-7">
            {data.daily.map((d, i) => (
              <motion.div
                key={d.date}
                initial={{ opacity: 0, y: 14 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.45, delay: i * 0.05 }}
                className="flex flex-col items-center gap-2 rounded-2xl border border-border bg-foreground/5 p-3"
              >
                <span className="text-sm font-medium">{i === 0 ? 'Today' : d.label}</span>
                <WeatherIcon code={d.code} className="size-7 text-accent" />
                <div className="flex items-center gap-1.5 text-sm">
                  <span className="font-mono font-semibold">{d.max}°</span>
                  <span className="font-mono text-muted-foreground">{d.min}°</span>
                </div>
                <span className="flex items-center gap-1 text-xs text-muted-foreground">
                  <CloudRain className="size-3" />
                  {d.precipProb}%
                </span>
              </motion.div>
            ))}
          </div>
        </div>
      </div>
    </motion.section>
  )
}
