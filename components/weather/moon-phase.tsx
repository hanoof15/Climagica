'use client'

const SYNODIC = 29.53058867
// Known new moon reference: 2000-01-06 18:14 UTC
const REF = Date.UTC(2000, 0, 6, 18, 14, 0)

function moonFraction(date = new Date()): number {
  const days = (date.getTime() - REF) / 86400000
  let f = (days % SYNODIC) / SYNODIC
  if (f < 0) f += 1
  return f
}

function phaseName(f: number): string {
  if (f < 0.03 || f > 0.97) return 'New Moon'
  if (f < 0.22) return 'Waxing Crescent'
  if (f < 0.28) return 'First Quarter'
  if (f < 0.47) return 'Waxing Gibbous'
  if (f < 0.53) return 'Full Moon'
  if (f < 0.72) return 'Waning Gibbous'
  if (f < 0.78) return 'Last Quarter'
  return 'Waning Crescent'
}

function litPath(cx: number, cy: number, R: number, f: number): string {
  const rad = f * 2 * Math.PI
  const rx = R * Math.cos(rad)
  const waxing = f <= 0.5
  const outerSweep = waxing ? 1 : 0
  const innerSweep = rx > 0 ? outerSweep : 1 - outerSweep
  return `M ${cx} ${cy - R} A ${R} ${R} 0 0 ${outerSweep} ${cx} ${cy + R} A ${Math.abs(
    rx,
  )} ${R} 0 0 ${innerSweep} ${cx} ${cy - R} Z`
}

export function MoonPhase() {
  const f = moonFraction()
  const illum = Math.round(((1 - Math.cos(f * 2 * Math.PI)) / 2) * 100)

  return (
    <div className="glass flex flex-col rounded-3xl p-5">
      <span className="text-sm font-medium text-muted-foreground">Moon Phase</span>
      <div className="mt-2 flex items-center gap-4">
        <svg viewBox="0 0 100 100" className="size-20 shrink-0">
          <circle cx="50" cy="50" r="40" fill="oklch(0.24 0.02 262)" />
          <path d={litPath(50, 50, 40, f)} fill="oklch(0.92 0.02 250)" />
          <circle
            cx="50"
            cy="50"
            r="40"
            fill="none"
            stroke="oklch(1 0 0 / 0.12)"
            strokeWidth="1"
          />
        </svg>
        <div>
          <p className="text-base font-medium text-foreground">{phaseName(f)}</p>
          <p className="font-mono text-sm text-muted-foreground">{illum}% illuminated</p>
        </div>
      </div>
    </div>
  )
}
