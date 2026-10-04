import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { useQuery, useQueryClient } from '@tanstack/react-query'
import { Button } from '../../components/ui'
import { compareVenues, getEventVenue, setEventVenue } from '../../data/api'
import { toAppError } from '../../data/errors'
import { canManageEvents, type EventRecord } from '../../data/types'
import type { WorkspaceSummary } from '../../data/api'
import { formatDay, lastUsedLabel, venueDayOfNotes, venueFacts, venueWarnings } from '../../lib/venueFit'

const ADD_VENUE = '__add'

/**
 * The event's venue: pick one the workspace has used, or add a new one. Once linked, it shows
 * what the team knows about the room and what to check. A venue that needs notice adds a
 * "Request …" to-do in Before (the database does this when the link is saved).
 */
export function EventVenuePicker({ workspace, event }: { workspace: WorkspaceSummary; event: EventRecord }) {
  const queryClient = useQueryClient()
  const navigate = useNavigate()
  const [selected, setSelected] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [notice, setNotice] = useState<string | null>(null)
  const current = useQuery({
    queryKey: ['event-venue', workspace.id, event.id],
    queryFn: () => getEventVenue(workspace.id, event.id),
  })
  const venues = useQuery({
    queryKey: ['venues', workspace.id, 'event', event.id],
    queryFn: () => compareVenues(workspace.id, true, event.id),
  })
  const editable = canManageEvents(workspace.role) && !event.archivedAt
  const linkedId = current.data?.venueId ?? null
  const linked = venues.data?.find((venue) => venue.id === linkedId) ?? null
  // Archived venues can't be chosen again, but the one already linked stays visible.
  const options = venues.data?.filter((venue) => !venue.removedAt || venue.id === linkedId) ?? []
  const value = selected ?? linkedId ?? ''
  const changed = value !== (linkedId ?? '')

  async function save() {
    if (!current.data) return
    setBusy(true)
    setError(null)
    setNotice(null)
    try {
      await setEventVenue(workspace.id, event.id, value || null, current.data.version)
      const chosen = options.find((venue) => venue.id === value)
      setSelected(null)
      // Mirrors when the database adds the request: upcoming, still being planned.
      const planning = new Date(event.endsAt) > new Date() && event.status !== 'completed' && event.status !== 'canceled'
      if (chosen && chosen.leadTimeDays > 0 && chosen.fit && planning) {
        setNotice(`Added “Request ${chosen.name}” to Before, due ${formatDay(chosen.fit.requestBy)}.`)
      }
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ['event-venue', workspace.id, event.id] }),
        queryClient.invalidateQueries({ queryKey: ['event', workspace.id, event.id] }),
        queryClient.invalidateQueries({ queryKey: ['venues', workspace.id] }),
        queryClient.invalidateQueries({ queryKey: ['venue', workspace.id] }),
        // Linking or changing a venue can add or drop its request to-do.
        queryClient.invalidateQueries({ queryKey: ['tasks', workspace.id, 'event', event.id] }),
        queryClient.invalidateQueries({ queryKey: ['removed-tasks', workspace.id, event.id] }),
        queryClient.invalidateQueries({ queryKey: ['home-tasks'] }),
        queryClient.invalidateQueries({ queryKey: ['events'] }),
      ])
    } catch (caught) {
      setError(toAppError(caught).message)
    } finally {
      setBusy(false)
    }
  }

  const notes = linked && !changed ? venueDayOfNotes(linked) : []
  const warnings = linked && !changed ? venueWarnings(linked) : []

  return (
    <div className="event-venue">
      <div className="event-venue-row">
        <span className="event-venue-label">Venue</span>
        {editable ? <>
          <select className="app-select event-venue-select" aria-label="Event venue" value={value} disabled={!current.data}
            onChange={(change) => {
              if (change.target.value === ADD_VENUE) navigate(`/app/w/${workspace.id}/venues/new?event=${event.id}`)
              else { setSelected(change.target.value); setNotice(null) }
            }}>
            <option value="">No venue</option>
            {options.map((venue) => <option key={venue.id} value={venue.id} disabled={Boolean(venue.removedAt)}>
              {venue.name}{venue.removedAt ? ' (archived)' : ''}
            </option>)}
            <option value={ADD_VENUE}>Add a new venue…</option>
          </select>
          {changed ? <Button variant="secondary" busy={busy} onClick={() => void save()}>Save venue</Button> : null}
          {!changed && linked ? <Link className="app-btn app-btn-quiet" to={`/app/w/${workspace.id}/venues/${linked.id}/edit?event=${event.id}`}>Edit venue</Link> : null}
        </> : <span>{linked ? <Link to={`/app/w/${workspace.id}/venues/${linked.id}`}>{linked.name}</Link> : current.data?.venueName ?? 'None linked'}</span>}
      </div>
      {linked && !changed ? (
        <div className="event-venue-card">
          <p className="app-meta">{[...venueFacts(linked), lastUsedLabel(linked)].join(' · ')}</p>
          {notes.length ? (
            <dl className="event-venue-notes">
              {notes.map(([label, text]) => <div key={label}><dt>{label}</dt><dd>{text}</dd></div>)}
            </dl>
          ) : null}
          {warnings.length ? (
            <ul className="app-banner app-banner-warning event-venue-warnings">
              {warnings.map((warning) => <li key={warning}>{warning}</li>)}
            </ul>
          ) : null}
        </div>
      ) : null}
      {notice ? <p className="app-meta event-venue-notice" role="status">{notice}</p> : null}
      {error ? <p className="app-error-text" role="alert">{error}</p> : null}
      {current.isError ? <p className="app-error-text" role="alert">{toAppError(current.error).message}</p> : null}
    </div>
  )
}
