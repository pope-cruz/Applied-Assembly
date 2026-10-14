import { motion } from 'motion/react'
import { ease, useStoryboard } from '../landing/storyboard'

// The day-of calendar: block height is duration and each person has a column.
// Team formation runs 15 minutes long; everything after it moves down.

const START = 18 * 60 // 6:00 PM
const PX_PER_MIN = 1.9
const people = ['Priya', 'Jordan', 'Sam'] as const

type Block = { title: string; column: number; start: number; length: number; shifts?: boolean; grows?: boolean; buffer?: boolean }

const blocks: Block[] = [
  { title: 'Doors and check-in', column: 0, start: 0, length: 30 },
  { title: 'Set up tables', column: 1, start: 0, length: 30 },
  { title: 'Opening remarks', column: 0, start: 30, length: 15 },
  { title: 'Team formation', column: 1, start: 45, length: 30, grows: true },
  { title: 'Buffer', column: 2, start: 75, length: 10, shifts: true, buffer: true },
  { title: 'Hacking begins', column: 2, start: 85, length: 45, shifts: true },
  { title: 'Mentor rounds', column: 0, start: 90, length: 40, shifts: true },
]

const EXTRA = 15
const hours = [0, 30, 60, 90, 120]

// idle, drag the edge, later blocks move, hold
const storyboard = [1500, 1300, 1200, 2600] as const

function clock(offset: number) {
  const minutes = START + offset
  const h = Math.floor(minutes / 60) % 12 || 12
  return `${h}:${String(minutes % 60).padStart(2, '0')}`
}

export function DayGrid() {
  const { ref, step } = useStoryboard<HTMLDivElement>(storyboard)
  const grown = step >= 1
  const moved = step >= 2

  return (
    <div ref={ref} aria-hidden className="w-full max-w-[480px] overflow-hidden rounded-xl border border-[#E2E2E2] bg-white text-left shadow-[0_16px_40px_-20px_rgb(0_0_0/0.25)]">
      <div className="grid grid-cols-[44px_repeat(3,1fr)] border-b border-[#E2E2E2] bg-[#FAFAFA] text-[11px] font-medium text-[#626262]">
        <div />
        {people.map((person) => (
          <div key={person} className="px-2 py-2">
            {person}
          </div>
        ))}
      </div>
      <div className="relative grid grid-cols-[44px_repeat(3,1fr)]" style={{ height: 145 * PX_PER_MIN }}>
        {hours.map((offset) => (
          <div key={offset} className="absolute inset-x-0 border-t border-[#F0F0F0]" style={{ top: offset * PX_PER_MIN }}>
            <span className="absolute left-1.5 top-0.5 text-[10px] tabular-nums text-[#8a8a8a]">{clock(offset)}</span>
          </div>
        ))}
        {blocks.map((block) => {
          const length = block.length + (block.grows && grown ? EXTRA : 0)
          const start = block.start + (block.shifts && moved ? EXTRA : 0)
          const highlight = (block.shifts && moved) || (block.grows && grown)
          // Short blocks show only their title, as the real calendar does.
          const compact = length * PX_PER_MIN < 40
          return (
            <motion.div
              key={block.title}
              initial={false}
              animate={{ top: start * PX_PER_MIN + 2, height: length * PX_PER_MIN - 4 }}
              transition={{ duration: 0.6, ease }}
              className={`absolute overflow-hidden rounded-md px-2 ${compact ? 'flex items-center text-[10px] leading-[12px]' : 'py-1 text-[11px] leading-[14px]'} ${
                block.buffer ? 'border border-dashed border-[#858585] bg-white text-[#626262]' : 'border border-[#858585] border-l-[3px] bg-white text-[#202020]'
              }`}
              style={{ left: `calc(44px + ${block.column} * ((100% - 44px) / 3) + 3px)`, width: 'calc((100% - 44px) / 3 - 6px)' }}
            >
              <span className="block w-full truncate font-medium">{block.title}</span>
              {!compact && (
                <motion.span
                  className="block rounded-sm tabular-nums text-[#626262]"
                  animate={{ backgroundColor: highlight && step < 3 ? '#E8E8E8' : 'rgba(232,232,232,0)' }}
                  transition={{ duration: 0.3 }}
                >
                  {clock(start)} · {length} min
                </motion.span>
              )}
              {block.grows && (
                <motion.span
                  className="absolute inset-x-6 bottom-0.5 h-1 rounded-full bg-ink"
                  animate={{ opacity: step === 1 ? 1 : 0 }}
                  transition={{ duration: 0.2 }}
                />
              )}
            </motion.div>
          )
        })}
      </div>
    </div>
  )
}
