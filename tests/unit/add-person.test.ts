// @vitest-environment jsdom
import { act, createElement } from 'react'
import { createRoot, type Root } from 'react-dom/client'
import { createMemoryRouter, RouterProvider } from 'react-router-dom'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { AddPersonForm } from '../../src/app/features/attendance/AddPersonForm'

const api = vi.hoisted(() => ({
  prepareAttendanceImport: vi.fn(),
  commitAttendanceImport: vi.fn(),
  lookupImportReceipt: vi.fn(),
}))
vi.mock('../../src/app/data/api', () => api)

let host: HTMLDivElement
let root: Root
let client: QueryClient
let router: ReturnType<typeof createMemoryRouter>

function preview(outcome: 'new' | 'already_recorded' | 'invalid', name = 'Mira Okonkwo') {
  return {
    id: `preview-${outcome}`,
    eventId: 'event',
    expiresAt: '2026-11-07T00:00:00Z',
    attendanceVersion: 1,
    fileLabel: 'Added manually',
    fileHash: 'hash',
    existingReceiptId: null,
    counts: {
      newAttendance: outcome === 'new' ? 1 : 0,
      alreadyRecorded: outcome === 'already_recorded' ? 1 : 0,
      duplicates: 0,
      invalid: outcome === 'invalid' ? 1 : 0,
      blank: 0,
      accepted: outcome === 'invalid' ? 0 : 1,
    },
    rows: [
      {
        rowNumber: 1,
        name,
        email: 'mira@example.test',
        outcome,
        reason: outcome === 'invalid' ? 'This email is not valid.' : 'New attendance for this event.',
      },
    ],
  }
}

async function flush() {
  await act(async () => {
    await new Promise((resolve) => setTimeout(resolve, 20))
  })
}

async function mount() {
  router = createMemoryRouter(
    [{ path: '/', element: createElement(AddPersonForm, { workspaceId: 'workspace', eventId: 'event', onClose: () => undefined }) }],
    { initialEntries: ['/'] },
  )
  await act(async () => root.render(createElement(QueryClientProvider, { client }, createElement(RouterProvider, { router }))))
  await flush()
}

function input(label: string) {
  const id = [...host.querySelectorAll('label')].find((el) => el.textContent === label)!.htmlFor
  return host.querySelector<HTMLInputElement>(`[id="${id}"]`)!
}

async function type(label: string, value: string) {
  const element = input(label)
  await act(async () => {
    Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value')!.set!.call(element, value)
    element.dispatchEvent(new Event('input', { bubbles: true }))
  })
}

async function submit() {
  const button = [...host.querySelectorAll('button')].find((el) => el.textContent === 'Add as attended')!
  await act(async () => button.click())
  await flush()
}

beforeEach(() => {
  Object.assign(globalThis, { IS_REACT_ACT_ENVIRONMENT: true })
  Object.values(api).forEach((fn) => fn.mockReset())
  client = new QueryClient({ defaultOptions: { queries: { retry: false } } })
  host = document.createElement('div')
  host.className = 'brie-app'
  document.body.append(host)
  root = createRoot(host)
})

afterEach(async () => {
  await act(async () => root.unmount())
  client.clear()
  router?.dispose()
  host.remove()
  sessionStorage.clear()
})

describe('adding a person by hand', () => {
  it('records the email as the identity and the name to store, with its own receipt', async () => {
    api.prepareAttendanceImport.mockResolvedValue(preview('new'))
    api.commitAttendanceImport.mockResolvedValue({ id: 'batch-1' })
    await mount()
    await type('Email', '  Mira@Example.TEST ')
    await type('Name', ' Mira Okonkwo ')
    await submit()

    const sent = api.prepareAttendanceImport.mock.calls[0][0]
    expect(sent).toMatchObject({
      workspaceId: 'workspace',
      eventId: 'event',
      fileLabel: 'Added manually · mira@example.test',
      mapping: { source: 'manual' },
      rows: [{ rowNumber: 1, email: 'mira@example.test', name: 'Mira Okonkwo' }],
      blankCount: 0,
    })
    expect(sent.fileHash).toMatch(/^[0-9a-f]{64}$/)
    expect(api.commitAttendanceImport).toHaveBeenCalledWith('preview-new', false, expect.any(String))
    expect(host.textContent).toContain('Added Mira Okonkwo (mira@example.test).')
    expect(host.querySelector('a')?.getAttribute('href')).toBe('/app/w/workspace/events/event/attendance/imports/batch-1')
    expect(input('Email').value).toBe('')
  })

  it('gives each addition a different file hash so none is treated as a repeat', async () => {
    api.prepareAttendanceImport.mockResolvedValue(preview('new'))
    api.commitAttendanceImport.mockResolvedValue({ id: 'batch-1' })
    await mount()
    await type('Email', 'mira@example.test')
    await submit()
    await type('Email', 'mira@example.test')
    await submit()
    const [first, second] = api.prepareAttendanceImport.mock.calls.map((call) => call[0].fileHash)
    expect(first).not.toBe(second)
  })

  it('does not record anything for someone already recorded at the event', async () => {
    api.prepareAttendanceImport.mockResolvedValue(preview('already_recorded', 'Mira O.'))
    await mount()
    await type('Email', 'mira@example.test')
    await type('Name', 'Someone Else')
    await submit()
    expect(api.commitAttendanceImport).not.toHaveBeenCalled()
    expect(host.textContent).toContain('Mira O. (mira@example.test) is already recorded at this event.')
  })

  it('checks the email before calling the server', async () => {
    await mount()
    await type('Email', 'not-an-email')
    await submit()
    expect(api.prepareAttendanceImport).not.toHaveBeenCalled()
    expect(host.textContent).toContain('Enter a valid email address.')
  })

  it('shows the server’s reason when it rejects the email', async () => {
    api.prepareAttendanceImport.mockResolvedValue(preview('invalid'))
    await mount()
    await type('Email', 'mira@example.test')
    await submit()
    expect(api.commitAttendanceImport).not.toHaveBeenCalled()
    expect(host.textContent).toContain('This email is not valid.')
  })
})
