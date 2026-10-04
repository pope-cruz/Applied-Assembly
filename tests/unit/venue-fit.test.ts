import { describe, expect, it } from 'vitest'
import type { VenueComparison } from '../../src/app/data/types'
import { formatDay, lastUsedLabel, venueDayOfNotes, venueFacts, venueTypeLabel, venueWarnings } from '../../src/app/lib/venueFit'

function venue(overrides: Partial<VenueComparison>): VenueComparison {
  return {
    id: overrides.name ?? 'venue', workspaceId: 'w', name: 'Venue', venueType: 'outside',
    capacity: 50, address: '', costNotes: '', accessibility: '', equipment: '',
    bookingContact: '', bookingLink: '', leadTimeDays: 0, restrictions: '', notes: '',
    removedAt: null, version: 1,
    usage: { pastEventCount: 0, lastUsedOn: null, largestAttendance: null },
    fit: null,
    ...overrides,
  }
}

const fit = (overrides: Partial<NonNullable<VenueComparison['fit']>> = {}) => ({
  requestBy: '2026-10-20', requestByPassed: false, linkedToEvent: true, conflicts: [], ...overrides,
})

describe('venue facts', () => {
  it('lists type, size, address, and the request-by date when the venue needs notice', () => {
    expect(venueFacts(venue({ venueType: 'nyu_room', capacity: 80, address: '60 Washington Sq S', leadTimeDays: 14, fit: fit() })))
      .toEqual(['NYU room', 'Holds 80', '60 Washington Sq S', 'Request by Oct 20, 2026'])
    expect(venueFacts(venue({ capacity: null, fit: fit() }))).toEqual(['Outside venue'])
  })

  it('keeps only the day-of notes someone wrote', () => {
    expect(venueDayOfNotes(venue({ accessibility: 'Ramp on 4th St', notes: 'Projector needs HDMI\nSign in at desk', equipment: ' ' })))
      .toEqual([['Access', 'Ramp on 4th St'], ['Notes', 'Projector needs HDMI\nSign in at desk']])
  })

  it('summarizes past use', () => {
    expect(lastUsedLabel(venue({}))).toBe('Not used yet')
    expect(lastUsedLabel(venue({ usage: { pastEventCount: 2, lastUsedOn: '2026-05-01', largestAttendance: 61 } })))
      .toBe('2 past events · last May 1, 2026 · up to 61 attended')
    expect(venueTypeLabel('nyu_room')).toBe('NYU room')
  })
})

describe('venue warnings', () => {
  it('warns when past crowds outgrew the room', () => {
    expect(venueWarnings(venue({ capacity: 50, usage: { pastEventCount: 1, lastUsedOn: '2026-04-01', largestAttendance: 62 } })))
      .toEqual(['Up to 62 people came to past events here, but it holds 50.'])
    expect(venueWarnings(venue({ capacity: null, usage: { pastEventCount: 1, lastUsedOn: '2026-04-01', largestAttendance: 62 } }))).toEqual([])
  })

  it('warns about overlapping events, a missed request date, and archived venues', () => {
    const conflict = { id: 'mixer', title: 'Mixer', startsAt: '', endsAt: '', timezone: 'UTC' }
    expect(venueWarnings(venue({ leadTimeDays: 14, removedAt: '2026-09-01', fit: fit({ requestByPassed: true, conflicts: [conflict] }) }))).toEqual([
      'This venue is archived.',
      'Also linked to Mixer at the same time.',
      'It needed a request by Oct 20, 2026 (14 days ahead).',
    ])
    expect(venueWarnings(venue({ fit: fit({ conflicts: [conflict, { ...conflict, id: 'talk' }] }) })))
      .toEqual(['Also linked to 2 other events at the same time.'])
    expect(venueWarnings(venue({ leadTimeDays: 0, fit: fit({ requestByPassed: true }) }))).toEqual([])
  })

  it('formats calendar days without shifting time zones', () => {
    expect(formatDay('2026-01-01')).toBe('Jan 1, 2026')
  })
})
