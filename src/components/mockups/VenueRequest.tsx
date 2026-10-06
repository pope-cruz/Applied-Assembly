import { AnimatePresence, motion } from 'motion/react'
import { Check, MapPin } from 'lucide-react'
import { ease, useStoryboard } from '../landing/storyboard'
import { Avatar, CheckBox } from './EventWindow'

// Picking a venue that needs notice adds a dated request to-do for the event lead.

// pick, venue set, to-do added, hold
const storyboard = [1500, 1300, 1200, 2600] as const

export function VenueRequest() {
  const { ref, step } = useStoryboard<HTMLDivElement>(storyboard)
  const picked = step >= 1
  const added = step >= 2

  return (
    <div ref={ref} aria-hidden className="w-full max-w-[320px] text-left text-[12px]">
      <div className="rounded-xl bg-white p-3 shadow-[0_16px_40px_-20px_rgb(0_0_0/0.25),0_0_0_1px_#E2E2E2]">
        <p className="mb-2 text-[11px] font-medium text-[#626262]">Venue</p>
        {[
          { name: 'Kimmel 914', detail: 'Fits 80 · needs 14 days’ notice' },
          { name: 'Student center lounge', detail: 'Fits 40 · no notice' },
        ].map((venue, index) => {
          const chosen = index === 0 && picked
          return (
            <div
              key={venue.name}
              className={`flex items-center gap-2.5 rounded-lg px-2 py-2 transition-colors duration-300 ${chosen ? 'bg-[#EDF5EF]' : index === 0 && step === 0 ? 'bg-[#F0F0F0]' : ''}`}
            >
              <MapPin className="size-3.5 shrink-0 text-[#626262]" />
              <span className="min-w-0 flex-1">
                <span className="block truncate font-medium text-[#202020]">{venue.name}</span>
                <span className="block truncate text-[11px] text-[#626262]">{venue.detail}</span>
              </span>
              {chosen && <Check className="size-3.5 text-[#28603A]" strokeWidth={2.5} />}
            </div>
          )
        })}
        <motion.p
          initial={false}
          animate={{ opacity: picked ? 1 : 0 }}
          className="mt-2 rounded-md bg-[#FAFAFA] px-2 py-1.5 text-[11px] text-[#28603A]"
        >
          60 expected · fits 80 · no overlapping events
        </motion.p>
      </div>

      <div className="mt-3 rounded-xl bg-white p-3 shadow-[0_16px_40px_-20px_rgb(0_0_0/0.25),0_0_0_1px_#E2E2E2]">
        <p className="mb-1 text-[11px] font-medium text-[#626262]">Before</p>
        <AnimatePresence initial={false}>
          {added && (
            <motion.div
              initial={{ opacity: 0, height: 0, y: -8 }}
              animate={{ opacity: 1, height: 'auto', y: 0 }}
              exit={{ opacity: 0, height: 0 }}
              transition={{ duration: 0.45, ease }}
            >
              <div className={`flex items-center gap-2 border-b border-[#E2E2E2] py-2 transition-colors duration-700 ${step === 2 ? 'bg-[#FAFFE6]' : ''}`}>
                <CheckBox done={false} />
                <span className="min-w-0 flex-1 truncate text-[#202020]">Request Kimmel 914</span>
                <Avatar name="Alex" />
                <span className="tabular-nums text-[#626262]">Apr 3</span>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
        <div className="flex items-center gap-2 py-2">
          <CheckBox done={false} />
          <span className="min-w-0 flex-1 truncate text-[#202020]">Order 60 pizzas</span>
          <Avatar name="Jordan" />
          <span className="tabular-nums text-[#626262]">Apr 15</span>
        </div>
      </div>
    </div>
  )
}
