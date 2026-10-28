// Every page under /app, loaded as one chunk the first time an app route opens, so the
// landing page never downloads the app, Supabase, or React Query.
import { EventFormPage } from './features/events/EventFormPage'
import { EventSectionRedirect } from './features/events/EventLayout'

export { AppRoot } from './AppRoot'
export { AppShell } from './AppShell'
export { SignInPage } from './features/auth/SignInPage'
export { ConnectAssistantPage } from './features/auth/ConnectAssistantPage'
export { EventAttendancePage } from './features/attendance/EventAttendancePage'
export { HistoryPage } from './features/attendance/HistoryPage'
export { ImportPage } from './features/attendance/ImportPage'
export { PersonPage } from './features/attendance/PersonPage'
export { ReceiptPage } from './features/attendance/ReceiptPage'
export { EditDetailsRedirect, EventLayout } from './features/events/EventLayout'
export { EventListPage } from './features/events/EventListPage'
export { EventPage } from './features/events/EventPage'
export { AppHome } from './features/workspaces/AppHome'
export { HomePage } from './features/workspaces/HomePage'
export { InvitePage } from './features/workspaces/InvitePage'
export { NewWorkspacePage } from './features/workspaces/NewWorkspacePage'
export { SettingsPage } from './features/workspaces/SettingsPage'
export { TeamPage } from './features/workspaces/TeamPage'
export { DraftListPage } from './features/drafts/DraftListPage'
export { DraftReviewPage } from './features/drafts/DraftReviewPage'
export { AssistantAccessPage } from './features/workspaces/AssistantAccessPage'
export { VenueDetailPage } from './features/venues/VenueDetailPage'
export { VenueFormPage } from './features/venues/VenueFormPage'

export function NewEventPage() {
  return <EventFormPage mode="new" />
}

export function DuplicateEventPage() {
  return <EventFormPage mode="duplicate" />
}

export function BeforeRedirect() {
  return <EventSectionRedirect section="before" />
}

export function DayOfRedirect() {
  return <EventSectionRedirect section="day-of" />
}
