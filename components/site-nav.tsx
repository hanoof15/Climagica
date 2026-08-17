'use client'

import { motion } from 'framer-motion'
import { Globe2, Sparkles } from 'lucide-react'

const LINKS = [
  { label: 'Explore', href: '#explore' },
]

export function SiteNav() {
  return (
    <motion.header
      initial={{ y: -24, opacity: 0 }}
      animate={{ y: 0, opacity: 1 }}
      transition={{ duration: 0.8, ease: [0.22, 1, 0.36, 1] }}
      className="pointer-events-none fixed inset-x-0 top-0 z-50 flex justify-center px-4 pt-5"
    >
      <nav className="glass pointer-events-auto flex w-full max-w-5xl items-center justify-between rounded-full px-4 py-2.5 pl-5">
        <a href="#home" className="flex items-center gap-2.5">
          <span className="relative flex size-8 items-center justify-center">
            <span className="absolute inset-0 rounded-full bg-primary/25 blur-md" aria-hidden />
            <Globe2 className="relative size-5 text-accent" strokeWidth={1.75} />
          </span>
          <span className="text-base font-semibold tracking-tight text-foreground">
            Climagica<span className="text-accent">Cast</span>
          </span>
        </a>

        <ul className="hidden items-center gap-1 md:flex">
          {LINKS.map((link) => (
            <li key={link.label}>
              <a
                href={link.href}
                className="btn-pill rounded-full px-4 py-2 text-sm font-medium text-muted-foreground hover:text-foreground"
              >
                {link.label}
              </a>
            </li>
          ))}
        </ul>

        <a
          href="#explore"
          className="btn-glow flex items-center gap-2 rounded-full px-5 py-2 text-sm font-semibold text-primary-foreground"
        >
          <Sparkles className="size-4" strokeWidth={1.75} />
          <span className="hidden sm:inline">Launch</span>
        </a>
      </nav>
    </motion.header>
  )
}
