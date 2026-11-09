// @vitest-environment jsdom
import { act, createElement } from 'react'
import { createRoot, type Root } from 'react-dom/client'
import { createMemoryRouter, Outlet, RouterProvider } from 'react-router-dom'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { EventListPage } from '../../src/app/features/events/EventListPage'
import { HistoryPage } from '../../src/app/features/attendance/HistoryPage'
import { EventAttendancePage } from '../../src/app/features/attendance/EventAttendancePage'

const api = vi.hoisted(() => ({
  listEvents: vi.fn(), archiveEvent: vi.fn(), restoreEvent: vi.fn(),
  listAttendanceGroups: vi.fn(), listEventAttendanceGroups: vi.fn(),
  beginWorkspaceAttendanceExport: vi.fn(), exportWorkspaceAttendancePage: vi.fn(),
  listEventPeople: vi.fn(), listEventImports: vi.fn(), getEventAttendanceGroups: vi.fn(), exportEventAttendance: vi.fn(),
}))
vi.mock('../../src/app/data/api', () => api)
vi.mock('../../src/app/features/workspaces/workspaceContext', () => ({
  useCurrentWorkspace: () => ({ id: 'workspace', role: 'owner', name: 'Test workspace', timezone: 'America/New_York' }),
}))
vi.mock('../../src/app/features/events/EventPanels', () => ({ QuickCreateButton: () => null }))

let host: HTMLDivElement
let root: Root
let client: QueryClient
let router: ReturnType<typeof createMemoryRouter>
const pages = { events: EventListPage, history: HistoryPage, attendance: EventAttendancePage }
type Page = keyof typeof pages

async function flush(delay = 30) {
  await act(async () => { await new Promise((resolve) => setTimeout(resolve, delay)) })
}
async function mount(page: Page, entries = ['/?q=missing']) {
  router = createMemoryRouter([{
    path: '/',
    element: createElement(Outlet, { context: {
      workspace: { id: 'workspace', role: 'owner' }, event: { id: 'event', attendanceCount: 3 },
    } }),
    children: [{ index: true, element: createElement(pages[page]) }],
  }], { initialEntries: entries })
  await act(async () => root.render(createElement(QueryClientProvider, { client }, createElement(RouterProvider, { router }))))
  await flush()
}
function button(text: string) {
  return [...host.querySelectorAll('button')].find((element) => element.textContent === text)!
}
function input(page: Page) {
  return host.querySelector<HTMLInputElement>(`[aria-label="${page === 'events' ? 'Search events' : 'Search names or emails'}"]`)!
}
function lastSearch(page: Page) {
  const fn = page === 'events' ? api.listEvents : page === 'history' ? api.listAttendanceGroups : api.listEventPeople
  return fn.mock.lastCall?.[page === 'history' ? 1 : 2]
}

beforeEach(() => {
  Object.assign(globalThis, { IS_REACT_ACT_ENVIRONMENT: true })
  Object.values(api).forEach((fn) => fn.mockReset())
  const empty = { rows: [], total: 0, page: 1, peopleCount: 0, eventCount: 0 }
  api.listEvents.mockResolvedValue(empty)
  api.listAttendanceGroups.mockResolvedValue(empty)
  api.listEventPeople.mockResolvedValue(empty)
  api.listEventAttendanceGroups.mockResolvedValue([])
  api.listEventImports.mockResolvedValue([])
  api.getEventAttendanceGroups.mockResolvedValue({ firstTime: 0, repeat: 0 })
  client = new QueryClient({ defaultOptions: { queries: { retry: false, gcTime: Infinity } } })
  host = document.createElement('div'); host.className = 'brie-app'; document.body.append(host); root = createRoot(host)
})
afterEach(async () => {
  await act(async () => root.unmount())
  client.clear(); router?.dispose(); host.remove()
})

describe.each(['events', 'history', 'attendance'] as const)('%s search state', (page) => {
  it('clears both the visible input and active request after no results', async () => {
    await mount(page)
    expect(lastSearch(page)).toBe('missing')
    await act(async () => button(page === 'attendance' ? 'Clear search' : 'Clear filters').click())
    expect(input(page).value).toBe('')
    await flush(300)
    expect(lastSearch(page)).toBe('')
    expect(router.state.location.search).not.toContain('q=')
  })

  it('follows Back and Forward for both input text and queried results', async () => {
    await mount(page, ['/?q=first', '/?q=second'])
    expect(input(page).value).toBe('second')
    await act(async () => { await router.navigate(-1) })
    expect(input(page).value).toBe('first')
    await flush(300)
    expect(lastSearch(page)).toBe('first')
    await act(async () => { await router.navigate(1) })
    expect(input(page).value).toBe('second')
    await flush(300)
    expect(lastSearch(page)).toBe('second')
  })
})

describe('attendance request recovery', () => {
  it.each(['people', 'imports'] as const)('shows loading and retryable failures for %s', async (view) => {
    const request = view === 'people' ? api.listEventPeople : api.listEventImports
    let fail!: (error: Error) => void
    request.mockImplementationOnce(() => new Promise((_resolve, reject) => { fail = reject }))
    await mount('attendance', [`/?view=${view}`])
    expect(host.querySelector('.app-skeleton')).not.toBeNull()
    await act(async () => fail(new Error(`${view} unavailable`)))
    await flush()
    expect(host.textContent).toContain(`${view} unavailable`)
    await act(async () => button('Retry').click())
    await flush()
    expect(request).toHaveBeenCalledTimes(2)
    expect(host.textContent).toContain(view === 'people' ? 'No attendance recorded' : 'Your imports will appear here.')
  })
})
