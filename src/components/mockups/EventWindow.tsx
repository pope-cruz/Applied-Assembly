import { AnimatePresence, motion } from 'motion/react'
import { CalendarDays, Check, ChevronsUpDown, FileText, House, Search, Settings, Sparkles, Users, UserRound } from 'lucide-react'
import { Typed } from '../landing/motion'
import { ease, useStoryboard } from '../landing/storyboard'

// A faithful, simplified drawing of the event page: sidebar, header, and the
// Before / Day of sections. Fictional workspace and people throughout.

const nav = [
  { icon: House, label: 'Home' },
  { icon: CalendarDays, label: 'Events', active: true },
  { icon: FileText, label: 'Drafts' },
  { icon: UserRound, label: 'People' },
  { icon: Users, label: 'Team' },
  { icon: Sparkles, label: 'Assistant' },
  { icon: Settings, label: 'Settings' },
] as const

const todos = [
  { title: 'Request Kimmel 914', who: 'Alex', due: 'Apr 3', doneAt: 0 },
  { title: 'Post the event on Instagram', who: 'Sam', due: 'Apr 10', doneAt: 1 },
  { title: 'Confirm mentor list', who: 'Priya', due: 'Apr 13', doneAt: 2 },
  { title: 'Order 60 pizzas', who: 'Jordan', due: 'Apr 15', doneAt: Infinity },
] as const

const runOfShow = [
  { time: '6:00 PM', title: 'Doors and check-in', length: '30 min' },
  { time: '6:30 PM', title: 'Opening remarks', length: '15 min', now: true },
  { time: '6:45 PM', title: 'Team formation', length: '30 min' },
  { time: '7:15 PM', title: 'Hacking begins', length: '2 hr 45 min' },
] as const

// idle, check Sam's to-do, check Priya's, type a new row, saved, hold
const storyboard = [1400, 1000, 1000, 2000, 1500, 2600] as const

export function Avatar({ name, size = 'size-5' }: { name: string; size?: string }) {
  return (
    <span className={`${size} grid shrink-0 place-items-center rounded-full bg-[#E4E7E2] text-[9px] font-medium text-ink`}>
      {name[0]}
    </span>
  )
}

export function CheckBox({ done }: { done: boolean }) {
  return (
    <span
      className={`grid size-4 shrink-0 place-items-center rounded-[4px] border transition-colors duration-300 ${
        done ? 'border-[#28603A] bg-[#28603A] text-white' : 'border-[#858585] bg-white'
      }`}
    >
      <AnimatePresence>
        {done && (
          <motion.span initial={{ scale: 0 }} animate={{ scale: 1 }} exit={{ scale: 0 }} transition={{ duration: 0.25, ease }}>
            <Check className="size-3" strokeWidth={3} />
          </motion.span>
        )}
      </AnimatePresence>
    </span>
  )
}

function TodoRow({ title, who, due, done, children }: { title: string; who: string; due: string; done: boolean; children?: React.ReactNode }) {
  return (
    <div className="flex h-10 items-center gap-3 border-b border-[#E2E2E2] px-1 text-[13px]">
      <CheckBox done={done} />
      <span className={`min-w-0 flex-1 truncate transition-colors duration-300 ${done ? 'text-[#626262] line-through decoration-[#9a9a9a]' : 'text-[#202020]'}`}>
        {children ?? title}
      </span>
      <span className="hidden w-24 items-center gap-1.5 text-[#626262] @md:flex">
        <Avatar name={who} />
        {who}
      </span>
      <span className="w-12 text-right tabular-nums text-[#626262]">{due}</span>
    </div>
  )
}

export function EventWindow() {
  const { ref, step } = useStoryboard<HTMLDivElement>(storyboard)
  const typing = step >= 3

  return (
    <div ref={ref} aria-hidden className="@container flex h-full w-full overflow-hidden rounded-t-2xl bg-white text-left font-sans shadow-[0_30px_80px_-20px_rgb(0_0_0/0.45)]">
      <aside className="hidden w-[200px] shrink-0 flex-col gap-1 bg-[#F5F5F5] p-3 @3xl:flex">
        <div className="mb-3 flex items-center justify-between rounded-md px-2 py-1.5 text-[13px] font-medium text-[#202020]">
          Campus Robotics
          <ChevronsUpDown className="size-3.5 text-[#626262]" />
        </div>
        {nav.map(({ icon: Icon, label, ...rest }) => (
          <div
            key={label}
            className={`flex h-8 items-center gap-2 rounded-md px-2 text-[13px] ${'active' in rest ? 'bg-[#E8E8E8] font-medium text-[#202020]' : 'text-[#404040]'}`}
          >
            <Icon className="size-4" strokeWidth={1.75} />
            {label}
          </div>
        ))}
      </aside>

      <div className="min-w-0 flex-1">
        <div className="flex h-12 items-center justify-between border-b border-[#E2E2E2] px-5 text-[13px]">
          <span className="text-[#626262]">
            Events <span className="px-1">/</span> <span className="text-[#202020]">Spring Hack Night</span>
          </span>
          <span className="flex items-center gap-3 text-[#626262]">
            <AnimatePresence mode="wait" initial={false}>
              <motion.span
                key={step === 3 ? 'saving' : 'saved'}
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                className="text-[12px]"
              >
                {step === 3 ? 'Saving…' : 'Saved'}
              </motion.span>
            </AnimatePresence>
            <Search className="size-4" strokeWidth={1.75} />
          </span>
        </div>

        <div className="px-5 pt-6 @3xl:px-8">
          <h3 className="text-[22px]/8 font-medium tracking-[-0.02em] text-[#202020]">Spring Hack Night</h3>
          <p className="mt-1 text-[13px] text-[#626262]">Fri, Apr 17 · 6:00–11:00 PM · Kimmel 914 · 60 expected</p>

          <div className="mt-4 flex gap-1 text-[13px]">
            {['Before', 'Day of', 'After'].map((label, index) => (
              <span key={label} className={`rounded-md px-2.5 py-1 ${index === 0 ? 'bg-[#E8E8E8] font-medium text-[#202020]' : 'text-[#626262]'}`}>
                {label}
              </span>
            ))}
          </div>

          <div className="mt-6 flex items-baseline justify-between">
            <h4 className="text-[15px] font-medium text-[#202020]">Before</h4>
            <span className="text-[12px] tabular-nums text-[#626262]">{todos.filter((todo) => step >= todo.doneAt).length} of {typing ? 5 : 4} done</span>
          </div>
          <div className="mt-2">
            {todos.map((todo) => (
              <TodoRow key={todo.title} {...todo} done={step >= todo.doneAt} />
            ))}
            <AnimatePresence>
              {typing && (
                <motion.div initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: 'auto' }} exit={{ opacity: 0, height: 0 }} transition={{ duration: 0.35, ease }}>
                  <div className={step === 3 ? 'rounded-sm bg-[#FAFFE6] ring-1 ring-[#C9D97A]' : ''}>
                    <TodoRow title="Print name tags" who="Jordan" due="Apr 15" done={false}>
                      <Typed text="Print name tags" speed={55} />
                    </TodoRow>
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
          </div>

          <div className="mt-8 flex items-baseline justify-between">
            <h4 className="text-[15px] font-medium text-[#202020]">Day of</h4>
            <span className="text-[12px] text-[#626262]">Run of show</span>
          </div>
          <div className="mt-2">
            {runOfShow.map((row) => (
              <div key={row.title} className="flex h-10 items-center gap-4 border-b border-[#E2E2E2] px-1 text-[13px]">
                <span className="w-16 shrink-0 tabular-nums text-[#202020]">{row.time}</span>
                <span className="min-w-0 flex-1 truncate text-[#202020]">{row.title}</span>
                {'now' in row && (
                  <span className="flex items-center gap-1.5 rounded-[4px] bg-[#EDF5EF] px-1.5 py-0.5 text-[11px] font-medium text-[#28603A]">
                    <span className="size-1.5 motion-safe:animate-pulse rounded-full bg-[#28603A]" />
                    Now
                  </span>
                )}
                <span className="hidden w-20 text-right tabular-nums text-[#626262] @md:block">{row.length}</span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  )
}
