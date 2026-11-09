import { useState, type FormEvent } from 'react'
import { Link } from 'react-router-dom'
import { useQueryClient } from '@tanstack/react-query'
import { Button, Field } from '../../components/ui'
import { commitAttendanceImport, lookupImportReceipt, prepareAttendanceImport } from '../../data/api'
import { toAppError } from '../../data/errors'
import { isValidEmail, normalizeEmail } from '../../lib/email'
import { fileSha256Hex, getRequestKey } from '../../lib/idempotency'

export const MANUAL_ADD_LABEL = 'Added manually'

type Result =
  | { kind: 'added'; email: string; name: string; receiptId: string }
  | { kind: 'already'; email: string; name: string }

// Records one person as attended. The email is the person's identity in this
// workspace, the same one a CSV import matches on, so someone added here and
// later found in a Luma export is still one person. A name is stored only for a
// new person; an email already in the workspace keeps its stored name.
//
// Each addition goes through the import pipeline as a one-row batch, so it gets
// a receipt and is undone the same way as an import: revert it from the receipt.
export function AddPersonForm({
  workspaceId,
  eventId,
  onClose,
}: {
  workspaceId: string
  eventId: string
  onClose: () => void
}) {
  const queryClient = useQueryClient()
  const [email, setEmail] = useState('')
  const [name, setName] = useState('')
  const [emailError, setEmailError] = useState<string | undefined>()
  const [error, setError] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)
  const [result, setResult] = useState<Result | null>(null)

  async function submit(event: FormEvent) {
    event.preventDefault()
    const normalized = normalizeEmail(email)
    const trimmedName = name.trim().slice(0, 200)
    setError(null)
    setResult(null)
    if (!isValidEmail(normalized)) {
      setEmailError('Enter a valid email address.')
      return
    }
    setEmailError(undefined)
    setBusy(true)
    try {
      // A unique hash per addition, so it is never mistaken for a repeat of an
      // earlier file and every addition gets its own receipt.
      const fileHash = await fileSha256Hex(
        new TextEncoder().encode(`manual\n${normalized}\n${crypto.randomUUID()}`).buffer as ArrayBuffer,
      )
      const preview = await prepareAttendanceImport({
        workspaceId,
        eventId,
        fileLabel: `${MANUAL_ADD_LABEL} · ${normalized}`.slice(0, 120),
        fileHash,
        mapping: { source: 'manual' },
        rows: [{ rowNumber: 1, email: normalized, name: trimmedName }],
        blankCount: 0,
      })
      const row = preview.rows[0]
      if (preview.counts.accepted === 0) {
        setEmailError(row?.reason || 'Enter a valid email address.')
        return
      }
      if (preview.counts.newAttendance === 0) {
        setResult({ kind: 'already', email: normalized, name: row?.name || trimmedName })
        return
      }
      const key = getRequestKey(`commit_import:${preview.id}`)
      let receiptId: string
      try {
        receiptId = (await commitAttendanceImport(preview.id, false, key)).id
      } catch (caught) {
        const appError = toAppError(caught)
        const existing =
          appError.code === 'UNAVAILABLE' ? await lookupImportReceipt(workspaceId, eventId, preview.id, key) : null
        if (!existing) throw caught
        receiptId = existing.id
      }
      setResult({ kind: 'added', email: normalized, name: trimmedName, receiptId })
      setEmail('')
      setName('')
      void queryClient.invalidateQueries({ queryKey: ['event'] })
      void queryClient.invalidateQueries({ queryKey: ['event-people'] })
      void queryClient.invalidateQueries({ queryKey: ['event-imports'] })
      void queryClient.invalidateQueries({ queryKey: ['event-attendance-groups'] })
    } catch (caught) {
      setError(toAppError(caught).message)
    } finally {
      setBusy(false)
    }
  }

  return (
    <form
      aria-label="Add a person"
      onSubmit={(event) => void submit(event)}
      style={{ padding: '12px 0', borderBottom: '1px solid var(--app-border)' }}
      noValidate
    >
      <h3 className="app-section-title">Add a person</h3>
      <p className="app-meta">
        Records one person as attended. Use the email they registered with, such as their Luma account email, so
        they match the same person in imports.
      </p>
      <Field label="Email" error={emailError}>
        <input
          className="app-input"
          type="email"
          autoComplete="off"
          value={email}
          onChange={(event) => setEmail(event.target.value)}
        />
      </Field>
      <Field label="Name" hint="Optional. If this email is already in your workspace, the stored name is kept.">
        <input
          className="app-input"
          autoComplete="off"
          maxLength={200}
          value={name}
          onChange={(event) => setName(event.target.value)}
        />
      </Field>
      <div className="app-toolbar">
        <Button type="submit" busy={busy}>
          Add as attended
        </Button>
        <Button type="button" variant="secondary" onClick={onClose}>
          Done
        </Button>
      </div>
      {result?.kind === 'added' ? (
        <p className="app-meta" role="status">
          Added {result.name || result.email}
          {result.name ? ` (${result.email})` : ''}.{' '}
          <Link to={`/app/w/${workspaceId}/events/${eventId}/attendance/imports/${result.receiptId}`}>
            View receipt or undo
          </Link>
        </p>
      ) : null}
      {result?.kind === 'already' ? (
        <p className="app-meta" role="status">
          {result.name ? `${result.name} (${result.email})` : result.email} is already recorded at this event.
        </p>
      ) : null}
      {error ? (
        <p className="app-error-text" role="alert">
          {error}
        </p>
      ) : null}
    </form>
  )
}
