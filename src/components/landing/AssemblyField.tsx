import { ImageDithering } from '@paper-design/shaders-react'
import hackathon from '../../assets/hero-hackathon.jpg'
import meetup from '../../assets/closing-meetup.jpg'

const photos = { hackathon, meetup } as const

/** The brand frame: a real event photo, dithered in signal orange on night, under a schematic grid. Static, so reduced motion needs nothing extra. */
export function AssemblyField({ photo = 'hackathon', className = '' }: { photo?: keyof typeof photos; className?: string }) {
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
