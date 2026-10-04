import { useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { signAvatar } from '../../data/api'
import { initials } from '../../lib/avatar'

/** A person's photo, or their initials on a neutral circle when there is none. */
export function Avatar({
  name,
  email,
  path,
  previewUrl,
  size = 24,
  alt = '',
}: {
  name: string
  email?: string
  path: string | null
  /** A local image to show instead of the stored photo, such as one chosen but not saved. */
  previewUrl?: string | null
  size?: number
  alt?: string
}) {
  const signed = useQuery({
    queryKey: ['avatar-url', path],
    queryFn: () => signAvatar(path!),
    enabled: Boolean(path) && !previewUrl,
    staleTime: 50 * 60 * 1000,
  })
  const src = previewUrl ?? (path ? signed.data : undefined)
  const [failed, setFailed] = useState<string | null>(null)
  return (
    <span className="app-avatar" style={{ width: size, height: size, fontSize: Math.round(size * 0.42) }}
      role={alt ? 'img' : undefined} aria-label={alt || undefined} aria-hidden={alt ? undefined : true}>
      {src && failed !== src
        ? <img src={src} alt="" onError={() => setFailed(src)} />
        : initials(name, email)}
    </span>
  )
}
