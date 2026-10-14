import { ImageDithering } from '@paper-design/shaders-react'
import hero from '../../assets/hero-event.jpg'
import closing from '../../assets/closing-event.jpg'

// Two crops of one photo from a real community event, supplied by the maintainer.
const photos = { hero, closing } as const

/** The brand frame: a real event photo, dithered in signal orange on night, under a schematic grid. Static, so reduced motion needs nothing extra. */
export function AssemblyField({ photo = 'hero', className = '' }: { photo?: keyof typeof photos; className?: string }) {
  return (
    <div aria-hidden className={`absolute inset-0 bg-night ${className}`}>
      <ImageDithering
        image={photos[photo]}
        fit="cover"
        type="8x8"
        size={3}
        colorSteps={2}
        colorBack="#00000000"
        colorFront="#FF5B1F"
        colorHighlight="#FFB088"
        className="absolute inset-0 h-full w-full"
      />
      <div className="landing-grid absolute inset-0" />
    </div>
  )
}
