// @vitest-environment jsdom
import { act, createElement } from 'react'
import { createRoot, type Root } from 'react-dom/client'
import { createMemoryRouter, RouterProvider } from 'react-router-dom'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { InvitePage } from '../../src/app/features/workspaces/InvitePage'

const api = vi.hoisted(() => ({ peekInvitation: vi.fn(), acceptInvitation: vi.fn(), declineInvitation: vi.fn() }))
vi.mock('../../src/app/data/api', () => api)
vi.mock('../../src/app/features/auth/SessionProvider', () => ({ useSession: () => ({ user: { email: 'sam@example.test' }, loading: false, signOut: vi.fn() }) }))

let host: HTMLDivElement
let root: Root
let router: ReturnType<typeof createMemoryRouter>
async function flush() { await act(async () => { await new Promise((resolve) => setTimeout(resolve, 20)) }) }
function button(text: string) { return [...host.querySelectorAll('button')].find((el) => el.textContent === text) }
async function click(text: string) { await act(async () => button(text)!.click()); await flush() }

beforeEach(async () => {
  Object.assign(globalThis, { IS_REACT_ACT_ENVIRONMENT: true })
  Object.values(api).forEach((fn) => fn.mockReset())
  api.peekInvitation.mockResolvedValue({ workspaceName: 'Tech club', role: 'member', emailMasked: 'sa***@example.test', expiresAt: '2026-10-12T00:00:00Z', alreadyMember: false, workspaceId: null })
  host = document.createElement('div'); document.body.append(host); root = createRoot(host)
  router = createMemoryRouter([
    { path: '/app/invite/:token', element: createElement(InvitePage) },
    { path: '/app', element: createElement('p', null, 'Workspaces') },
  ], { initialEntries: ['/app/invite/token-1'] })
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } })
  await act(async () => root.render(createElement(QueryClientProvider, { client }, createElement(RouterProvider, { router }))))
  await flush()
})
afterEach(async () => { await act(async () => root.unmount()); router.dispose(); host.remove() })

describe('declining an invitation', () => {
  it('records the decline and tells the person the owner will see it', async () => {
    api.declineInvitation.mockResolvedValue({ declined: true })
    await click('Decline')
    expect(api.declineInvitation).toHaveBeenCalledWith('token-1')
    expect(host.querySelector('h1')?.textContent).toBe('Invitation declined')
    expect(host.textContent).toContain('You won’t join Tech club. The owner will see that you declined.')
    await click('Your workspaces')
    expect(router.state.location.pathname).toBe('/app')
  })
  it('keeps the invitation open when declining fails', async () => {
    api.declineInvitation.mockRejectedValue(new Error('Sign in with the invited email to decline this invitation.'))
    await click('Decline')
    expect(host.querySelector('[role="alert"]')?.textContent).toBe('Sign in with the invited email to decline this invitation.')
    expect(button('Accept invitation')).toBeTruthy()
  })
})
