// @vitest-environment jsdom
import { act, createElement } from 'react'
import { createRoot, type Root } from 'react-dom/client'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { EventAttachments } from '../../src/app/features/events/EventAttachments'

const api = vi.hoisted(() => ({
  EVENT_FILE_MAX_BYTES: 25 * 1024 * 1024, addEventFile: vi.fn(), addEventLink: vi.fn(), listEventAttachments: vi.fn(),
  removeEventAttachment: vi.fn(), renameEventAttachment: vi.fn(), restoreEventAttachment: vi.fn(), signEventFiles: vi.fn(),
}))
vi.mock('../../src/app/data/api', () => api)

let items: Array<Record<string, unknown>> = []
const item = (overrides: Record<string, unknown> = {}) => ({
  id: 'shot', eventId: 'event', kind: 'file', title: 'image.png', url: null, storagePath: 'w/e/shot/image.png',
  contentType: 'image/png', sizeBytes: 2048, createdAt: '2026-09-18T16:00:00Z', createdByName: 'Sam', removedAt: null, version: 1, ...overrides,
})

let host: HTMLDivElement
let root: Root
let client: QueryClient
async function flush() { await act(async () => { await new Promise((resolve) => setTimeout(resolve, 20)) }) }
async function mount(role = 'owner', archivedAt: string | null = null) {
  const workspace = { id: 'workspace', role, membershipId: 'me' }
  const event = { id: 'event', title: 'Welcome night', archivedAt }
  await act(async () => root.render(createElement(QueryClientProvider, { client }, createElement(EventAttachments, { workspace, event } as never))))
  await flush()
}
const button = (text: string) => [...host.querySelectorAll('button')].find((el) => el.textContent === text)!
const nameField = () => host.querySelector<HTMLInputElement>('.event-file-rename')
async function type(element: HTMLInputElement, value: string) {
  await act(async () => {
    Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value')!.set!.call(element, value)
    element.dispatchEvent(new Event('input', { bubbles: true }))
  })
}
async function press(element: HTMLElement, key: string) {
  await act(async () => { element.dispatchEvent(new KeyboardEvent('keydown', { key, bubbles: true })) })
  await flush()
}

beforeEach(() => {
  Object.assign(globalThis, { IS_REACT_ACT_ENVIRONMENT: true })
  Object.values(api).forEach((fn) => typeof fn === 'function' && fn.mockReset())
  items = [item()]
  api.listEventAttachments.mockImplementation(async () => items)
  api.signEventFiles.mockResolvedValue({})
  api.renameEventAttachment.mockImplementation(async (_w, id, title, version) => {
    items = items.map((row) => (row.id === id ? { ...row, title, version: version + 1 } : row))
    return items.find((row) => row.id === id)
  })
  client = new QueryClient({ defaultOptions: { queries: { retry: false, gcTime: Infinity } } })
  host = document.createElement('div'); host.className = 'brie-app'; document.body.append(host); root = createRoot(host)
})
afterEach(async () => { await act(async () => root.unmount()); client.clear(); host.remove() })

describe('attachment request failures', () => {
  it.each([['member', null], ['owner', '2026-09-18T16:00:00Z']])('shows list loading and retryable errors to %s (archived: %s)', async (role, archivedAt) => {
    let fail!: (error: Error) => void
    api.listEventAttachments.mockImplementationOnce(() => new Promise((_resolve, reject) => { fail = reject }))
    await mount(role!, archivedAt)
    expect(host.textContent).toContain('Loading files and links…')
    await act(async () => fail(new Error('Files unavailable')))
    await flush()
    expect(host.textContent).toContain('Files unavailable')
    await act(async () => button('Retry').click())
    await flush()
    expect(host.textContent).toContain('image.png')
  })

  it('shows a retry for signing failure and restores the download link', async () => {
    api.signEventFiles.mockRejectedValueOnce(new Error('Signing unavailable'))
    await mount('member')
    expect(host.textContent).toContain('Couldn’t open attached files.')
    expect(host.querySelector('a.event-file-title')).toBeNull()
    api.signEventFiles.mockResolvedValue({ 'w/e/shot/image.png': 'https://example.test/signed-file' })
    await act(async () => button('Retry').click())
    await flush()
    expect(host.querySelector('a.event-file-title')?.getAttribute('href')).toBe('https://example.test/signed-file')
  })
})

describe('Renaming files and links', () => {
  it('renames from the row menu, selecting the name without its extension', async () => {
    await mount()
    await act(async () => button('Rename').click())
    const field = nameField()!
    expect(document.activeElement).toBe(field)
    expect([field.selectionStart, field.selectionEnd]).toEqual([0, 5])
    await type(field, 'Venue floor plan.png')
    await press(field, 'Enter')
    expect(api.renameEventAttachment).toHaveBeenCalledWith('workspace', 'shot', 'Venue floor plan.png', 1)
    expect(nameField()).toBeNull()
    expect(host.textContent).toContain('Venue floor plan.png')
  })

  it('keeps the old name on Escape', async () => {
    await mount()
    await act(async () => button('Rename').click())
    await type(nameField()!, 'Nope')
    await press(nameField()!, 'Escape')
    expect(api.renameEventAttachment).not.toHaveBeenCalled()
    expect(host.textContent).toContain('image.png')
  })

  it('opens a pasted file ready to rename', async () => {
    items = []
    api.addEventFile.mockImplementation(async () => {
      items = [item({ id: 'pasted' })]
      return items[0]
    })
    await mount()
    await act(async () => {
      const paste = new Event('paste', { bubbles: true, cancelable: true })
      Object.assign(paste, { clipboardData: { files: [new File(['x'], 'image.png', { type: 'image/png' })], getData: () => '' } })
      document.body.dispatchEvent(paste)
    })
    await flush()
    expect(api.addEventFile).toHaveBeenCalled()
    expect(nameField()?.value).toBe('image.png')
  })
})
