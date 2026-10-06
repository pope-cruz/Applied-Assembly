import { AnimatePresence, motion } from 'motion/react'
import { Download } from 'lucide-react'
import { ease, useStoryboard } from '../landing/storyboard'

// The PDF is how a plan leaves the team: for everyone, or one person's copy.

const rows = [
  { time: '6:00', title: 'Doors and check-in', who: 'Priya' },
  { time: '6:00', title: 'Set up tables', who: 'Jordan' },
  { time: '6:30', title: 'Opening remarks', who: 'Priya' },
  { time: '6:45', title: 'Team formation', who: 'Jordan' },
  { time: '7:15', title: 'Hacking begins', who: 'Sam' },
  { time: '10:00', title: 'Demos and judging', who: 'Jordan' },
] as const

// everyone, Jordan's copy, downloaded
const storyboard = [1900, 1700, 2600] as const

export function PdfHandout() {
  const { ref, step } = useStoryboard<HTMLDivElement>(storyboard)
  const jordan = step >= 1
  const visible = rows.filter((row) => !jordan || row.who === 'Jordan')

  return (
    <div ref={ref} aria-hidden className="relative flex w-full max-w-[300px] flex-col items-center text-left">
      <div className="mb-4 flex rounded-full bg-white p-1 text-[12px] shadow-[0_0_0_1px_#E2E2E2]">
        {['Everyone', 'Jordan'].map((label, index) => (
          <span key={label} className="relative px-3 py-1">
            {(index === 1) === jordan && (
              <motion.span layoutId="pdf-filter" className="absolute inset-0 rounded-full bg-ink" transition={{ duration: 0.35, ease }} />
            )}
            <span className={`relative transition-colors ${(index === 1) === jordan ? 'text-white' : 'text-[#626262]'}`}>{label}</span>
          </span>
        ))}
      </div>

      <motion.div layout className="w-full rounded-md bg-white p-5 shadow-[0_20px_40px_-18px_rgb(0_0_0/0.35),0_0_0_1px_#E7EAE6]" transition={{ duration: 0.4, ease }}>
        <motion.p layout="position" className="text-[13px] font-medium text-[#202020]">
          Spring Hack Night
        </motion.p>
        <motion.p layout="position" className="mb-3 text-[10px] text-[#626262]">
          Run of show · {jordan ? 'Jordan’s copy' : 'Everyone'} · Kimmel 914
        </motion.p>
        <AnimatePresence initial={false} mode="popLayout">
          {visible.map((row) => (
            <motion.div
              key={row.title}
              layout
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.3, ease }}
              className="flex gap-3 border-t border-[#EFEFEF] py-1.5 text-[10.5px]"
            >
              <span className="w-8 shrink-0 tabular-nums text-[#202020]">{row.time}</span>
              <span className="flex-1 truncate text-[#202020]">{row.title}</span>
              <span className="text-[#8a8a8a]">{row.who}</span>
            </motion.div>
          ))}
        </AnimatePresence>
      </motion.div>

      <motion.div
        initial={false}
        animate={{ opacity: step === 2 ? 1 : 0, y: step === 2 ? 0 : 10 }}
        transition={{ duration: 0.35, ease }}
        className="mt-4 flex items-center gap-2 rounded-full bg-ink px-3.5 py-2 text-[12px] text-white"
      >
        <Download className="size-3.5" />
        spring-hack-night-jordan.pdf
      </motion.div>
    </div>
  )
}
