import type { Venue, VenueComparison } from '../data/types'

export function venueTypeLabel(type: Venue['venueType']) {
  return type === 'nyu_room' ? 'NYU room' : 'Outside venue'
}

export function lastUsedLabel(venue: VenueComparison) {
  const { pastEventCount: count, lastUsedOn, largestAttendance } = venue.usage
  if (!lastUsedOn) return 'Not used yet'
  return `${plural(count, 'past event')} · last ${formatDay(lastUsedOn)}${largestAttendance ? ` · up to ${largestAttendance} attended` : ''}`
}

/** The short line under the venue picker: type, size, address, and when to request it. */
export function venueFacts(venue: VenueComparison): string[] {
  return [
    venueTypeLabel(venue.venueType),
    venue.capacity != null ? `Holds ${venue.capacity}` : null,
    venue.address || null,
    venue.leadTimeDays > 0 && venue.fit ? `Request by ${formatDay(venue.fit.requestBy)}` : null,
  ].filter((fact): fact is string => Boolean(fact))
}

/** What the team learned about a venue and needs on the day. Shown on the event and in the run-of-show PDF. */
export function venueDayOfNotes(venue: Pick<Venue, 'accessibility' | 'equipment' | 'restrictions' | 'notes'>): Array<[string, string]> {
  const notes: Array<[string, string]> = [
    ['Access', venue.accessibility], ['Equipment', venue.equipment],
    ['Restrictions', venue.restrictions], ['Notes', venue.notes],
  ]
  return notes.filter(([, value]) => value.trim() !== '')
}

/** What to check before using a venue for one event. Needs a venue compared for that event. */
export function venueWarnings(venue: VenueComparison): string[] {
  const warnings: string[] = []
  if (venue.removedAt) warnings.push('This venue is archived.')
  const largest = venue.usage.largestAttendance
  if (venue.capacity != null && largest != null && largest > venue.capacity) {
    warnings.push(`Up to ${largest} people came to past events here, but it holds ${venue.capacity}.`)
  }
  if (venue.fit) {
    const conflicts = venue.fit.conflicts
    if (conflicts.length === 1) warnings.push(`Also linked to ${conflicts[0].title} at the same time.`)
    else if (conflicts.length > 1) warnings.push(`Also linked to ${conflicts.length} other events at the same time.`)
    if (venue.leadTimeDays > 0 && venue.fit.requestByPassed) {
      warnings.push(`It needed a request by ${formatDay(venue.fit.requestBy)} (${plural(venue.leadTimeDays, 'day')} ahead).`)
    }
  }
  return warnings
}

/** Formats a calendar date (YYYY-MM-DD) without shifting it through a time zone. */
export function formatDay(day: string): string {
  const [year, month, date] = day.split('-').map(Number)
  return new Intl.DateTimeFormat('en-US', { month: 'short', day: 'numeric', year: 'numeric', timeZone: 'UTC' })
    .format(new Date(Date.UTC(year, month - 1, date)))
}

function plural(count: number, word: string) {
  return `${count} ${word}${count === 1 ? '' : 's'}`
}
