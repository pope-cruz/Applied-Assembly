import { motion } from 'motion/react'
import { ArrowRight } from 'lucide-react'
import { ease } from './storyboard'
import { Wordmark } from './Wordmark'

const links = [
  { href: '#product', label: 'Product' },
  { href: '#history', label: 'History' },
  { href: '#assistant', label: 'Assistant' },
  { href: '#next', label: 'Next' },
] as const

export function StartFree({ tone = 'ink', className = '' }: { tone?: 'ink' | 'signal'; className?: string }) {
  const colors = tone === 'signal' ? 'bg-signal text-ink hover:bg-white' : 'bg-ink text-white hover:bg-graphite'
  return (
    <a
      href="/app/sign-in"
      className={`group inline-flex min-h-11 items-center justify-center gap-2 rounded-full px-6 text-base/6 font-medium tracking-[-0.01em] transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink ${colors} ${className}`}
    >
      Start free
      <ArrowRight aria-hidden className="size-4 transition-transform group-hover:translate-x-0.5" />
    </a>
  )
}

export function Nav() {
  return (
    <motion.header
      initial={{ opacity: 0, y: -16 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.7, ease }}
      className="sticky top-3 z-50 mx-auto flex h-14 w-full max-w-[1200px] items-center justify-between gap-4 rounded-full border border-rule/80 bg-white/80 pl-5 pr-2 backdrop-blur-md md:pl-6"
    >
      <a href="/" aria-label="Applied Assembly home" className="flex min-h-11 items-center text-[19px] text-ink max-[389px]:text-[16px]">
        <Wordmark />
      </a>
      <nav aria-label="Sections" className="hidden items-center gap-8 md:flex">
        {links.map((link) => (
          <a key={link.href} href={link.href} className="text-[15px] tracking-[-0.01em] text-slate transition-colors hover:text-ink">
            {link.label}
          </a>
        ))}
      </nav>
      <div className="flex items-center gap-1 sm:gap-3">
        <a href="/app/sign-in" className="flex min-h-11 items-center px-3 text-[15px] tracking-[-0.01em] text-ink">
          Sign in
        </a>
        <StartFree className="!min-h-10 !px-4 text-[15px] max-[419px]:hidden" />
      </div>
    </motion.header>
  )
}
