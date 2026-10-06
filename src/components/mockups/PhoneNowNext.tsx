import { AnimatePresence, motion } from 'motion/react'
import { ease, useStoryboard } from '../landing/storyboard'
import { CheckBox } from './EventWindow'

// The member's phone view: what is happening now, what is next, and their own to-dos.

const segments = [
  { title: 'Opening remarks', time: '6:30–6:45 PM', who: 'Priya' },
  { title: 'Team formation', time: '6:45–7:15 PM', who: 'Jordan' },
  { title: 'Hacking begins', time: '7:15–10:00 PM', who: 'Everyone' },
  { title: 'Demos', time: '10:00–10:45 PM', who: 'Sam' },
] as const

const storyboard = [2600, 2600, 2600] as const

export function PhoneNowNext({ className = '' }: { className?: string }) {
  const { ref, step } = useStoryboard<HTMLDivElement>(storyboard)
  const now = segments[step]
  const next = segments[step + 1]

  return (
    <div
      ref={ref}
      aria-hidden
      className={`w-[230px] rounded-[34px] border-[6px] border-[#1B1F1C] bg-[#1B1F1C] shadow-[0_30px_60px_-15px_rgb(0_0_0/0.5)] ${className}`}
    >
      <div className="overflow-hidden rounded-[28px] bg-white px-4 pb-5 pt-3 text-left">
        <div className="mx-auto mb-4 h-4 w-16 rounded-full bg-[#1B1F1C]" />
        <p className="text-[11px] text-[#626262]">Spring Hack Night · Fri</p>
        <p className="text-[15px] font-medium tracking-[-0.01em] text-[#202020]">Hi Jordan</p>

        <div className="mt-4 h-[178px]">
          <p className="text-[10px] font-medium text-[#28603A]">Now</p>
          <AnimatePresence mode="popLayout" initial={false}>
            <motion.div
              key={now.title}
              initial={{ opacity: 0, y: 24 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -24 }}
              transition={{ duration: 0.5, ease }}
            >
              <div className="mt-1 rounded-xl bg-[#EDF5EF] p-3">
                <p className="text-[14px] font-medium text-[#202020]">{now.title}</p>
                <p className="text-[11px] tabular-nums text-[#3d4a40]">
                  {now.time} · {now.who}
                </p>
                <div className="mt-2 h-1 overflow-hidden rounded-full bg-white">
                  <motion.div
                    key={now.title}
                    className="h-full rounded-full bg-[#28603A]"
                    initial={{ width: '8%' }}
                    animate={{ width: '92%' }}
                    transition={{ duration: 2.6, ease: 'linear' }}
                  />
                </div>
              </div>
              <p className="mt-3 text-[10px] font-medium text-[#626262]">Next</p>
              <div className="mt-1 rounded-xl border border-[#E2E2E2] p-3">
                <p className="text-[13px] text-[#202020]">{next.title}</p>
                <p className="text-[11px] tabular-nums text-[#626262]">{next.time}</p>
              </div>
            </motion.div>
          </AnimatePresence>
        </div>

        <p className="mt-4 text-[10px] font-medium text-[#626262]">Your to-dos</p>
        <div className="mt-1 flex items-center gap-2 border-b border-[#E2E2E2] py-2 text-[12px] text-[#202020]">
          <CheckBox done={step > 0} />
          Bring extension cords
        </div>
        <div className="flex items-center gap-2 py-2 text-[12px] text-[#202020]">
          <CheckBox done={false} />
          Run team formation
        </div>
      </div>
    </div>
  )
}
