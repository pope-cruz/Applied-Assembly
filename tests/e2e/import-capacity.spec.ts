import { execFileSync } from 'node:child_process'
import { randomBytes, randomUUID } from 'node:crypto'
import { createClient } from '@supabase/supabase-js'
import { expect, test } from '@playwright/test'
import { signIn } from './helpers/auth'

test('5,000 fictional attendees preview, commit and repeat through the browser', async ({ page }) => {
  test.setTimeout(180_000)
  const status = JSON.parse(execFileSync('supabase', ['status', '-o', 'json'], { encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] }))
  expect(new URL(status.API_URL).hostname).toBe('127.0.0.1')
  const app = createClient(status.API_URL, status.ANON_KEY, { auth: { persistSession: false } })
  const email = `capacity-${randomUUID()}@example.test`
  expect((await app.auth.signUp({ email, password: randomBytes(24).toString('hex') })).error).toBeNull()
  const rpc = async (name: string, args: Record<string, unknown>) => {
    const result = await app.rpc(name, args)
    expect(result.error, name).toBeNull()
    return result.data
  }
  const workspace = (await rpc('create_workspace', { p_name: 'Capacity QA', p_timezone: 'UTC', p_display_name: 'Capacity organizer', p_request_key: randomUUID() })).workspace.id
  const event = await rpc('create_event', { p_workspace_id: workspace, p_title: 'Fictional capacity rehearsal', p_description: '', p_location: '', p_starts_at: '2026-11-12T18:00:00Z', p_ends_at: '2026-11-12T20:00:00Z', p_timezone: 'UTC', p_lead_membership_id: null, p_request_key: randomUUID() })
  const path = `/app/w/${workspace}/events/${event.id}/attendance/import`
  await signIn(page, email, path)
  const csv = ['Name,Email', ...Array.from({ length: 5000 }, (_, i) => `Fictional Guest ${i},guest-${i}@example.test`)].join('\n')
  for (const repeat of [false, true]) {
    await page.goto(path)
    await page.locator('input[type="file"]').setInputFiles({ name: 'fictional-5000.csv', mimeType: 'text/csv', buffer: Buffer.from(csv) })
    await expect(page.getByRole('heading', { name: 'Map columns' })).toBeVisible()
    const previewAt = Date.now()
    await page.getByRole('button', { name: 'Review', exact: true }).click()
    await expect(page.getByText(repeat ? '0 new · 5000 already recorded at this event' : '5000 new · 0 already recorded at this event')).toBeVisible({ timeout: 30_000 })
    const previewMs = Date.now() - previewAt
    const commitAt = Date.now()
    await page.getByRole('button', { name: 'Record attendance for 5000 people', exact: true }).click()
    await expect(page).toHaveURL(/\/attendance\/imports\//, { timeout: 30_000 })
    await expect(page.getByText(repeat ? /^0 attendees added ·/ : /^5000 attendees added ·/)).toBeVisible()
    const commitMs = Date.now() - commitAt
    console.log(`TIMING local browser 5000 rows (${repeat ? 'repeat' : 'new'}): preview=${previewMs}ms commit=${commitMs}ms`)
    expect((await rpc('get_event', { p_workspace_id: workspace, p_event_id: event.id })).attendanceCount).toBe(5000)
  }
})
