import type { ReactNode } from 'react'
import { Eyebrow, Reveal, SectionTitle } from './landing/motion'
import { DayGrid } from './mockups/DayGrid'
import { PdfHandout } from './mockups/PdfHandout'
import { PhoneNowNext } from './mockups/PhoneNowNext'
import { SheetEntry } from './mockups/SheetEntry'
import { VenueRequest } from './mockups/VenueRequest'

const audiences = ['University tech clubs', 'Hackathon teams', 'Dev and AI meetups', 'Developer relations']

const eventTypes = [
  'Hackathons',
  'Hack nights',
  'Workshops',
  'Speaker nights',
  'AI meetups',
  'Demo days',
  'Tech talks',
  'Open-source sprints',
  'Career fairs',
  'Sponsor dinners',
  'Reading groups',
  'Launch events',
]

export function EventTypes() {
  return (
    <section aria-label="Who runs on Applied Assembly" className="py-20 text-center md:py-28">
      <p className="text-[15px] tracking-[-0.01em] text-slate">Built for the people who run</p>
      <ul className="mx-auto mt-5 flex max-w-[56rem] flex-wrap justify-center gap-x-6 gap-y-2 px-4 font-mono text-[13px] uppercase tracking-[0.06em] text-ink">
        {audiences.map((audience) => (
          <li key={audience} className="flex items-center gap-2">
            <span aria-hidden className="size-1.5 bg-signal" />
            {audience}
          </li>
        ))}
      </ul>
      <div className="landing-fade-edges mt-9 overflow-hidden">
        <ul className="landing-marquee flex w-max gap-3" aria-label="Event types">
          {[...eventTypes, ...eventTypes].map((type, index) => (
            <li
              key={index}
              aria-hidden={index >= eventTypes.length}
              className="whitespace-nowrap rounded-full border border-rule px-5 py-2.5 text-[17px] tracking-[-0.02em] text-ink"
            >
              {type}
            </li>
          ))}
        </ul>
      </div>
    </section>
  )
}

function Card({ claim, detail, children, className = '' }: { claim: string; detail: string; children: ReactNode; className?: string }) {
  return (
    <article className={`flex flex-col overflow-hidden rounded-[28px] bg-paper ${className}`}>
      <h3 className="max-w-[26ch] p-7 pb-0 text-[clamp(1.25rem,2.2vw,1.625rem)] leading-[1.2] tracking-[-0.03em] text-ink md:p-9 md:pb-0">
        {claim} <span className="text-slate">{detail}</span>
      </h3>
      <div className="flex flex-1 items-center justify-center px-5 pb-8 pt-8 md:px-9 md:pb-10">{children}</div>
    </article>
  )
}

export function Features() {
  return (
    <section id="product" className="scroll-mt-24 px-2 md:px-6">
      <Reveal>
        <Eyebrow index="01" label="Plan and run" className="mb-6" />
        <SectionTitle claim="One page per event." detail="Before, day of, and after." />
      </Reveal>

      <div className="mt-12 grid gap-4 lg:grid-cols-2">
        <Reveal>
          <Card claim="To-dos that type like a sheet." detail="Tab across, Enter for the next row." className="h-full">
            <SheetEntry />
          </Card>
        </Reveal>
        <Reveal delay={0.08}>
          <Card claim="See the day as it runs." detail="One column per person. Run long and the rest moves." className="h-full">
            <DayGrid />
          </Card>
        </Reveal>
      </div>

      <div className="mt-4 grid gap-4 md:grid-cols-2 lg:grid-cols-3">
        <Reveal>
          <Card claim="Now and next on every phone." detail="Mentors and volunteers see their part." className="h-full">
            <div className="h-[330px] overflow-hidden">
              <PhoneNowNext />
            </div>
          </Card>
        </Reveal>
        <Reveal delay={0.08}>
          <Card claim="A PDF for everyone else." detail="For venues, sponsors, and speakers." className="h-full">
            <PdfHandout />
          </Card>
        </Reveal>
        <Reveal delay={0.16} className="md:col-span-2 lg:col-span-1">
          <Card claim="Venues that remind you to book." detail="Rooms that need notice add the request to your list." className="h-full">
            <VenueRequest />
          </Card>
        </Reveal>
      </div>
    </section>
  )
}
