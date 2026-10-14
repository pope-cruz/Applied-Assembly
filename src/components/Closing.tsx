import { AssemblyField } from './landing/AssemblyField'
import { Reveal } from './landing/motion'
import { StartFree } from './landing/Nav'
import { Wordmark } from './landing/Wordmark'

export function Closing() {
  return (
    <>
      <section className="relative mt-24 flex min-h-[480px] flex-col items-center justify-center overflow-clip rounded-[28px] px-6 py-24 text-center md:mt-36 md:min-h-[560px]">
        <AssemblyField photo="closing" />
        <div className="pointer-events-none absolute inset-0 bg-night/55" />
        <Reveal className="relative flex flex-col items-center">
          <h2 className="max-w-[16ch] text-[clamp(2.25rem,6vw,4.5rem)] leading-[1.02] tracking-[-0.05em] text-balance text-white">
            Build the community. We’ll run the infrastructure.
          </h2>
          <p className="mt-5 max-w-[30rem] text-[17px]/7 tracking-[-0.015em] text-white/85">
            Make a workspace, invite your organizers, and plan your next event today.
          </p>
          <div className="mt-9 flex flex-col items-center gap-3 sm:flex-row">
            <StartFree tone="signal" />
            <a
              href="/app/sign-in"
              className="inline-flex min-h-11 items-center rounded-full px-6 text-base/6 tracking-[-0.01em] text-white ring-1 ring-white/40 transition-colors ring-inset hover:bg-white/10"
            >
              Sign in
            </a>
          </div>
        </Reveal>
      </section>

      <footer className="flex flex-col items-center justify-between gap-4 px-4 py-10 text-[14px] text-slate md:flex-row md:px-6">
        <Wordmark className="text-[18px] text-ink" />
        <span className="font-mono text-[12px] uppercase tracking-[0.06em]">Infrastructure for technical communities</span>
        <a href="/app/sign-in" className="text-ink">
          Sign in
        </a>
      </footer>
    </>
  )
}
