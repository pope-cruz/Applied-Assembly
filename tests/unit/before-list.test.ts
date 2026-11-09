// @vitest-environment jsdom
import { act, createElement } from 'react'
import { createRoot, type Root } from 'react-dom/client'
import { createMemoryRouter, Outlet, RouterProvider } from 'react-router-dom'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { AppError } from '../../src/app/data/errors'
import { EventTasksPage } from '../../src/app/features/tasks/TasksPage'
import { filterTodos, sortTodos } from '../../src/app/lib/todos'

const state = vi.hoisted(() => ({ role: 'owner', archivedAt: null as string | null }))
const api = vi.hoisted(() => ({ listEventTasks: vi.fn(), listRemovedTasks: vi.fn(), listTeam: vi.fn(), saveTask: vi.fn(), setTaskStatus: vi.fn(), removeTask: vi.fn(), restoreTask: vi.fn(), reorderTasks: vi.fn() }))
vi.mock('../../src/app/data/api', () => api)

let rows: Array<Record<string, unknown>> = []
let position = 0
const task = (overrides: Record<string, unknown> = {}) => ({
  id: 'desk', workspaceId: 'workspace', eventId: 'event', eventTitle: 'Welcome night', eventStatus: 'planned', eventArchived: false,
  title: 'Set up the welcome desk', notes: '', assigneeMembershipId: null, assigneeName: null, assigneeFormer: false, people: [],
  position: ++position, dueDate: null, status: 'todo', removedAt: null, version: 1, overdue: false, ...overrides,
})
const names: Record<string, string> = { me: 'Sam', ana: 'Ana' }
const assigned = (...ids: string[]) => ({ assigneeMembershipId: ids[0] ?? null, people: ids.map((id) => ({ id, name: names[id], former: false })) })

let host: HTMLDivElement
let root: Root
let client: QueryClient
let router: ReturnType<typeof createMemoryRouter>
async function flush() { await act(async () => { await new Promise((resolve) => setTimeout(resolve, 20)) }) }
async function mount(search = '', historyState?: unknown) {
  const context = {
    workspace: { id: 'workspace', role: state.role, membershipId: 'me' },
    event: { id: 'event', title: 'Welcome night', timezone: 'America/New_York', archivedAt: state.archivedAt },
  }
  router = createMemoryRouter([{ path: '/', element: createElement(Outlet, { context }), children: [{ index: true, element: createElement(EventTasksPage) }] }], { initialEntries: [{ pathname: '/', search, hash: '#before', state: historyState }] })
  await act(async () => root.render(createElement(QueryClientProvider, { client }, createElement(RouterProvider, { router }))))
  await flush()
}
const field = <T extends HTMLElement = HTMLInputElement>(label: string) => host.querySelector<T>(`[aria-label="${label}"]`)!
const button = (text: string) => [...document.querySelectorAll('button')].find((el) => el.textContent === text)!
async function type(element: HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement, value: string) {
  await act(async () => {
    const prototype = element instanceof HTMLSelectElement ? HTMLSelectElement.prototype : element instanceof HTMLTextAreaElement ? HTMLTextAreaElement.prototype : HTMLInputElement.prototype
    Object.getOwnPropertyDescriptor(prototype, 'value')!.set!.call(element, value)
    element.dispatchEvent(new Event(element instanceof HTMLSelectElement ? 'change' : 'input', { bubbles: true }))
  })
}
async function press(target: HTMLElement, key: string) {
  await act(async () => { target.dispatchEvent(new KeyboardEvent('keydown', { key, bubbles: true })) })
  await flush()
}
async function click(element: HTMLElement) { await act(async () => element.click()); await flush() }
/** Opens a people picker, toggles each name, and closes it again. */
async function pick(label: string, ...people: string[]) {
  const picker = field(label).closest('details')!
  await act(async () => { picker.open = true })
  await flush()
  for (const name of people) await click([...picker.querySelectorAll('label')].find((el) => el.textContent === name)!.querySelector('input')!)
  await act(async () => { picker.open = false })
  await flush()
}
const titles = () => [...host.querySelectorAll('[aria-label="To-dos"] [role="listitem"]')].map((row) =>
  (row.querySelector('.todo-title-input') as HTMLInputElement | null)?.value ?? row.querySelector('.todo-title-button, .todo-title-text')?.textContent?.replace(/^Edit /, ''))

beforeEach(() => {
  Object.assign(globalThis, { IS_REACT_ACT_ENVIRONMENT: true })
  vi.useFakeTimers({ toFake: ['Date'] })
  vi.setSystemTime(new Date('2026-09-18T16:00:00Z')) // Friday, Sep 18 in New York
  state.role = 'owner'
  state.archivedAt = null
  sessionStorage.clear()
  Object.values(api).forEach((fn) => fn.mockReset())
  position = 0
  rows = [task()]
  api.listEventTasks.mockImplementation(async () => ({ rows, total: rows.length, page: 1 }))
  api.listRemovedTasks.mockResolvedValue([])
  api.listTeam.mockResolvedValue({ members: [{ id: 'me', displayName: 'Sam', removedAt: null }, { id: 'ana', displayName: 'Ana', removedAt: null }] })
  let created = 0
  api.saveTask.mockImplementation(async (input) => task({
    id: input.taskId ?? `new-${++created}`, title: input.title, notes: input.notes, dueDate: input.dueDate,
    ...assigned(...input.personIds), status: input.status, version: input.taskId ? input.expectedVersion + 1 : 1,
  }))
  api.setTaskStatus.mockImplementation(async (_w, id, status, version) => ({ ...rows.find((row) => row.id === id), status, version: version + 1 }))
  client = new QueryClient({ defaultOptions: { queries: { retry: false, gcTime: Infinity } } })
  host = document.createElement('div'); host.className = 'brie-app'; document.body.append(host); root = createRoot(host)
})
afterEach(async () => { await act(async () => root.unmount()); client.clear(); router?.dispose(); host.remove(); vi.useRealTimers() })

describe('Before add row', () => {
  it('saves on Enter, keeps the date and person, and starts the next to-do', async () => {
    await mount()
    await type(field('New to-do'), 'Print name badges')
    await type(field('Date for new to-do'), 'thu')
    expect(host.textContent).toContain('Thu, Sep 24')
    await pick('People for new to-do', 'Ana', 'Sam')
    await press(field('New to-do'), 'Enter')
    expect(api.saveTask).toHaveBeenCalledWith(expect.objectContaining({
      taskId: null, title: 'Print name badges', dueDate: '2026-09-24', personIds: ['ana', 'me'], status: 'todo',
    }))
    expect(field('People for new to-do').textContent).toBe('Ana, Sam')
    expect(field('New to-do').value).toBe('')
    expect(field('Date for new to-do').value).toBe('Thu, Sep 24')
    expect(document.activeElement).toBe(field('New to-do'))
    expect(titles()).toContain('Print name badges')
  })

  it('assigns with @: type a name, pick it, and it leaves the title', async () => {
    await mount()
    const input = field('New to-do')
    await type(input, 'Print badges @a')
    const options = [...host.querySelectorAll('[role="option"]')].map((el) => el.textContent)
    expect(options).toEqual(['Ana'])
    await press(input, 'Enter')
    expect(api.saveTask).not.toHaveBeenCalled()
    expect(input.value).toBe('Print badges ')
    expect(field('People for new to-do').textContent).toBe('Ana')
    await press(input, 'Enter')
    expect(api.saveTask).toHaveBeenCalledWith(expect.objectContaining({ title: 'Print badges', personIds: ['ana'] }))
  })

  it('reads a finished @name without picking it', async () => {
    await mount()
    await type(field('New to-do'), 'Order food @sam')
    await press(field('New to-do'), 'Escape')
    await type(field('New to-do'), 'Order food @sam ')
    await press(field('New to-do'), 'Enter')
    expect(api.saveTask).toHaveBeenCalledWith(expect.objectContaining({ title: 'Order food', personIds: ['me'] }))
  })

  it('explains an unreadable date instead of saving', async () => {
    await mount()
    await type(field('New to-do'), 'Order food')
    await type(field('Date for new to-do'), 'someday')
    await press(field('New to-do'), 'Enter')
    expect(api.saveTask).not.toHaveBeenCalled()
    expect(host.textContent).toContain('Enter a date like fri or 10/17.')
  })

  it('turns pasted lines into one confirmed batch', async () => {
    await mount()
    const input = field('New to-do')
    await act(async () => {
      const paste = new Event('paste', { bubbles: true, cancelable: true })
      Object.assign(paste, { clipboardData: { getData: () => '- Book the room\n- Order food\n\n3. Print signs' } })
      input.dispatchEvent(paste)
    })
    await flush()
    expect(document.body.textContent).toContain('Add 3 to-dos?')
    await click(button('Add 3 to-dos'))
    expect(api.saveTask.mock.calls.map(([input]) => input.title)).toEqual(['Book the room', 'Order food', 'Print signs'])
    expect(new Set(api.saveTask.mock.calls.map(([input]) => input.requestKey)).size).toBe(3)
  })

  it('stops a failed batch and retries only what is left', async () => {
    api.saveTask.mockImplementationOnce(async (input) => task({ id: 'a', title: input.title }))
      .mockRejectedValueOnce(new AppError('UNAVAILABLE', 'Couldn’t reach Brie.'))
    await mount()
    const input = field('New to-do')
    await act(async () => {
      const paste = new Event('paste', { bubbles: true, cancelable: true })
      Object.assign(paste, { clipboardData: { getData: () => 'One\nTwo\nThree' } })
      input.dispatchEvent(paste)
    })
    await flush()
    await click(button('Add 3 to-dos'))
    expect(host.textContent).toContain('Added 1 of 3. “Two” didn’t save')
    await click(button('Retry remaining (2)'))
    expect(api.saveTask.mock.calls.map(([call]) => call.title)).toEqual(['One', 'Two', 'Two', 'Three'])
  })
})

describe('Before after quick create', () => {
  it('puts focus in the add row of a just-created event', async () => {
    rows = []
    await mount('', { focus: 'before' })
    expect(document.activeElement).toBe(field('New to-do'))
  })
})

describe('Before rows', () => {
  it('pauses every editable field during a save and unlocks them after failure', async () => {
    let reject!: (error: Error) => void
    api.saveTask.mockImplementationOnce(() => new Promise((_resolve, fail) => { reject = fail }))
    await mount()
    await click(button('Notes'))
    const title = field('Title for Set up the welcome desk')
    await type(title, 'Changed title')
    await press(title, 'Enter')
    expect(title.disabled).toBe(true)
    expect(field('Date for Set up the welcome desk').disabled).toBe(true)
    expect(field<HTMLTextAreaElement>('Notes text for Set up the welcome desk').disabled).toBe(true)
    expect(field('People for Set up the welcome desk').closest('details')!.querySelector('fieldset')!.disabled).toBe(true)
    await act(async () => reject(new Error('Offline')))
    await flush()
    expect(title.disabled).toBe(false)
    expect(field('Date for Set up the welcome desk').disabled).toBe(false)
    expect(field<HTMLTextAreaElement>('Notes text for Set up the welcome desk').disabled).toBe(false)
    expect(field('People for Set up the welcome desk').closest('details')!.querySelector('fieldset')!.disabled).toBe(false)
    expect(title.value).toBe('Changed title')
    await click(button('Retry'))
    expect(field('Title for Changed title').disabled).toBe(false)
  })

  it('saves an edited row when focus leaves it', async () => {
    await mount()
    await type(field('Title for Set up the welcome desk'), 'Set up the check-in desk')
    await act(async () => { field('Title for Set up the welcome desk').dispatchEvent(new FocusEvent('focusout', { bubbles: true, relatedTarget: null })) })
    await flush()
    expect(api.saveTask).toHaveBeenCalledWith(expect.objectContaining({ taskId: 'desk', title: 'Set up the check-in desk', expectedVersion: 1, status: 'todo' }))
    expect(host.textContent).toContain('Saved')
  })

  it('saves a dated row again without retyping the date', async () => {
    rows = [task({ dueDate: '2026-10-19' })]
    await mount()
    expect(field('Date for Set up the welcome desk').value).toBe('Mon, Oct 19')
    const title = field('Title for Set up the welcome desk')
    await type(title, 'Set up the desk')
    await press(title, 'Enter')
    expect(api.saveTask).toHaveBeenCalledWith(expect.objectContaining({ title: 'Set up the desk', dueDate: '2026-10-19' }))
  })

  it('saves several people once the picker closes', async () => {
    await mount()
    await pick('People for Set up the welcome desk', 'Ana', 'Sam')
    expect(api.saveTask).toHaveBeenCalledTimes(1)
    expect(api.saveTask).toHaveBeenCalledWith(expect.objectContaining({ taskId: 'desk', personIds: ['ana', 'me'], title: 'Set up the welcome desk' }))
    expect(field('People for Set up the welcome desk').textContent).toBe('Ana, Sam')
  })

  it('keeps a former member until someone unchecks them', async () => {
    rows = [task({ assigneeMembershipId: 'gone', people: [{ id: 'gone', name: 'Lee', former: true }] })]
    await mount()
    expect(field('People for Set up the welcome desk').textContent).toBe('Lee (former member)')
    await pick('People for Set up the welcome desk', 'Lee (former member)')
    expect(api.saveTask).toHaveBeenCalledWith(expect.objectContaining({ personIds: [] }))
  })

  it('keeps typed text after a failed save and offers Retry', async () => {
    api.saveTask.mockRejectedValueOnce(new AppError('UNAVAILABLE', 'Couldn’t reach Brie.'))
    await mount()
    const title = field('Title for Set up the welcome desk')
    await type(title, 'Changed title')
    await press(title, 'Enter')
    expect(title.value).toBe('Changed title')
    expect(host.textContent).toContain('Couldn’t reach Brie.')
    await click(button('Retry'))
    expect(api.saveTask).toHaveBeenLastCalledWith(expect.objectContaining({ title: 'Changed title' }))
  })

  it('offers Reload latest when someone else saved first', async () => {
    api.saveTask.mockRejectedValueOnce(new AppError('CONFLICT', 'This task changed.'))
    await mount()
    const title = field('Title for Set up the welcome desk')
    await type(title, 'My version')
    await press(title, 'Enter')
    expect(host.textContent).toContain('Someone else changed this to-do. Your text is kept.')
    expect(title.value).toBe('My version')
    rows = [task({ title: 'Their version', version: 2 })]
    await click(button('Reload latest'))
    expect(field('Title for Their version').value).toBe('Their version')
  })

  it('reverts the row with Escape', async () => {
    await mount()
    const title = field('Title for Set up the welcome desk')
    await type(title, 'Oops')
    await press(title, 'Escape')
    expect(title.value).toBe('Set up the welcome desk')
  })

  it('follows the organizers\' order, and collapses done at the end', async () => {
    rows = [
      task({ id: 'u', title: 'Undated', position: 4 }),
      task({ id: 'd', title: 'Done', status: 'done', position: 1 }),
      task({ id: 'l', title: 'Later', dueDate: '2026-10-01', position: 2 }),
      task({ id: 'o', title: 'Overdue', dueDate: '2026-09-10', overdue: true, position: 5 }),
    ]
    await mount()
    expect(titles()).toEqual(['Later', 'Undated', 'Overdue', ''])
    expect(host.querySelector('.todo-done > summary')?.textContent).toBe('Done (1)')
  })

  it('moves a row with Alt+arrows and the menu, showing the new order right away', async () => {
    rows = [task({ id: 'a', title: 'Book the room' }), task({ id: 'b', title: 'Order food' }), task({ id: 'c', title: 'Print signs' })]
    api.reorderTasks.mockResolvedValue(undefined)
    await mount()
    await act(async () => { field('Title for Book the room').dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowDown', altKey: true, bubbles: true })) })
    await flush()
    expect(api.reorderTasks).toHaveBeenCalledWith('workspace', 'event', ['b', 'a'])
    expect(titles()).toEqual(['Order food', 'Book the room', 'Print signs', ''])
    await click(button('Move up'))
    expect(api.reorderTasks).toHaveBeenLastCalledWith('workspace', 'event', ['a', 'b'])
    expect(titles()).toEqual(['Book the room', 'Order food', 'Print signs', ''])
  })

  it('puts the order back when a move fails', async () => {
    rows = [task({ id: 'a', title: 'Book the room' }), task({ id: 'b', title: 'Order food' })]
    api.reorderTasks.mockRejectedValue(new AppError('CONFLICT', 'This list changed. Reload the latest version.'))
    await mount()
    await act(async () => { field('Move Order food').dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowUp', bubbles: true })) })
    await flush()
    expect(host.textContent).toContain('This list changed.')
    expect(titles()).toEqual(['Book the room', 'Order food', ''])
  })

  it('checks off in place with the row version', async () => {
    await mount()
    await click(field('Done: Set up the welcome desk'))
    expect(api.setTaskStatus).toHaveBeenCalledWith('workspace', 'desk', 'done', 1)
    expect(host.querySelector('.todo-done > summary')?.textContent).toBe('Done (1)')
  })

  it('removes with Undo', async () => {
    api.removeTask.mockResolvedValue(task({ removedAt: '2026-09-18T16:00:00Z', version: 2 }))
    await mount()
    await click(button('Remove'))
    expect(api.removeTask).toHaveBeenCalledWith('workspace', 'desk', 1)
    await click(button('Undo'))
    expect(api.restoreTask).toHaveBeenCalledWith('workspace', 'desk', 2)
  })
})

describe('Before for members and filters', () => {
  it('lets a member check off only their own to-dos and read full notes', async () => {
    state.role = 'member'
    rows = [task({ id: 'tape', title: 'Tape run', ...assigned('ana', 'me'), notes: 'Bring tape.\nAnd scissors.' }), task({ id: 'signs', title: 'Signs', ...assigned('ana') })]
    await mount()
    expect(host.querySelector('.todo-title-input')).toBeNull()
    expect(field('Done: Tape run').disabled).toBe(false)
    expect(field('Done: Signs').disabled).toBe(true)
    await click(button('Tape run'))
    expect(host.textContent).toContain('Bring tape.\nAnd scissors.')
  })

  it('keeps every row read-only on an archived event', async () => {
    state.archivedAt = '2026-09-01T00:00:00Z'
    rows = [task(assigned('me'))]
    await mount()
    expect(host.querySelector('.todo-title-input')).toBeNull()
    expect(field('Done: Set up the welcome desk').disabled).toBe(true)
    expect(field('New to-do')).toBeNull()
  })

  it('filters to Mine in the URL and offers Show everyone', async () => {
    await mount('?todos=mine')
    expect(host.textContent).toContain('Nothing assigned to you')
    await click(button('Show everyone'))
    expect(router.state.location.search).toBe('')
    expect(router.state.location.hash).toBe('#before')
    expect(titles()).toContain('Set up the welcome desk')
  })
})

describe('Sorting and filtering the list', () => {
  beforeEach(() => {
    rows = [
      task({ id: 'b', title: 'Book the room', dueDate: '2026-10-01', ...assigned('me') }),
      task({ id: 'p', title: 'print signs', notes: 'Use the lobby printer', ...assigned('ana') }),
      task({ id: 'o', title: 'Order food', dueDate: '2026-09-10', overdue: true }),
      task({ id: 'c', title: 'Confirm the DJ', dueDate: '2026-09-21', ...assigned('ana', 'me') }),
    ]
  })

  it('sorts by name, date, or person from the URL, and only drags in your order', async () => {
    await mount('?sort=name')
    expect(titles()).toEqual(['Book the room', 'Confirm the DJ', 'Order food', 'print signs', ''])
    expect(host.querySelector('.todo-drag')).toBeNull()
    await type(field<HTMLSelectElement>('Sort'), 'date')
    expect(router.state.location.search).toBe('?sort=date')
    expect(titles()).toEqual(['Order food', 'Confirm the DJ', 'Book the room', 'print signs', ''])
    await type(field<HTMLSelectElement>('Sort'), 'person')
    expect(titles()).toEqual(['print signs', 'Confirm the DJ', 'Book the room', 'Order food', ''])
    await type(field<HTMLSelectElement>('Sort'), 'order')
    expect(router.state.location.search).toBe('')
    expect(titles()).toEqual(['Book the room', 'print signs', 'Order food', 'Confirm the DJ', ''])
    expect(host.querySelector('.todo-drag')).not.toBeNull()
  })

  it('filters by due date and by words in the title, notes, or people', async () => {
    await mount('?due=week')
    expect(titles()).toEqual(['Confirm the DJ', ''])
    expect(host.textContent).toContain('Showing 1 of 4.')
    await type(field<HTMLSelectElement>('Due'), 'any')
    await type(field('Filter to-dos'), 'ana')
    expect(titles()).toEqual(['print signs', 'Confirm the DJ', ''])
    await type(field('Filter to-dos'), 'lobby')
    expect(titles()).toEqual(['print signs', ''])
    await type(field('Filter to-dos'), 'nothing like this')
    expect(host.textContent).toContain('No to-dos match')
    await click(button('Clear filters'))
    expect(field('Filter to-dos').value).toBe('')
    expect(titles()).toHaveLength(5)
  })
})

describe('Before on phones', () => {
  it('shows organizers read rows and edits in a full-screen sheet', async () => {
    vi.stubGlobal('matchMedia', (query: string) => ({ matches: query === '(max-width: 767px)', addEventListener() {}, removeEventListener() {} }))
    vi.stubGlobal('ResizeObserver', class { observe() {} unobserve() {} disconnect() {} })
    try {
      await mount()
      expect(host.querySelector('.todo-title-input')).toBeNull()
      expect(field('New to-do')).toBeNull()
      await click(button('Edit Set up the welcome desk'))
      const dialog = document.querySelector<HTMLElement>('[role="dialog"]')!
      expect(dialog.textContent).toContain('Edit to-do')
      const title = [...dialog.querySelectorAll('input')][0] as HTMLInputElement
      await type(title, 'Set up the check-in desk')
      await click([...dialog.querySelectorAll('button')].find((el) => el.textContent === 'Save')!)
      expect(api.saveTask).toHaveBeenCalledWith(expect.objectContaining({ taskId: 'desk', title: 'Set up the check-in desk', expectedVersion: 1 }))
      expect(document.querySelector('[role="dialog"]')).toBeNull()
    } finally {
      vi.unstubAllGlobals()
    }
  })
})

describe('sortTodos', () => {
  it('sorts by position, with done last', () => {
    const list = [task({ id: 'b', position: 2 }), task({ id: 'done', status: 'done', position: 0 }), task({ id: 'a', position: 1 })] as never[]
    expect(sortTodos(list).map((row: { id: string }) => row.id)).toEqual(['a', 'b', 'done'])
  })
})

describe('filterTodos', () => {
  it('reads Overdue, Next 7 days, and No date against today', () => {
    const list = [task({ id: 'late', dueDate: '2026-09-01', overdue: true }), task({ id: 'soon', dueDate: '2026-09-24' }), task({ id: 'far', dueDate: '2026-09-25' }), task({ id: 'none' })] as never[]
    const ids = (due: 'overdue' | 'week' | 'none') => filterTodos(list, { due, today: '2026-09-18' }).map((row: { id: string }) => row.id)
    expect(ids('overdue')).toEqual(['late'])
    expect(ids('week')).toEqual(['soon'])
    expect(ids('none')).toEqual(['none'])
  })
})
