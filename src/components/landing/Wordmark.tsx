/** Four blocks, one placed in signal orange: the Applied Assembly mark. */
export function Mark({ className = 'size-5' }: { className?: string }) {
  return (
    <svg aria-hidden viewBox="0 0 20 20" className={className}>
      <rect x="0" y="0" width="9" height="9" rx="1.5" fill="currentColor" />
      <rect x="11" y="0" width="9" height="9" rx="1.5" fill="currentColor" />
      <rect x="0" y="11" width="9" height="9" rx="1.5" fill="currentColor" />
      <rect x="11" y="11" width="9" height="9" rx="1.5" className="fill-signal" />
    </svg>
  )
}

export function Wordmark({ className = '' }: { className?: string }) {
  return (
    <span className={`inline-flex items-center gap-2.5 whitespace-nowrap font-medium tracking-[-0.04em] ${className}`}>
      <Mark className="size-[0.8em] shrink-0" />
      applied assembly
    </span>
  )
}
