import { useEffect, useRef, useState } from 'react'
import { useInView, useReducedMotion } from 'motion/react'

export const ease = [0.22, 1, 0.36, 1] as const

/**
 * Steps through a looping storyboard while its element is on screen.
 * `durations[i]` is how long step i holds. Reduced motion holds the last step,
 * which every mockup treats as its finished, fully explained state.
 */
export function useStoryboard<T extends Element>(durations: readonly number[]) {
  const ref = useRef<T>(null)
  const inView = useInView(ref, { amount: 0.3 })
  const reduce = useReducedMotion() ?? false
  // `cycle` counts loops so typed text can be keyed to retype on each pass.
  const [{ step, cycle }, setState] = useState({ step: 0, cycle: 0 })

  useEffect(() => {
    if (reduce || !inView) return
    const id = window.setTimeout(
      () => setState((current) => (current.step + 1 < durations.length ? { ...current, step: current.step + 1 } : { step: 0, cycle: current.cycle + 1 })),
      durations[step],
    )
    return () => window.clearTimeout(id)
  }, [durations, inView, reduce, step])

  return { ref, step: reduce ? durations.length - 1 : step, cycle, reduce }
}
