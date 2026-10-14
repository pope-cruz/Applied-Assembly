import { motion } from 'motion/react'
import { Typed } from '../landing/motion'
import { ease, useStoryboard } from '../landing/storyboard'

// Keyboard entry: type a to-do, Tab to the owner, Tab to the date, Enter for
// the next row, which starts with the owner and date carried down.

const rows = [
  { title: 'Reserve the room', who: 'Alex', due: 'Apr 3' },
  { title: 'Post on Instagram', who: 'Sam', due: 'Apr 10' },
] as const

const entry = { title: 'Book a photographer', who: 'Sam', due: 'Apr 12' }

// type title, Tab + owner, Tab + date, Enter, hold
const storyboard = [1700, 1100, 1100, 1300, 2600] as const
const keys = ['Tab', 'Tab', 'Enter'] as const

function Cell({ active, children, className = '' }: { active: boolean; children: React.ReactNode; className?: string }) {
  return (
    <div className={`flex h-9 items-center truncate px-2.5 transition-shadow duration-200 ${active ? 'relative z-10 bg-white shadow-[inset_0_0_0_2px_#171717]' : ''} ${className}`}>
      {children}
    </div>
  )
}

export function SheetEntry() {
  const { ref, step, cycle } = useStoryboard<HTMLDivElement>(storyboard)
  const committed = step >= 3

  return (
    <div ref={ref} aria-hidden className="w-full max-w-[460px] text-left">
      <div className="overflow-hidden rounded-xl border border-[#E2E2E2] bg-white text-[13px] shadow-[0_16px_40px_-20px_rgb(0_0_0/0.25)]">
        <div className="grid grid-cols-[1fr_76px_64px] border-b border-[#E2E2E2] bg-[#FAFAFA] text-[12px] font-medium text-[#626262]">
          <div className="px-2.5 py-2">To-do</div>
          <div className="px-2.5 py-2">Owner</div>
          <div className="px-2.5 py-2">Due</div>
        </div>
        {rows.map((row) => (
          <div key={row.title} className="grid grid-cols-[1fr_76px_64px] border-b border-[#E2E2E2] text-[#202020]">
            <Cell active={false}>{row.title}</Cell>
            <Cell active={false} className="text-[#626262]">{row.who}</Cell>
            <Cell active={false} className="tabular-nums text-[#626262]">{row.due}</Cell>
          </div>
        ))}
        <div className="grid grid-cols-[1fr_76px_64px] border-b border-[#E2E2E2] text-[#202020]">
          <Cell active={step === 0}>
            <Typed key={cycle} text={entry.title} speed={50} caret={step === 0} />
          </Cell>
          <Cell active={step === 1}>{step >= 1 && <Typed text={entry.who} speed={80} caret={step === 1} />}</Cell>
          <Cell active={step === 2} className="tabular-nums">
            {step >= 2 && <Typed text={entry.due} speed={80} caret={step === 2} />}
          </Cell>
        </div>
        <motion.div
          className="grid grid-cols-[1fr_76px_64px] text-[#9a9a9a]"
          initial={false}
          animate={{ opacity: committed ? 1 : 0, y: committed ? 0 : -6 }}
          transition={{ duration: 0.35, ease }}
        >
          <Cell active={committed}>
            <span className="text-[#9a9a9a]">New to-do</span>
          </Cell>
          <Cell active={false}>{entry.who}</Cell>
          <Cell active={false} className="tabular-nums">{entry.due}</Cell>
        </motion.div>
      </div>

      <div className="mt-5 flex items-center justify-center gap-2">
        {keys.map((key, index) => {
          const pressed = step === index + 1
          return (
            <motion.kbd
              key={index}
              animate={{
                y: pressed ? 2 : 0,
                backgroundColor: pressed ? '#171717' : '#FFFFFF',
                color: pressed ? '#FFFFFF' : '#202020',
              }}
              transition={{ duration: 0.15 }}
              className="rounded-lg border border-[#E2E2E2] px-3 py-1.5 font-sans text-[12px] shadow-[0_2px_0_#E2E2E2]"
            >
              {key}
            </motion.kbd>
          )
        })}
      </div>
    </div>
  )
}
