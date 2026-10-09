import { Eyebrow, Reveal, SectionTitle } from './landing/motion'

// Directions under exploration, not features. Everything above this section is
// shipped; nothing here is, and the copy must say so.

const directions = [
  {
    title: 'Sponsors',
    detail: 'Track each sponsor’s ask, commitment, and deliverables, event by event, so next year’s team inherits the relationship.',
  },
  {
    title: 'Projects and judging',
    detail: 'Collect hackathon submissions, assign judges, and keep the results with the event they came from.',
  },
  {
    title: 'Mentors and speakers',
    detail: 'A bench of the mentors, judges, and speakers your community can call on again.',
  },
  {
    title: 'Co-hosting',
    detail: 'Run one event across two communities, each with its own team and its own history.',
  },
] as const

export function Roadmap() {
  return (
    <section id="next" className="scroll-mt-24 px-2 pt-24 md:px-6 md:pt-36">
      <div className="grid gap-12 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.4fr)] lg:gap-20">
        <Reveal>
          <Eyebrow index="04" label="Next" className="mb-6" />
          <SectionTitle claim="What we’re assembling next." detail="Not built yet." />
          <p className="mt-6 max-w-[28rem] text-[17px]/7 tracking-[-0.015em] text-slate">
            Everything above works today. These are the directions we’re exploring with the communities using it, and they may change.
          </p>
        </Reveal>

        <ol className="grid gap-px overflow-hidden rounded-[28px] bg-rule sm:grid-cols-2">
          {directions.map((direction, index) => (
            <li key={direction.title} className="bg-paper">
              <Reveal delay={0.06 * index} className="flex h-full flex-col gap-4 p-7 md:p-9">
                <p className="flex items-center justify-between font-mono text-[12px] uppercase tracking-[0.08em] text-slate">
                  <span className="text-ink">{String(index + 1).padStart(2, '0')}</span>
                  <span className="rounded-full border border-dashed border-slate/50 px-2.5 py-0.5">Exploring</span>
                </p>
                <h3 className="text-[clamp(1.25rem,2.2vw,1.625rem)] leading-[1.2] tracking-[-0.03em] text-ink">{direction.title}</h3>
                <p className="text-[16px]/6 tracking-[-0.01em] text-slate">{direction.detail}</p>
              </Reveal>
            </li>
          ))}
        </ol>
      </div>
    </section>
  )
}
