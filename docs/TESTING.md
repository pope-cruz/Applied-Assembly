# First complete test run

Use the local app at http://127.0.0.1:5199/app/sign-in and the local mailbox at http://127.0.0.1:54324. Local emails stay in Mailpit; they do not arrive in your real inbox. Start the existing stack using SETUP.md. Do not reset a database containing work you want to keep.

Allow about 30–45 minutes. Use fictional accounts `owner@example.test`, `organizer@example.test`, and `member@example.test`. Keep the owner in your normal browser and use separate browser profiles for teammates, so switching accounts does not interrupt the owner.

## 1. Sign in and start a workspace

1. Request a code for the owner. Open its latest email in Mailpit, then paste the six digits into Brie. Expect Create a workspace.
2. Before verifying another test account, try an incorrect code: expect an inline error, retained email, and an available retry. Resend becomes available after 60 seconds; use the newest code. Change email should clear the old code/error.
3. Create `Campus Events QA` with your display name and `America/New_York`. Expect a real empty Events list.
4. Reload. Expect to remain signed in and in the same workspace.

## 2. Plan an event

1. Create `Welcome night` with a future start/end in the selected time zone. Expect its overview; reload to confirm persistence.
2. Add `Set up welcome desk`, then add a run-of-show segment with instructions such as `Bring the sign-in sheet and markers`.
3. Try an end before the start. Expect validation without losing your draft.

## 3. Invite and exercise each role

1. In Settings → Team, create an Organizer invitation and a Member invitation for the two fictional addresses. Copy each link; invitations are shared manually.
2. Open the member link in its separate browser profile. Sign in using that exact invited address. Expect to return to the invitation and accept it.
3. Open an invitation while signed in to the wrong account. Use Sign in with another email; expect the invitation destination to be retained.
4. As owner, assign the task to the member. As member, open Tasks, find their assignment, mark Done, then reload. Expect the change to persist and the overview totals to update.
5. At 375px width, read the segment's full instructions. Expect no horizontal page scroll. Members should have no attendee details or workspace administration actions.
6. Accept the Organizer invitation. Confirm the organizer can edit event plans and attendance but cannot administer the workspace.

## 4. Import, overlap, and correct attendance

1. In Welcome night → Attendance, import `supabase/sample-attendance.csv`. Review mapping and every outcome before confirming. Expect the receipt and event count to agree.
2. Import `tests/fixtures/attendance-a.csv`, then `attendance-b.csv`. The files share Bo. Expect three distinct people across these two batches, not four (plus any distinct people from the sample import).
3. Revert batch A. Expect Ana to disappear from this event and Bo and Cy to remain. The reverted receipt stays visible.
4. Duplicate the event with new dates. Expect Draft, Todo tasks, no assignees/due dates, shifted schedule, and no attendance.
5. Import batch B into the second event. In workspace Attendance, expect Bo and Cy to each have two events; repeated evidence within one event counts only once.

## 5. Recovery and isolation

1. Open the same event editor in two tabs. Save different changes from both. Expect the second save to report a conflict instead of silently overwriting the first.
2. Archive the event. Expect it hidden from default lists and read-only. Restore it and confirm its plan remains.
3. Copy a task-page URL including filters, sign out, and open it. Expect sign-in, then the same task page and filters after verifying.
4. Create a second workspace using a separate account. Paste the first workspace's event URL there. Expect an unavailable state, never its data.
5. Remove the member from the first workspace. Their next request should be denied. Check the former assignment display.
6. Disconnect the network and reload /app. Expect a recoverable error, not a false Create workspace screen. Reconnect and retry.
7. Repeat the main task flow with keyboard only, at 375px, and at 200% zoom.

## Automated browser suites

The suites use Playwright and start the Vite dev server themselves (`playwright.config.ts`). Install browsers once with `npx playwright install chromium webkit`. Set the browser Supabase values as in SETUP.md. Use port 5199 for the full release suite: local Auth's `site_url` determines the assistant consent redirect. A separate dev-server port requires both `PORT` and `BRIE_BASE_URL`, a matching local Auth `site_url`, and a matching function `APP_ORIGIN`.

- `npm run test:e2e:public` runs without the database: landing and sign-in at all five DESIGN.md viewports, 200% zoom, reduced motion (the landing holds its finished mockups), landing calls to action and section links, keyboard switching of the assistant examples, keyboard-only sign-in, focus and contrast, and unauthenticated routing.
- `npm run test:e2e:release` automates sections 1–5 above, plus invitation recovery, ownership transfer, open-tab role changes, and paste/shared-person/shift/Home scheduling. It uses fresh fictional accounts (`brie-e2e-…@example.test`) so saved local work is never touched. It reads sign-in codes from Mailpit's API and skips itself locally when the stack is not running; CI fails instead of skipping. Each address can request one code per minute, so re-sign-in steps wait; a full run takes several minutes.
- The release project also runs `assistant-connect.spec.ts`, `draft-review.spec.ts`, `import-capacity.spec.ts`, and `work-accessibility.spec.ts`. Draft review drives the official MCP SDK, browser edit/drop/accept, due dates/citations/receipt/activity and mobile member denial. Capacity uploads a fictional 5,000-row file twice and measures click-to-rendered confirmation timing plus distinct attendance.
- `npm run test:e2e:webkit` repeats the 20-step collaboration demonstration and the Team/event accessibility check using Playwright WebKit, including mobile focus restoration, attachments and PDF download. This is automated WebKit coverage; still check PDF opening/sharing on a physical iPhone.
- `work-accessibility.spec.ts` verifies the Invite focus trap and return, Team invitation role/submit, event details keyboard navigation/return, and task creation/reload plus mobile task edit/return. It checks 375×812, 1440×900, and 720×450 CSS viewports. The last is the layout equivalent of a 1440×900 browser at 200% zoom, covering reflow rather than native browser zoom or OS magnification. On macOS WebKit it uses Option-Tab to include buttons/links; other environments use Tab.
- The draft tests need the local MCP function. Start it with `MCP_PUBLIC_URL=http://127.0.0.1:54321/functions/v1/mcp` and `APP_ORIGIN` matching the Vite origin in the function env file, then `supabase functions serve --env-file <file>`.
- CI installs Chromium/WebKit and runs the browser projects and MCP suite against a full local Supabase stack on each pull request and main-branch push. A dedicated recovery job runs `npm run test:recovery`. All four jobs passed for PR #30 at `b8db4de` in the [October 4 CI run](https://github.com/pope-cruz/brie/actions/runs/37226356647), including 18 public browser, 25 Chromium release, 21 WebKit release, and 11 MCP tests. The hosted runner uses isolated local Supabase stacks; production acceptance remains separate.
- Playwright reuses any server already listening on the configured port. With several worktrees, check `lsof -nP -iTCP:5199 -sTCP:LISTEN` first; otherwise the suite may test another worktree's code. The WebKit project does not need the assistant consent redirect, so `PORT=<free port> npm run test:e2e:webkit` avoids the collision.
- An earlier local WebKit failure, where workspace creation sat at “Working…” after 90 seconds, did not reproduce as a hang on October 4. The full local WebKit run in this worktree passed workspace creation and 15 tests. Test 14 then timed out. Its trace showed no stalled request; every action was uniformly slow, with single fills taking about 5 seconds. Release-demo tests slowed from seconds to minutes as owner, member and organizer WebKit pages accumulated, while the same tests stayed flat at 1–5 seconds in CI. The host had about 8 of 9 GB swap in use. Treat local WebKit timeouts under memory pressure as environmental, and use the CI run as the release signal.
- Failures leave traces and screenshots under `test-results/`. Open one with `npx playwright show-trace <trace.zip>`. Vite excludes `.context/`, `test-results/`, and `playwright-report/` from its watcher: trace HTML snapshots previously caused page reloads during browser actions.

## Assistant (MCP) suite

`npm run test:mcp` connects the official MCP TypeScript SDK client to the `mcp` Edge Function on the local stack. Run `supabase functions serve` alongside `supabase start` if Edge Functions aren't already served. The suite writes fictional rows through `docker exec` into the local database container (`supabase_db_brie`) with a fresh suffix per run, and creates keys through the app's own RPCs. It covers the tool list, every read tool, workspace isolation, unknown and revoked keys, the call log, and draft proposals. It also runs the roadmap scenario “Plan a 40-person founder dinner based on our last two dinners”: search, read both plans, propose a cited draft with assumptions, and accept it as an organizer. It skips locally when the function isn't reachable; CI fails instead.

## Next implementation priorities

1. Database permission tests cover invitation mismatch/expiry/replay/revocation, member task-only permissions, removed memberships, cross-workspace IDs, attendance privacy, overlapping imports, stale and expired previews, receipt recovery, and version conflicts (`supabase/tests/*.sql`, run in CI). `npm run test:reliability` additionally exercises genuinely overlapping sessions, mid-commit connection termination, late transaction failure, 5,000-row imports, and a disposable database restore. See [DATA_RELIABILITY.md](DATA_RELIABILITY.md) for measured evidence and limits.
2. Browser suites cover the multi-account demonstration, public viewports, invitation recovery, ownership transition, and targeted Team/event keyboard use at phone, desktop and 200% zoom-equivalent layout widths. Invite, event details, and mobile task panels now return focus to their opening control; removing a task returns to Add to-do when its edit button disappears.
3. Full local separate-instance recovery now passes, including restored owner/member Mailpit sign-in and separately restored Storage bytes; the dedicated CI recovery job also passed October 4. Hosted OAuth/security/draft/file verification also passes. Remaining external acceptance is tracked in [DEPLOYMENT.md](DEPLOYMENT.md#open-release-items). See the [October 4 PR verification](DEPLOYMENT.md#pr-verification--2026-10-04) and [October 2 production verification](DEPLOYMENT.md#production-verification--2026-10-02) for evidence and limits.

## Scheduling controls (shadcn)

- Open Run of show → Add segment. Start and end should match the event date and times in its zone, not today's date/current time. Pick a calendar date and verify it stays on that day after save/reload.
- Search city or timezone in Settings or the event form. Settings affect future events only. Changing an event's timezone preserves the entered clock times; existing segments keep their instants.
- For New York, March 8, 2026 at 02:30 is skipped and must be rejected. November 1, 2026 at 01:30 requires a first/second occurrence choice. Reopening an existing segment must preserve the saved occurrence.
- A segment before or after the event hours is grouped under Before the event / After the event, with no warning. Overlap warnings must be explicitly acknowledged. An unsuccessful save must never check the acknowledgment for you.
- On a phone, date and time controls stack and the calendar/editor remain within the screen. Escape closes a calendar first, then the editor; Cancel abandons the draft.

## Assistant OAuth

`supabase/tests/assistant_oauth.sql` covers one-workspace approval, identity binding, read-only enforcement, replacement of connections, token hook claims, refresh denial after revocation, member denial and the dedicated role's permissions. `tests/unit/connect-assistant.test.ts` covers sign-in returns, workspace selection, cancellation and failure states; `assistant-oauth.test.ts` covers discovery and JWT claim validation. `tests/mcp/oauth.test.ts` runs the actual native Supabase OAuth exchange and refresh with the official SDK's discovery and transport. Serve with the public endpoint configured as described in SETUP.md; unavailable local functions skip the integration tests, while CI fails.
