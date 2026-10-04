import { useEffect, useRef, useState } from 'react'
import { useQueryClient } from '@tanstack/react-query'
import { Dialog as DialogPrimitive } from 'radix-ui'
import { useSession } from '../auth/SessionProvider'
import { deleteAvatar, updateMyProfile, uploadAvatar } from '../../data/api'
import { toAppError } from '../../data/errors'
import type { MyProfile } from '../../data/types'
import { prepareAvatar } from '../../lib/avatar'
import { Button, Field } from '../../components/ui'
import { Avatar } from './Avatar'

/** Photo: unchanged, replaced with a cropped upload, or removed. */
type PhotoChange = { kind: 'keep' } | { kind: 'new'; blob: Blob; url: string } | { kind: 'remove' }

export function ProfileDialog({ profile, onClose }: { profile: MyProfile; onClose: () => void }) {
  const { user } = useSession()
  const queryClient = useQueryClient()
  const opener = useRef(document.activeElement as HTMLElement | null)
  const fileInput = useRef<HTMLInputElement>(null)
  const [name, setName] = useState(profile.displayName)
  const [photo, setPhoto] = useState<PhotoChange>({ kind: 'keep' })
  const [photoError, setPhotoError] = useState<string | null>(null)
  const [nameError, setNameError] = useState<string | undefined>()
  const [error, setError] = useState<string | null>(null)
  const [saving, setSaving] = useState(false)

  const previewUrl = photo.kind === 'new' ? photo.url : null
  useEffect(() => () => { if (previewUrl) URL.revokeObjectURL(previewUrl) }, [previewUrl])

  const hasPhoto = photo.kind === 'new' || (photo.kind === 'keep' && Boolean(profile.avatarPath))
  const dirty = name.trim() !== profile.displayName || photo.kind !== 'keep'

  async function choose(file: File | undefined) {
    if (!file) return
    setPhotoError(null)
    try {
      const blob = await prepareAvatar(file)
      setPhoto({ kind: 'new', blob, url: URL.createObjectURL(blob) })
    } catch (caught) {
      setPhotoError(caught instanceof Error ? caught.message : 'Brie can’t read that file.')
    }
  }

  async function save() {
    const trimmed = name.trim()
    if (!trimmed || trimmed.length > 80) {
      setNameError('Enter a name of 80 characters or fewer.')
      return
    }
    setSaving(true)
    setError(null)
    setNameError(undefined)
    let uploaded: string | null = null
    try {
      const avatarPath = photo.kind === 'new' ? (uploaded = await uploadAvatar(user!.id, photo.blob))
        : photo.kind === 'remove' ? null : profile.avatarPath
      const saved = await updateMyProfile(trimmed, avatarPath, profile.version)
      if (profile.avatarPath && profile.avatarPath !== saved.avatarPath) void deleteAvatar(profile.avatarPath).catch(() => {})
      queryClient.setQueryData(['profile'], saved)
      // Names appear in many lists; refresh them all rather than track each one.
      void queryClient.invalidateQueries({ predicate: (query) => query.queryKey[0] !== 'profile' })
      onClose()
    } catch (caught) {
      if (uploaded) void deleteAvatar(uploaded).catch(() => {})
      const appError = toAppError(caught)
      setNameError(appError.fields.displayName)
      setError(appError.fields.displayName ? null : appError.message)
    } finally {
      setSaving(false)
    }
  }

  return (
    <DialogPrimitive.Root open onOpenChange={(open) => { if (!open && !saving) onClose() }}>
      <DialogPrimitive.Portal container={document.querySelector<HTMLElement>('.brie-app')}>
        <DialogPrimitive.Overlay className="app-dialog-backdrop" />
        <DialogPrimitive.Content className="app-dialog app-confirm-dialog app-profile-dialog"
          onCloseAutoFocus={(event) => { event.preventDefault(); opener.current?.focus() }}
          onEscapeKeyDown={(event) => { if (saving) event.preventDefault() }}>
          <DialogPrimitive.Title className="app-section-title">Edit profile</DialogPrimitive.Title>
          <DialogPrimitive.Description className="app-lede">
            Your name and photo show in every workspace you belong to.
          </DialogPrimitive.Description>
          <form className="app-profile-form" onSubmit={(event) => { event.preventDefault(); void save() }}>
            <div className="app-field">
              <span className="app-label" id="profile-photo-label">Photo</span>
              <div className="app-profile-photo">
                <Avatar name={name} email={profile.email} path={photo.kind === 'remove' ? null : profile.avatarPath}
                  previewUrl={previewUrl} size={64} alt={hasPhoto ? 'Your photo' : `Initials for ${name || profile.email}`} />
                <input ref={fileInput} type="file" accept="image/*" hidden aria-labelledby="profile-photo-label"
                  onChange={(event) => { void choose(event.target.files?.[0]); event.target.value = '' }} />
                <Button type="button" variant="secondary" disabled={saving} onClick={() => fileInput.current?.click()}>
                  {hasPhoto ? 'Replace photo' : 'Upload photo'}
                </Button>
                {hasPhoto ? (
                  <Button type="button" variant="quiet" disabled={saving} onClick={() => setPhoto({ kind: 'remove' })}>
                    Remove
                  </Button>
                ) : null}
              </div>
              {photoError
                ? <p className="app-field-error" role="alert">{photoError}</p>
                : <p className="app-meta">Brie crops it to a square. It’s saved when you save your profile.</p>}
            </div>
            <Field label="Name" error={nameError} hint="Teammates see this on to-dos, the run of show, and the team list.">
              <input className="app-input" value={name} maxLength={80} autoComplete="name" disabled={saving}
                onChange={(event) => setName(event.target.value)} />
            </Field>
            <Field label="Email" hint="Your sign-in address. It can’t be changed here.">
              <input className="app-input" value={profile.email} readOnly />
            </Field>
            {error ? <p className="app-error-text" role="alert">{error}</p> : null}
            <div className="app-profile-actions">
              <Button type="button" variant="secondary" onClick={onClose} disabled={saving}>Cancel</Button>
              <Button type="submit" busy={saving} busyLabel="Saving…" disabled={!dirty}>Save profile</Button>
            </div>
          </form>
        </DialogPrimitive.Content>
      </DialogPrimitive.Portal>
    </DialogPrimitive.Root>
  )
}
