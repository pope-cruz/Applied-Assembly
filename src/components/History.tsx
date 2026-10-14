import { AnimatePresence, motion } from 'motion/react'
import { Check, FileSpreadsheet } from 'lucide-react'
import { Eyebrow, Reveal, SectionTitle } from './landing/motion'
import { ease, useStoryboard } from './landing/storyboard'

// Attendance history across past runs of an event, and the import receipt that feeds it.

const past = [
  { term: 'Apr 2026', attended: 58 },
  { term: 'Oct 2025', attended: 44 },
  { term: 'Apr 2025', attended: 31 },
  { term: 'Oct 2024', attended: 27 },
] as const

const MAX = 60

// importing, imported, bars grow, hold
const storyboard = [1600, 900, 1200, 3200] as const

const points = [
  'Import attendance from Luma, Google Forms, or any CSV. RSVPs and check-ins stay separate.',
  'See first-time and repeat counts for every event.',
  'Duplicate last year’s hackathon to start from its plan.',
  'A record of events, not a leaderboard of people.',
]

function HistoryMockup() {
  const { ref, step, reduce } = useStoryboard<HTMLDivElement>(storyboard)
  const imported = step >= 1

  return (
    <div ref={ref} aria-hidden className="w-full max-w-[460px] text-left">
      <div className="flex items-center gap-3 rounded-xl bg-white p-3.5 text-[12px] shadow-[0_16px_40px_-20px_rgb(0_0_0/0.25),0_0_0_1px_#E2E2E2]">
        <span className="grid size-8 place-items-center rounded-lg bg-[#F0F0F0]">
          <FileSpreadsheet className="size-4 text-[#404040]" />
        </span>
        <span className="min-w-0 flex-1">
          <span className="block truncate font-medium text-[#202020]">luma-export.csv</span>
          <span className="block text-[#626262]">{imported ? '61 rows · 58 people · 3 repeats merged' : 'Matching emails…'}</span>
        </span>
        <span className={`grid size-6 place-items-center rounded-full transition-colors duration-300 ${imported ? 'bg-[#28603A] text-white' : 'bg-[#F0F0F0]'}`}>
          {imported ? <Check className="size-3.5" strokeWidth={3} /> : <span className="size-3 motion-safe:animate-spin rounded-full border-2 border-[#BDBDBD] border-t-transparent" />}
        </span>
      </div>

      <div className="mt-3 rounded-xl bg-white p-4 shadow-[0_16px_40px_-20px_rgb(0_0_0/0.25),0_0_0_1px_#E2E2E2]">
        <p className="mb-3 text-[11px] font-medium text-[#626262]">Hack Night · attended</p>
        {past.map((event, index) => {
          const value = index === 0 && !imported ? 0 : event.attended
          return (
            <div key={event.term} className="flex items-center gap-3 py-1.5 text-[12px]">
              <span className="w-20 shrink-0 text-[#202020]">{event.term}</span>
              <span className="h-2 flex-1 overflow-hidden rounded-full bg-[#F0F0F0]">
                <motion.span
                  className="block h-full rounded-full bg-graphite"
                  initial={false}
                  animate={{ width: step >= 2 || index > 0 ? `${(value / MAX) * 100}%` : '0%' }}
                  transition={{ duration: 0.9, ease, delay: index === 0 ? 0 : 0.05 }}
                />
              </span>
              <span className="w-6 text-right tabular-nums text-[#202020]">{value || '—'}</span>
            </div>
          )
        })}
        <AnimatePresence>
          {step >= 2 && (
            <motion.p
              initial={reduce ? false : { opacity: 0, y: 4 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: 4 }}
              transition={{ duration: 0.35, ease }}
              className="mt-3 text-[12px] text-[#626262]"
            >
              <span className="text-[#202020]">Apr 2026</span>
              {' · 22 first-time · 36 repeat'}
            </motion.p>
          )}
        </AnimatePresence>
      </div>
    </div>
  )
}

export function History() {
  return (
    <section id="history" className="scroll-mt-24 px-2 py-24 md:px-6 md:py-36">
      <div className="grid items-center gap-14 lg:grid-cols-[1fr_minmax(0,480px)] lg:gap-20">
        <div>
          <Reveal>
            <Eyebrow index="02" label="Remember" className="mb-6" />
            <SectionTitle claim="Infrastructure that outlasts turnover." detail="Officers graduate. The record stays." />
          </Reveal>
          <Reveal delay={0.08}>
            <ul className="mt-10 flex flex-col gap-5">
              {points.map((point) => (
                <li key={point} className="flex gap-3 text-[17px]/7 tracking-[-0.015em] text-slate">
                  <Check aria-hidden className="mt-1.5 size-4 shrink-0 text-signal" strokeWidth={2.5} />
                  {point}
                </li>
              ))}
            </ul>
          </Reveal>
        </div>
        <Reveal delay={0.1}>
          <div className="flex justify-center rounded-[28px] bg-paper px-5 py-10 md:px-10 md:py-14">
            <HistoryMockup />
          </div>
        </Reveal>
      </div>
    </section>
  )
}
