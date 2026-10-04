import { execFileSync } from 'node:child_process'
import { randomBytes, randomUUID } from 'node:crypto'
import { mkdirSync } from 'node:fs'
import { createClient } from '@supabase/supabase-js'
import { expect, test, type Page } from '@playwright/test'
import { signIn } from './helpers/auth'

async function noOverflow(page: Page) {
  expect(await page.evaluate(() => Math.max(document.documentElement.scrollWidth, document.body.scrollWidth) - document.documentElement.clientWidth)).toBeLessThanOrEqual(0)
}

test('Team and event work support keyboard use at phone width and 200% zoom layout', async ({ page, browserName }) => {
  // macOS Safari uses Option-Tab to include buttons/links in keyboard navigation.
  const tabKey = browserName === 'webkit' && process.platform === 'darwin' ? 'Alt+Tab' : 'Tab'
  const status = JSON.parse(execFileSync('supabase', ['status', '-o', 'json'], { encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] }))
  expect(new URL(status.API_URL).hostname).toBe('127.0.0.1')
  const app = createClient(status.API_URL, status.ANON_KEY, { auth: { persistSession: false } })
  const email = `work-keyboard-${randomUUID()}@example.test`
  expect((await app.auth.signUp({ email, password: randomBytes(24).toString('hex') })).error).toBeNull()
  const workspace = await app.rpc('create_workspace', { p_name: 'Keyboard QA', p_timezone: 'America/New_York', p_display_name: 'Keyboard owner', p_request_key: randomUUID() })
  expect(workspace.error).toBeNull()
  const workspaceId = workspace.data.workspace.id
  const event = await app.rpc('create_event', { p_workspace_id: workspaceId, p_title: 'Keyboard rehearsal', p_description: '', p_location: '', p_starts_at: '2026-11-12T23:00:00Z', p_ends_at: '2026-11-13T01:00:00Z', p_timezone: 'America/New_York', p_lead_membership_id: null, p_request_key: randomUUID() })
  expect(event.error).toBeNull()
  const eventPath = `/app/w/${workspaceId}/events/${event.data.id}`
  await signIn(page, email, `/app/w/${workspaceId}/home`)
  mkdirSync('test-results/release-evidence', { recursive: true })

  for (const view of [{ name: 'phone', width: 375, height: 812 }, { name: 'zoom-layout', width: 720, height: 450 }, { name: 'desktop', width: 1440, height: 900 }]) {
    // A 1440×900 browser at 200% zoom has a 720×450 CSS layout viewport.
    // This verifies reflow and controls; it does not emulate OS magnification.
    await page.setViewportSize(view)
    await page.goto(`/app/w/${workspaceId}/home`)
    const menu = page.getByRole('button', { name: 'Menu', exact: true })
    if (view.width < 768) {
      await menu.focus()
      await page.keyboard.press('Enter')
    }
    const invite = page.getByRole('button', { name: 'Invite teammate' })
    await invite.focus()
    await page.keyboard.press('Enter')
    const dialog = page.getByRole('dialog', { name: 'Invite to Keyboard QA' })
    await expect(dialog.getByLabel('Email', { exact: true })).toBeFocused()
    for (let i = 0; i < 8; i++) {
      await page.keyboard.press(tabKey)
      expect(await dialog.evaluate((element) => element.contains(document.activeElement))).toBe(true)
    }
    await noOverflow(page)
    await page.keyboard.press('Escape')
    await expect(dialog).toBeHidden()
    await expect(view.width < 768 ? menu : invite).toBeFocused()

    await page.goto(`/app/w/${workspaceId}/settings?tab=team`)
    const address = `keyboard-invite-${randomUUID()}@example.test`
    await page.getByLabel('Email', { exact: true }).focus()
    if (browserName === 'webkit') await page.keyboard.insertText(address)
    else await page.keyboard.type(address)
    await page.keyboard.press(tabKey)
    await expect(page.getByLabel('Role', { exact: true })).toBeFocused()
    // Native-select type-ahead works with macOS popups in both browser engines.
    await page.keyboard.press('m')
    await expect(page.getByLabel('Role', { exact: true })).toHaveValue('member')
    await page.keyboard.press(tabKey)
    await expect(page.getByRole('button', { name: 'Send invite' })).toBeFocused()
    await page.keyboard.press('Enter')
    await expect(page.getByLabel('Invitation link')).toHaveValue(/\/app\/invite\//)
    await expect(page.locator('.app-team-row', { hasText: address })).toBeVisible()
    await noOverflow(page)
    await page.screenshot({ path: `test-results/release-evidence/team-${browserName}-${view.name}.png`, fullPage: true })

    await page.goto(eventPath)
    const edit = page.getByRole('button', { name: 'Edit details' })
    await edit.focus()
    await page.keyboard.press('Enter')
    const editor = page.getByRole('dialog', { name: 'Edit details' })
    await expect(editor.getByRole('button', { name: 'Close', exact: true })).toBeFocused()
    await page.keyboard.press(tabKey)
    await expect(editor.getByLabel('Title', { exact: true })).toBeFocused()
    await noOverflow(page)
    await page.keyboard.press('Escape')
    await expect(editor).toBeHidden()
    await expect(edit).toBeFocused()

    await page.goto(`${eventPath}/tasks`)
    const title = `Keyboard task ${view.name}`
    const add = view.width < 768
      ? page.getByRole('button', { name: 'Add to-do', exact: true })
      : page.getByLabel('New to-do', { exact: true })
    await add.focus()
    if (view.width < 768) {
      await page.keyboard.press('Enter')
      const taskEditor = page.getByRole('dialog', { name: 'Add to-do' })
      await expect(taskEditor.getByRole('button', { name: 'Close', exact: true })).toBeFocused()
      await page.keyboard.press(tabKey)
      await expect(taskEditor.getByLabel('To-do', { exact: true })).toBeFocused()
    }
    if (browserName === 'webkit') await page.keyboard.insertText(title)
    else await page.keyboard.type(title)
    await page.keyboard.press('Enter')
    await expect(page.getByRole('checkbox', { name: `Done: ${title}`, exact: true })).toBeVisible()
    await expect(add).toBeFocused()
    await noOverflow(page)
    await page.reload()
    await expect(page.getByRole('checkbox', { name: `Done: ${title}`, exact: true })).toBeVisible()
    if (view.width < 768) {
      const taskEdit = page.getByRole('button', { name: `Edit ${title}`, exact: true })
      await taskEdit.focus()
      await page.keyboard.press('Enter')
      await expect(page.getByRole('dialog', { name: 'Edit to-do' })).toBeVisible()
      await page.keyboard.press('Escape')
      await expect(page.getByRole('dialog', { name: 'Edit to-do' })).toBeHidden()
      await expect(taskEdit).toBeFocused()
      await page.keyboard.press('Enter')
      const taskEditor = page.getByRole('dialog', { name: 'Edit to-do' })
      // Focus must survive removal even when refreshing the list takes longer
      // than closing the sheet (as it can over a hosted connection).
      const taskList = '**/rest/v1/rpc/list_event_tasks'
      await page.route(taskList, async (route) => {
        await page.waitForTimeout(1000)
        await route.continue()
      })
      await taskEditor.getByRole('button', { name: 'Remove', exact: true }).focus()
      await page.keyboard.press('Enter')
      await expect(taskEditor).toBeHidden()
      await expect(taskEdit).toBeHidden()
      await expect(add).toBeFocused()
      await page.unroute(taskList)
      const undo = page.getByRole('button', { name: 'Undo', exact: true })
      await undo.focus()
      await page.keyboard.press('Enter')
      await expect(taskEdit).toBeVisible()
    }
    await page.screenshot({ path: `test-results/release-evidence/tasks-${browserName}-${view.name}.png`, fullPage: true })
  }
})
