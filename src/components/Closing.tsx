import { VineyardShader } from './Hero'
import { Reveal } from './landing/motion'
import { StartFree } from './landing/Nav'

export function Closing() {
  return (
    <>
      <section className="relative mt-24 flex min-h-[480px] flex-col items-center justify-center overflow-clip rounded-[28px] px-6 py-24 text-center md:mt-36 md:min-h-[560px]">
        <VineyardShader />
        <div className="pointer-events-none absolute inset-0 bg-[oklab(18.5%_-0.023_0.014/0.55)]" />
        <Reveal className="relative flex flex-col items-center">
          <h2 className="text-[clamp(2.25rem,6vw,4.5rem)] leading-[1.02] tracking-[-0.05em] text-balance text-white">Ready to run your next event?</h2>
          <p className="mt-5 max-w-[30rem] text-[17px]/7 tracking-[-0.015em] text-white/85">
            Make a workspace, invite your officers, and plan the first event in an afternoon.
          </p>
          <div className="mt-9 flex flex-col items-center gap-3 sm:flex-row">
            <StartFree tone="lime" />
            <a
              href="/app/sign-in"
              className="inline-flex min-h-11 items-center rounded-full px-6 text-base/6 tracking-[-0.01em] text-white ring-1 ring-white/40 transition-colors ring-inset hover:bg-white/10"
            >
              Sign in
            </a>
          </div>
        </Reveal>
      </section>

      <footer className="flex flex-col items-center justify-between gap-4 px-4 py-10 text-[14px] text-sage sm:flex-row md:px-6">
        <span className="text-[22px]/7 font-medium tracking-[-0.06em] text-ink">brie</span>
        <span>Run events your way.</span>
        <a href="/app/sign-in" className="text-ink">
          Sign in
        </a>
      </footer>
    </>
  )
}
