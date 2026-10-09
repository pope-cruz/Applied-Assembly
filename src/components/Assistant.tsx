import { useCallback, useEffect, useState } from 'react'
import { GrainGradient } from '@paper-design/shaders-react'
import { AnimatePresence, motion, useReducedMotion } from 'motion/react'
import { ArrowUp, Check, Plus } from 'lucide-react'
import { Eyebrow, Reveal, SectionTitle, Typed } from './landing/motion'
import { ease, useStoryboard } from './landing/storyboard'

// The assistant reads past plans through the MCP server and proposes a
// draft. The draft cites its sources, states assumptions, and changes nothing
// until an organizer accepts it.

type Scenario = {
  label: string
  prompt: string
  sources: string[]
  venue: string
  title: string
  meta: string
  todos: string[]
  todoCount: number
  runOfShow: [string, string][]
  assumption: string
}

const scenarios: Scenario[] = [
  {
    label: 'Hack night',
    prompt: 'Draft our spring hack night from last fall’s, for 80 people.',
    sources: ['Fall Hack Night · Oct 9 · 44 attended'],
    venue: 'Studio B fits 80',
    title: 'Spring Hack Night',
    meta: '80 expected · Studio B',
    todos: ['Request Studio B', 'Recruit 8 mentors', 'Order food for 80', 'Set up the judging form'],
    todoCount: 12,
    runOfShow: [
      ['6:00', 'Doors'],
      ['6:30', 'Opening remarks'],
      ['6:45', 'Team formation'],
      ['7:15', 'Hacking begins'],
    ],
    assumption: 'Food and mentors are scaled from 44 to 80 people.',
  },
  {
    label: 'ML workshop',
    prompt: 'Plan an intro to ML workshop like our last two Python workshops.',
    sources: ['Python 101 · Feb 18 · 36 attended', 'Python for data · Mar 25 · 41 attended'],
    venue: 'Lab 406 fits 45',
    title: 'Intro to ML workshop',
    meta: '40 expected · Lab 406',
    todos: ['Book Lab 406', 'Test the notebook on lab machines', 'Recruit 4 TAs', 'Post setup instructions'],
    todoCount: 9,
    runOfShow: [
      ['6:00', 'Setup help'],
      ['6:20', 'Concepts'],
      ['6:50', 'Notebook walkthrough'],
      ['7:40', 'Open lab'],
    ],
    assumption: 'Headcount of 40, between the last two workshops (36 and 41).',
  },
  {
    label: 'AI demo night',
    prompt: 'Plan this month’s AI demo night in the same format as September’s.',
    sources: ['AI demo night · Sep 17 · 92 attended'],
    venue: 'Main lounge fits 120',
    title: 'AI demo night',
    meta: '100 expected · Main lounge',
    todos: ['Confirm 6 demo slots', 'Collect demo slides', 'Test the projector and mics', 'Order food for 100'],
    todoCount: 11,
    runOfShow: [
      ['6:30', 'Doors'],
      ['7:00', 'Welcome'],
      ['7:10', 'Demos'],
      ['8:15', 'Mingling'],
    ],
    assumption: 'Six five-minute demos with Q&A, as in September.',
  },
  {
    label: 'Sponsor dinner',
    prompt: 'Plan a 30-person sponsor dinner before our hackathon, like last year’s.',
    sources: ['Sponsor dinner · Mar 28 · 26 attended'],
    venue: 'The Loft fits 35',
    title: 'Sponsor dinner',
    meta: '30 expected · The Loft',
    todos: ['Book The Loft', 'Confirm sponsor guests', 'Print the hackathon one-pager', 'Order dinner for 30'],
    todoCount: 10,
    runOfShow: [
      ['6:30', 'Arrival'],
      ['7:00', 'Welcome'],
      ['7:10', 'Dinner'],
      ['8:00', 'Hackathon preview'],
    ],
    assumption: 'A headcount of 30 is above last year’s 26.',
  },
]

function stepsFor(scenario: Scenario) {
  return ['Searching past events', ...scenario.sources.map((source) => `Reading ${source}`), `Checking venues · ${scenario.venue}`, 'Proposing a draft']
}

// typing, one beat per tool step, then the draft holds
const storyboards = scenarios.map((scenario) => [2600, ...stepsFor(scenario).map(() => 650), 5200])

const promises = [
  { claim: 'Cites its sources.', detail: 'Names the past events it used.' },
  { claim: 'States its assumptions.', detail: 'Headcount, venue, and timing.' },
  { claim: 'Waits for you.', detail: 'Nothing changes until you accept.' },
]

function Demo({ scenario, storyboard, onDone }: { scenario: Scenario; storyboard: number[]; onDone: () => void }) {
  const { ref, step, cycle, reduce } = useStoryboard<HTMLDivElement>(storyboard)
  const steps = stepsFor(scenario)
  const sent = step >= 1
  const done = step === storyboard.length - 1

  useEffect(() => {
    if (cycle > 0) onDone()
  }, [cycle, onDone])

  return (
    <div ref={ref} aria-hidden className="relative grid gap-4 p-4 text-left sm:p-8 lg:grid-cols-[minmax(0,1fr)_minmax(0,400px)] lg:gap-6 lg:p-12">
      <div className="flex flex-col gap-4">
        <div className="rounded-2xl bg-night/95 p-5 text-white shadow-[0_30px_60px_-25px_rgb(0_0_0/0.6)] backdrop-blur">
          <p className="mb-3 inline-flex items-center gap-1.5 rounded-full bg-white/10 px-2.5 py-1 text-[11px] text-white/75">
            <span className="size-1.5 rounded-full bg-signal" />
            Applied Assembly connected · read and propose drafts
          </p>
          <p className="min-h-[3.5em] text-[17px]/7 tracking-[-0.01em] sm:text-[19px]/8">
            <Typed key={`${scenario.label}-${cycle}`} text={scenario.prompt} speed={32} />
          </p>
          <div className="mt-4 flex items-center justify-between">
            <Plus className="size-5 text-white/50" />
            <motion.span
              animate={{ scale: step === 1 ? [1, 0.85, 1] : 1 }}
              transition={{ duration: 0.3 }}
              className="grid size-9 place-items-center rounded-full bg-signal text-ink"
            >
              <ArrowUp className="size-4" strokeWidth={2.5} />
            </motion.span>
          </div>
        </div>

        <div className="min-h-[220px] rounded-2xl bg-night/80 p-5 text-[13px] text-white/80 backdrop-blur">
          <AnimatePresence initial={false}>
            {sent &&
              steps.map((label, index) => {
                const reached = step >= index + 1
                const finished = step > index + 1
                return (
                  reached && (
                    <motion.div
                      key={label}
                      initial={{ opacity: 0, x: -8 }}
                      animate={{ opacity: 1, x: 0 }}
                      exit={{ opacity: 0 }}
                      transition={{ duration: 0.3, ease }}
                      className="flex items-center justify-between gap-3 py-1.5"
                    >
                      <span className="truncate">{label}</span>
                      {finished ? (
                        <Check className="size-3.5 shrink-0 text-flare" strokeWidth={2.5} />
                      ) : (
                        <span className="size-3 shrink-0 motion-safe:animate-spin rounded-full border-2 border-white/30 border-t-transparent" />
                      )}
                    </motion.div>
                  )
                )
              })}
          </AnimatePresence>
        </div>
      </div>

      <div className="min-h-[440px]">
        <AnimatePresence>
          {done && (
            <motion.div
              key={scenario.label}
              initial={{ opacity: 0, y: 40, rotate: 2 }}
              animate={{ opacity: 1, y: 0, rotate: 0 }}
              exit={{ opacity: 0, y: -20 }}
              transition={{ duration: 0.6, ease }}
              className="rounded-2xl bg-white p-5 text-[12px] text-[#202020] shadow-[0_30px_60px_-25px_rgb(0_0_0/0.6)]"
            >
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <p className="text-[16px] font-medium tracking-[-0.01em]">{scenario.title}</p>
                  <p className="text-[#626262]">{scenario.meta}</p>
                </div>
                <span className="shrink-0 rounded-[4px] bg-[#FCF4E6] px-1.5 py-0.5 text-[11px] font-medium text-[#775017]">Draft</span>
              </div>

              <p className="mt-4 text-[11px] font-medium text-[#626262]">Based on</p>
              <div className="mt-1.5 flex flex-wrap gap-1.5">
                {scenario.sources.map((source) => (
                  <span key={source} className="rounded-md bg-[#F0F0F0] px-2 py-1 text-[11px]">
                    {source}
                  </span>
                ))}
              </div>

              <p className="mt-4 text-[11px] font-medium text-[#626262]">Assumption</p>
              <p className="mt-1">{scenario.assumption}</p>

              <p className="mt-4 text-[11px] font-medium text-[#626262]">To-dos · {scenario.todoCount}</p>
              {scenario.todos.map((todo, index) => (
                <motion.p
                  key={todo}
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  transition={{ delay: 0.3 + index * 0.08 }}
                  className="border-b border-[#EFEFEF] py-1.5"
                >
                  {todo}
                </motion.p>
              ))}

              <p className="mt-4 text-[11px] font-medium text-[#626262]">Run of show</p>
              <div className="mt-1 grid grid-cols-2 gap-x-4">
                {scenario.runOfShow.map(([time, title]) => (
                  <p key={title} className="flex gap-2 py-1">
                    <span className="w-9 shrink-0 tabular-nums text-[#626262]">{time}</span>
                    <span className="truncate">{title}</span>
                  </p>
                ))}
              </div>

              <div className="mt-5 flex justify-end gap-2">
                <span className="rounded-md px-3 py-1.5 text-[12px] ring-1 ring-[#E2E2E2]">Review</span>
                <motion.span
                  animate={reduce ? undefined : { boxShadow: ['0 0 0 0 rgba(23,23,23,0.35)', '0 0 0 6px rgba(23,23,23,0)'] }}
                  transition={{ duration: 1.4, repeat: Infinity }}
                  className="rounded-md bg-[#171717] px-3 py-1.5 text-[12px] font-medium text-white"
                >
                  Accept draft
                </motion.span>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </div>
  )
}

export function Assistant() {
  const reduce = useReducedMotion() ?? false
  const [active, setActive] = useState(0)
  const [pinned, setPinned] = useState(false)
  const scenario = scenarios[active]

  // Cycle through the examples until someone picks one.
  const next = useCallback(() => {
    if (!pinned) setActive((current) => (current + 1) % scenarios.length)
  }, [pinned])

  return (
    <section id="assistant" className="scroll-mt-24 px-2 md:px-6">
      <div className="flex flex-col items-center text-center">
        <Reveal>
          <Eyebrow index="03" label="Connect" className="mb-6" />
          <SectionTitle claim="Readable by the agents you already use." detail="Plans start from your past events." className="mx-auto" />
        </Reveal>
        <Reveal delay={0.08}>
          <p className="mx-auto mt-6 max-w-[36rem] text-[17px]/7 tracking-[-0.015em] text-slate">
            Connect Claude or any MCP client to your workspace. Plans stay drafts until an organizer accepts them.
          </p>
        </Reveal>
        <Reveal delay={0.12}>
          <div className="mt-10 flex flex-wrap justify-center gap-2" role="group" aria-label="Example requests">
            {scenarios.map((item, index) => (
              <button
                key={item.label}
                type="button"
                aria-pressed={index === active}
                onClick={() => {
                  setActive(index)
                  setPinned(true)
                }}
                className={`relative min-h-11 rounded-full px-5 text-[15px] tracking-[-0.01em] transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink ${
                  index === active ? 'text-white' : 'text-ink ring-1 ring-rule ring-inset hover:bg-paper'
                }`}
              >
                {index === active && <motion.span layoutId="assistant-tab" className="absolute inset-0 rounded-full bg-ink" transition={{ duration: 0.4, ease }} />}
                <span className="relative">{item.label}</span>
              </button>
            ))}
          </div>
        </Reveal>
      </div>

      <Reveal delay={0.1}>
        <div className="relative mt-10 overflow-clip rounded-[28px] bg-night">
          <GrainGradient
            colorBack="#0B0C0E"
            colors={['#2A1A12', '#FF5B1F', '#FFB088', '#3B3E44']}
            softness={0.8}
            intensity={0.25}
            noise={0.45}
            shape="wave"
            speed={reduce ? 0 : 0.35}
            className="absolute inset-0 h-full w-full"
          />
          <p className="sr-only">
            Example: “{scenario.prompt}” The assistant reads {scenario.sources.join(' and ')}, checks venues, and proposes a draft with {scenario.todoCount} to-dos
            and a run of show. It stays a draft until you accept it.
          </p>
          <Demo key={scenario.label} scenario={scenario} storyboard={storyboards[active]} onDone={next} />
        </div>
      </Reveal>

      <div className="mt-10 grid gap-8 px-2 sm:grid-cols-3">
        {promises.map((promise, index) => (
          <Reveal key={promise.claim} delay={0.06 * index}>
            <p className="text-[17px]/7 tracking-[-0.015em] text-ink">
              {promise.claim} <span className="text-slate">{promise.detail}</span>
            </p>
          </Reveal>
        ))}
      </div>
    </section>
  )
}
