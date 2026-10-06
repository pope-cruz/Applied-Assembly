import { useState, type FormEvent } from 'react'

type Status = { kind: 'idle' } | { kind: 'saving' } | { kind: 'joined' } | { kind: 'error'; message: string }

const UNAVAILABLE = 'We couldn’t add you just now. Try again in a moment.'

async function joinWaitlist(email: string) {
  // Load the Supabase client only when someone submits, so the landing stays light.
  const { rpc } = await import('../app/data/client')
  await rpc('join_waitlist', { p_email: email })
}

export function Waitlist() {
  const [email, setEmail] = useState('')
  const [status, setStatus] = useState<Status>({ kind: 'idle' })

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setStatus({ kind: 'saving' })
    try {
      await joinWaitlist(email)
      setStatus({ kind: 'joined' })
    } catch (error) {
      const { toAppError } = await import('../app/data/errors')
      const appError = toAppError(error)
      // Configuration and network failures carry developer wording; show a plain retry instead.
      setStatus({ kind: 'error', message: appError.code === 'UNAVAILABLE' ? UNAVAILABLE : appError.message })
    }
  }

  return (
    <section
      id="waitlist"
      className="flex w-full scroll-mt-8 flex-col items-center justify-center gap-8 border-t border-rule px-6 pb-24 pt-20 text-center md:px-20 md:pb-28 md:pt-22"
    >
      <h2 className="text-[clamp(1.75rem,4vw,44px)] leading-[1.18] tracking-[-0.04em] text-ink">
        Ready to run your next event?
      </h2>

      <p className="m-0 text-base/6 text-moss">Brie is coming soon. Leave your email and we’ll let you know when it opens.</p>

      {status.kind === 'joined' ? (
        <p role="status" className="m-0 rounded-2xl bg-[#EDF5EF] px-7 py-4 text-base/6 text-ink">
          You’re on the list. We’ll email {email.trim()} when Brie opens.
        </p>
      ) : (
        <form onSubmit={submit} className="flex w-full max-w-[460px] flex-col gap-3 sm:flex-row">
          <label htmlFor="waitlist-email" className="sr-only">
            Email
          </label>
          <input
            id="waitlist-email"
            type="email"
            name="email"
            autoComplete="email"
            required
            maxLength={254}
            placeholder="you@example.com"
            value={email}
            onChange={(event) => {
              setEmail(event.target.value)
              if (status.kind === 'error') setStatus({ kind: 'idle' })
            }}
            aria-invalid={status.kind === 'error'}
            aria-describedby={status.kind === 'error' ? 'waitlist-error' : undefined}
            className="min-h-14 min-w-0 flex-1 rounded-full border border-[#858585] bg-white px-6 text-base/6 text-ink placeholder:text-sage focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink aria-invalid:border-[#A32D2D]"
          />
          <button
            type="submit"
            disabled={status.kind === 'saving'}
            aria-busy={status.kind === 'saving'}
            className="flex min-h-14 items-center justify-center rounded-full bg-ink px-7 text-base/6 text-white transition-opacity hover:opacity-85 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink disabled:opacity-70"
          >
            {status.kind === 'saving' ? 'Joining…' : 'Join the waitlist'}
          </button>
        </form>
      )}

      {status.kind === 'error' && (
        <p id="waitlist-error" role="alert" className="-mt-4 text-[15px]/6 text-[#A32D2D]">
          {status.message}
        </p>
      )}
    </section>
  )
}
