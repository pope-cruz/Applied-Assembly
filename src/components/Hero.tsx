import { useRef } from 'react'
import { ImageDithering } from '@paper-design/shaders-react'
import { motion, useScroll, useTransform } from 'motion/react'
import { ArrowRight } from 'lucide-react'
import heroImage from '../assets/hero-landscape.jpg'
import { StartFree } from './landing/Nav'
import { ease } from './landing/storyboard'
import { EventWindow } from './mockups/EventWindow'
import { PhoneNowNext } from './mockups/PhoneNowNext'

const headline = ['Run', 'events', 'your', 'way.']

export function VineyardShader({ className = '' }: { className?: string }) {
  return (
    <ImageDithering
      originalColors
      inverted={false}
      type="8x8"
      size={1.5}
      colorSteps={5}
      image={heroImage}
      scale={1}
      fit="cover"
      colorBack="#00000000"
      colorFront="#94FFAF"
      colorHighlight="#EAFF94"
      className={`absolute inset-0 h-full w-full bg-[#000C38] ${className}`}
    />
  )
}

export function Hero() {
  const frame = useRef<HTMLDivElement>(null)
  const { scrollYProgress } = useScroll({ target: frame, offset: ['start end', 'start 0.25'] })
  const rotateX = useTransform(scrollYProgress, [0, 1], [14, 0])
  const scale = useTransform(scrollYProgress, [0, 1], [0.92, 1])
  const lift = useTransform(scrollYProgress, [0, 1], [60, 0])

  return (
    <section className="flex flex-col items-center pt-16 text-center md:pt-24">
      <motion.a
        href="#assistant"
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.7, delay: 0.1, ease }}
        className="group mb-8 inline-flex items-center gap-2 rounded-full border border-rule bg-white py-1.5 pl-1.5 pr-4 text-[14px] text-sage transition-colors hover:text-ink"
      >
        <span className="whitespace-nowrap rounded-full bg-lime px-2 py-0.5 text-[12px] font-medium text-ink">New</span>
        <span className="whitespace-nowrap">
          Plan from past events<span className="hidden sm:inline"> with your assistant</span>
        </span>
        <ArrowRight aria-hidden className="size-3.5 transition-transform group-hover:translate-x-0.5" />
      </motion.a>

      <h1 className="px-2 text-[clamp(2.75rem,9vw,6.5rem)] leading-[0.98] tracking-[-0.055em] text-balance text-ink">
        {headline.map((word, index) => (
          <span key={word}>
            <motion.span
              className="inline-block"
              initial={{ opacity: 0, y: '0.4em', filter: 'blur(10px)' }}
              animate={{ opacity: 1, y: 0, filter: 'blur(0px)' }}
              transition={{ duration: 0.9, delay: 0.15 + index * 0.08, ease }}
            >
              {word}
            </motion.span>
            {index < headline.length - 1 && ' '}
          </span>
        ))}
      </h1>

      <motion.p
        initial={{ opacity: 0, y: 16 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.8, delay: 0.5, ease }}
        className="mt-6 max-w-[34rem] px-4 text-[clamp(1.0625rem,2vw,1.3125rem)] leading-[1.5] tracking-[-0.015em] text-pretty text-sage"
      >
        One page per event for student orgs and community teams: to-dos before, the run of show on the day, and attendance after.
      </motion.p>

      <motion.div
        initial={{ opacity: 0, y: 16 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.8, delay: 0.62, ease }}
        className="mt-9 flex flex-col items-center gap-3 sm:flex-row"
      >
        <StartFree />
        <a
          href="#product"
          className="inline-flex min-h-11 items-center rounded-full px-6 text-base/6 tracking-[-0.01em] text-ink ring-1 ring-rule transition-colors ring-inset hover:bg-paper"
        >
          See how it works
        </a>
      </motion.div>
      <motion.p
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ duration: 0.8, delay: 0.8 }}
        className="mt-4 text-[13px] text-sage"
      >
        Free · Sign in with your email · Works on any phone
      </motion.p>

      <div ref={frame} className="mt-16 w-full [perspective:1600px] md:mt-20">
        <motion.div
          style={{ rotateX, scale, y: lift }}
          className="relative h-[520px] w-full origin-top overflow-clip rounded-[28px] md:h-[720px]"
        >
          <VineyardShader />
          <div
            className="pointer-events-none absolute inset-0"
            style={{ backgroundImage: 'linear-gradient(180deg, oklab(0% 0 0 / 0%) 40%, oklab(18.5% -0.023 0.014 / 55%) 100%)' }}
          />
          <motion.div
            initial={{ opacity: 0, y: 80 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 1.1, delay: 0.5, ease }}
            className="absolute inset-x-4 bottom-0 top-10 sm:inset-x-[6%] md:top-16"
          >
            <EventWindow />
          </motion.div>
          <motion.div
            initial={{ opacity: 0, y: 60, rotate: 4 }}
            animate={{ opacity: 1, y: 0, rotate: -3 }}
            transition={{ duration: 1.1, delay: 0.9, ease }}
            className="absolute bottom-[-60px] right-[3%] hidden lg:block"
          >
            <PhoneNowNext />
          </motion.div>
        </motion.div>
      </div>
    </section>
  )
}
