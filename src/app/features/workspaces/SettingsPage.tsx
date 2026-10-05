import { TimeZonePicker } from '../../components/TimeZonePicker'
import { useState } from 'react'
import { Navigate, useSearchParams } from 'react-router-dom'
import { useQueryClient } from '@tanstack/react-query'
import { Button, Field } from '../../components/ui'
import { saveWorkspace } from '../../data/api'
import { toAppError } from '../../data/errors'
import { canAdminWorkspace } from '../../data/types'
import { workspacePath } from '../../lib/paths'
import { useCurrentWorkspace } from './workspaceContext'

export function SettingsPage() {
  const workspace = useCurrentWorkspace()
  const queryClient = useQueryClient()
  const [params] = useSearchParams()
  const [name, setName] = useState(workspace.name)
  const [timezone, setTimezone] = useState(workspace.timezone)
  const [error, setError] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)
  const [notice, setNotice] = useState('')

  // The team moved to its own page that every role can open.
  if (params.get('tab') === 'team') return <Navigate replace to={workspacePath(workspace.id, 'team')} />

  if (!canAdminWorkspace(workspace.role)) {
    return (
      <div className="app-page">
        <h1 className="app-h1">This page isn’t available</h1>
      </div>
    )
  }

  return (
    <div className="app-page">
      <h1 className="app-h1">Settings</h1>
      {notice ? <p role="status" className="app-banner">{notice}</p> : null}
      <form
        className="app-page-narrow"
        onSubmit={async (event) => {
          event.preventDefault()
          setBusy(true)
          setError(null)
          try {
            await saveWorkspace(workspace.id, name, timezone, workspace.version)
            setNotice('Workspace settings saved.')
            queryClient.invalidateQueries({ queryKey: ['workspace', workspace.id] })
            queryClient.invalidateQueries({ queryKey: ['workspaces'] })
          } catch (caught) {
            setError(toAppError(caught).message)
          } finally {
            setBusy(false)
          }
        }}
      >
        <Field label="Workspace name">
          <input className="app-input" value={name} maxLength={80} onChange={(event) => setName(event.target.value)} />
        </Field>
        <Field label="Default time zone" hint="This only affects events created after you save.">
          <TimeZonePicker value={timezone} onChange={setTimezone} />
        </Field>
        {error ? <p className="app-error-text" role="alert">{error}</p> : null}
        <Button type="submit" busy={busy}>
          Save
        </Button>
      </form>
    </div>
  )
}
