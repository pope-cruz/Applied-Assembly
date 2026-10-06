import { useEffect, useState, type ReactNode } from 'react'
import { motion, useReducedMotion } from 'motion/react'
import { ease } from './storyboard'

/** Types `text` one character at a time from mount. Remount (or change `key`) to retype. */
export function Typed({ text, speed = 38, caret = true }: { text: string; speed?: number; caret?: boolean }) {
  const reduce = useReducedMotion() ?? false
  const [count, setCount] = useState(0)
  const shown = reduce ? text.length : count

  useEffect(() => {
    if (reduce || count >= text.length) return
    const id = window.setTimeout(() => setCount((current) => current + 1), speed)
    return () => window.clearTimeout(id)
  }, [count, reduce, speed, text.length])

  return (
    <>
      {text.slice(0, shown)}
      {caret && shown < text.length && <span className="landing-caret ml-px inline-block h-[1em] w-px translate-y-[0.15em] bg-current" />}
    </>
  )
}

/** Fades and lifts its content in the first time it scrolls into view. */
export function Reveal({ children, delay = 0, className }: { children: ReactNode; delay?: number; className?: string }) {
  return (
    <motion.div
      className={className}
      initial={{ opacity: 0, y: 28, filter: 'blur(6px)' }}
      whileInView={{ opacity: 1, y: 0, filter: 'blur(0px)' }}
      viewport={{ once: true, amount: 0.25 }}
      transition={{ duration: 0.8, delay, ease }}
    >
      {children}
    </motion.div>
  )
}

/** Two-tone section heading: the claim in ink, the explanation in sage. */
export function SectionTitle({ claim, detail, className = '' }: { claim: string; detail: string; className?: string }) {
  return (
    <h2 className={`max-w-[22ch] text-[clamp(2rem,5vw,3.5rem)] leading-[1.04] tracking-[-0.045em] text-balance text-ink ${className}`}>
      {claim} <span className="text-sage">{detail}</span>
    </h2>
  )
}
