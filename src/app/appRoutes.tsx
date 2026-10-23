import { Navigate, useLocation, useParams } from 'react-router-dom'
import { AppUnavailablePage } from './NotFoundPage'

type Pages = typeof import('./appPages')

const loadPages = () => import('./appPages')

/** A route component from the app chunk. Every page shares one import, so the chunk loads once. */
export function page(name: keyof Pages) {
  return async () => ({ Component: (await loadPages())[name] })
}

/** Old workspace bookmarks: /tasks is now Home, /attendance is now People. Keeps the query string. */
function WorkspaceRedirect({ to }: { to: 'home' | 'people' }) {
  const { workspaceId = '', personId } = useParams()
  const { search } = useLocation()
  const path = `/app/w/${workspaceId}/${to}${personId ? `/${personId}` : ''}`
  return <Navigate to={to === 'home' ? path : `${path}${search}`} replace />
}

function TasksRedirect() {
  return <WorkspaceRedirect to="home" />
}

function AttendanceRedirect() {
  return <WorkspaceRedirect to="people" />
}

export const appChildren = [
  { path: '/app', lazy: page('AppHome') },
  { path: '/app/sign-in', lazy: page('SignInPage') },
  { path: '/app/connect-assistant', lazy: page('ConnectAssistantPage') },
  { path: '/app/new-workspace', lazy: page('NewWorkspacePage') },
  { path: '/app/invite/:token', lazy: page('InvitePage') },
  {
    path: '/app/w/:workspaceId',
    lazy: page('AppShell'),
    children: [
      { path: 'home', lazy: page('HomePage') },
      { path: 'events', lazy: page('EventListPage') },
      { path: 'assistant', lazy: page('AssistantAccessPage') },
      { path: 'drafts', lazy: page('DraftListPage') },
      { path: 'drafts/:draftId', lazy: page('DraftReviewPage') },
      // Venues live on each event now; old list and compare links go to Events.
      { path: 'venues', element: <Navigate replace to="../events" relative="path" /> },
      { path: 'venues/new', lazy: page('VenueFormPage') },
      { path: 'venues/compare', element: <Navigate replace to="../../events" relative="path" /> },
      { path: 'venues/:venueId', lazy: page('VenueDetailPage') },
      { path: 'venues/:venueId/edit', lazy: page('VenueFormPage') },
      { path: 'events/new', lazy: page('NewEventPage') },
      { path: 'events/:eventId/edit', lazy: page('EditDetailsRedirect') },
      { path: 'events/:eventId/duplicate', lazy: page('DuplicateEventPage') },
      {
        path: 'events/:eventId',
        lazy: page('EventLayout'),
        children: [
          { index: true, lazy: page('EventPage') },
          { path: 'tasks', lazy: page('BeforeRedirect') },
          { path: 'run-of-show', lazy: page('DayOfRedirect') },
          { path: 'attendance', lazy: page('EventAttendancePage') },
          { path: 'attendance/import', lazy: page('ImportPage') },
          { path: 'attendance/imports/:batchId', lazy: page('ReceiptPage') },
        ],
      },
      { path: 'tasks', Component: TasksRedirect },
      { path: 'people', lazy: page('HistoryPage') },
      { path: 'people/:personId', lazy: page('PersonPage') },
      { path: 'attendance', Component: AttendanceRedirect },
      { path: 'attendance/:personId', Component: AttendanceRedirect },
      { path: 'settings', lazy: page('SettingsPage') },
      { path: 'team', lazy: page('TeamPage') },
      { path: '*', Component: AppUnavailablePage },
    ],
  },
  { path: '/app/*', Component: AppUnavailablePage },
]
