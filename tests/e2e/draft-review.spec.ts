import { execFileSync } from 'node:child_process'
import { randomBytes, randomUUID } from 'node:crypto'
import { createClient } from '@supabase/supabase-js'
import { Client } from '@modelcontextprotocol/sdk/client/index.js'
import { StreamableHTTPClientTransport } from '@modelcontextprotocol/sdk/client/streamableHttp.js'
import { expect, test } from '@playwright/test'
import { signIn } from './helpers/auth'

test('organizer reviews, edits and accepts an assistant proposal; members cannot review it', async ({ page, browser }) => {
  const status = JSON.parse(execFileSync('supabase', ['status', '-o', 'json'], { encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] }))
  // These fixtures deliberately stay on the local stack, including the mail-code login.
  expect(new URL(status.API_URL).hostname).toBe('127.0.0.1')
  const app = createClient(status.API_URL, status.ANON_KEY, { auth: { persistSession: false } })
  const email = `draft-review-${randomUUID()}@example.test`
  expect((await app.auth.signUp({ email, password: randomBytes(24).toString('hex') })).error).toBeNull()
  const rpc = async (name: string, args: Record<string, unknown>) => {
    const result = await app.rpc(name, args)
    expect(result.error, name).toBeNull()
    return result.data
  }
  const workspace = (await rpc('create_workspace', { p_name: 'Draft review QA', p_timezone: 'America/New_York', p_display_name: 'Draft organizer', p_request_key: randomUUID() })).workspace.id
  const cited: { id: string; title: string }[] = []
  for (const title of ['Spring founder dinner', 'Winter founder dinner']) {
    cited.push(await rpc('create_event', { p_workspace_id: workspace, p_title: title, p_description: '', p_location: '', p_starts_at: '2026-01-10T18:00:00Z', p_ends_at: '2026-01-10T20:00:00Z', p_timezone: 'America/New_York', p_lead_membership_id: null, p_request_key: randomUUID() }))
  }
  const key = await rpc('create_assistant_token', { p_workspace_id: workspace, p_label: 'Browser planning assistant', p_scope: 'read_draft', p_expires_in_days: 7 })
  const client = new Client({ name: 'browser-draft-test', version: '1' })
  try {
    await client.connect(new StreamableHTTPClientTransport(new URL(`${status.API_URL}/functions/v1/mcp`), { requestInit: { headers: { Authorization: `Bearer ${key.secret}` } } }))
    const proposal = await client.callTool({ name: 'create_event_plan_draft', arguments: {
      title: 'Founder dinner proposal', startsAt: '2026-11-12T19:00:00-05:00', endsAt: '2026-11-12T22:00:00-05:00', expectedAttendance: 40,
      todos: [{ title: 'Book caterer', notes: 'Vegetarian options', dueDaysBeforeEvent: 14 }, { title: 'Print name cards', dueDaysBeforeEvent: 2 }],
      schedule: [{ title: 'Doors', minutesFromStart: 0, durationMinutes: 30 }, { title: 'Lightning talks', minutesFromStart: 120, durationMinutes: 45 }],
      assumptions: ['40 guests expected', 'Venue availability needs checking'], citedEventIds: cited.map((event) => event.id), teamBriefing: 'Greet at the door.',
    } })
    expect(proposal.isError).not.toBe(true)
    const draftId = (proposal.structuredContent as { draftId: string }).draftId
    const path = `/app/w/${workspace}/drafts/${draftId}`
    const pending = await rpc('list_events', { p_workspace_id: workspace, p_filter: 'all', p_page: 1, p_query: '' })
    expect(pending.rows).toHaveLength(2)
    await signIn(page, email, path)
    await expect(page.getByRole('heading', { name: 'Assumptions to check' })).toBeVisible()
    for (const event of cited) await expect(page.getByRole('link', { name: event.title, exact: true })).toHaveAttribute('href', `/app/w/${workspace}/events/${event.id}`)
    await page.getByLabel('Title', { exact: true }).fill('Reviewed founder dinner')
    await page.getByLabel('Start date', { exact: true }).fill('2026-11-19')
    await expect(page.getByLabel('End date', { exact: true })).toHaveValue('2026-11-19')
    await page.getByRole('checkbox', { name: 'Keep to-do: Print name cards' }).uncheck()
    await page.getByRole('checkbox', { name: 'Keep schedule item: Lightning talks' }).uncheck()
    await expect(page.getByRole('heading', { name: 'To-dos (1 of 2 kept)', exact: true })).toBeVisible()
    await page.getByRole('button', { name: 'Create draft event', exact: true }).click()
    await expect(page).toHaveURL(/\/events\/[0-9a-f-]{36}$/)
    await expect(page.getByRole('heading', { name: 'Reviewed founder dinner', exact: true })).toBeVisible()
    const eventId = page.url().split('/').at(-1)
    const plan = await rpc('get_event_plan', { p_workspace_id: workspace, p_event_id: eventId })
    expect(plan.event.status).toBe('draft')
    expect(plan.event.localDate).toBe('2026-11-19')
    expect(plan.todos.map((todo: { title: string; dueDate: string; assigned: boolean }) => [todo.title, todo.dueDate, todo.assigned])).toEqual([['Book caterer', '2026-11-05', false]])
    expect(plan.schedule.map((item: { title: string; minutesFromStart: number }) => [item.title, item.minutesFromStart])).toEqual([['Doors', 0]])
    expect(plan.event.teamBriefing).toBe('Greet at the door.')
    await page.goto(path)
    await expect(page.getByRole('status')).toContainText('Accepted')
    await expect(page.getByRole('link', { name: 'Open the event' })).toHaveAttribute('href', `/app/w/${workspace}/events/${eventId}`)
    await expect(page.getByRole('button', { name: 'Create draft event', exact: true })).toHaveCount(0)
    for (const event of cited) await expect(page.getByRole('link', { name: event.title, exact: true })).toBeVisible()
    await page.goto(`/app/w/${workspace}/assistant`)
    await expect(page.getByRole('heading', { name: 'Recent assistant activity' })).toBeVisible()
    await expect(page.locator('.app-assistant-activity')).toContainText('Browser planning assistant')

    const memberEmail = `draft-member-${randomUUID()}@example.test`
    const member = createClient(status.API_URL, status.ANON_KEY, { auth: { persistSession: false } })
    expect((await member.auth.signUp({ email: memberEmail, password: randomBytes(24).toString('hex') })).error).toBeNull()
    const invitation = await rpc('create_invitation', { p_workspace_id: workspace, p_email: memberEmail, p_role: 'member' })
    expect((await member.rpc('accept_invitation', { p_token: invitation.token })).error).toBeNull()
    const phone = await browser.newContext({ viewport: { width: 375, height: 812 }, isMobile: true, hasTouch: true })
    try {
      const memberPage = await phone.newPage()
      await signIn(memberPage, memberEmail, path)
      await expect(memberPage.getByRole('heading', { name: 'This page isn’t available' })).toBeVisible()
      expect((await member.rpc('accept_event_plan_draft', { p_workspace_id: workspace, p_draft_id: draftId, p_changes: {}, p_expected_version: 1, p_request_key: randomUUID() })).error).toBeTruthy()
    } finally { await phone.close() }
  } finally {
    await client.close()
    await rpc('revoke_assistant_token', { p_workspace_id: workspace, p_token_id: key.id })
  }
})
