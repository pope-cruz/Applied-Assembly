import { Dithering } from '@paper-design/shaders-react'
import { useReducedMotion } from 'motion/react'

/** The brand frame: a slow dithered field in signal orange under a schematic grid. Stops under reduced motion. */
export function AssemblyField({ className = '' }: { className?: string }) {
  const reduce = useReducedMotion() ?? false
  return (
    <div aria-hidden className={`absolute inset-0 bg-night ${className}`}>
      <Dithering
        colorBack="#0B0C0E"
        colorFront="#FF5B1F"
        shape="warp"
        type="4x4"
        size={2}
        scale={0.7}
        speed={reduce ? 0 : 0.2}
        className="absolute inset-0 h-full w-full"
      />
      <div className="landing-grid absolute inset-0" />
    </div>
  )
}
