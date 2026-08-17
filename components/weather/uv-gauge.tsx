'use client'

import { motion } from 'framer-motion'

function uvInfo(uv: number): { label: string; color: string } {
  if (uv < 3) return { label: 'Low', color: 'oklch(0.78 0.16 155)' }
  if (uv < 6) return { label: 'Moderate', color: 'oklch(0.83 0.15 85)' }
  if (uv < 8) return { label: 'High', color: 'oklch(0.72 0.18 55)' }
  if (uv < 11) return { label: 'Very High', color: 'oklch(0.64 0.2 25)' }
  return { label: 'Extreme', color: 'oklch(0.6 0.22 320)' }
}

export function UvGauge({ uv }: { uv: number }) {
  const { label, color } = uvInfo(uv)
  const pct = Math.min(1, uv / 11)
  // semicircle arc from 180deg to 0deg
  const r = 52
  const cx = 70
  const cy = 66
  const startAngle = Math.PI
  const endAngle = Math.PI - pct * Math.PI
  const x1 = cx + r * Math.cos(startAngle)
  const y1 = cy + r * Math.sin(startAngle)
  const x2 = cx + r * Math.cos(endAngle)
  const y2 = cy + r * Math.sin(endAngle)
  const largeArc = pct > 0.5 ? 1 : 0

  const bgX2 = cx + r * Math.cos(0)
  const bgY2 = cy + r * Math.sin(0)

  return (
    <div className="glass flex flex-col rounded-3xl p-5">
      <span className="text-sm font-medium text-muted-foreground">UV Index</span>
      <div className="mt-1 flex flex-col items-center">
        <svg viewBox="0 0 140 80" className="w-full max-w-[160px]">
          <path
            d={`M ${cx - r} ${cy} A ${r} ${r} 0 0 1 ${bgX2} ${bgY2}`}
            fill="none"
            stroke="oklch(1 0 0 / 0.1)"
            strokeWidth="9"
            strokeLinecap="round"
          />
          <motion.path
            d={`M ${x1} ${y1} A ${r} ${r} 0 ${largeArc} 1 ${x2} ${y2}`}
            fill="none"
            stroke={color}
            strokeWidth="9"
            strokeLinecap="round"
            initial={{ pathLength: 0 }}
            animate={{ pathLength: 1 }}
            transition={{ duration: 1.2, ease: 'easeOut' }}
            style={{ filter: `drop-shadow(0 0 5px ${color})` }}
          />
          <text
            x="70"
            y="60"
            textAnchor="middle"
            className="fill-foreground font-mono"
            fontSize="26"
            fontWeight="600"
          >
            {uv}
          </text>
        </svg>
        <span className="text-sm font-medium" style={{ color }}>
          {label}
        </span>
      </div>
    </div>
  )
}
