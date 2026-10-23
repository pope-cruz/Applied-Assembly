# Slice completion ledger

## Statistics, error reports, and deploy safety — 2026-10-23

Before real teams arrive, the operator can see how many sign up, get going, and come back, and hears about crashes.

- **Statistics.** `0072_operator_stats.sql` adds the operator-only `ops` schema: `weekly_stats`, `workspace_funnel` (activated = an event, a to-do and a teammate) and `workspace_retention`, counted per workspace, never per person. An hourly `ops.record_workspace_activity()` job keeps active days after later edits or deletes replace their timestamps. See [OPERATIONS.md](OPERATIONS.md#statistics).
- **Error reports and page views.** Optional Sentry and Vercel Web Analytics (`src/app/lib/telemetry.ts`). URLs lose query strings, fragments and invitation tokens; no emails, IPs or replays. Unexpected database errors are reported with code and message only. The `mcp` function now logs requests it couldn't complete.
- **Error screen.** A crash shows “Something went wrong” with Reload, instead of React Router's developer screen.
- **Deploys.** Missing `/assets/` files now return 404 instead of the app's HTML. A tab open across a deploy reloads once onto the new build, then shows “Applied Assembly was updated” rather than looping.
- **Landing weight.** `/app` pages load as their own chunk, so the landing no longer downloads the app: its entry script fell from 311 kB to 104 kB gzipped.
- **Headers.** `vercel.json` sets a Content Security Policy, `frame-ancestors 'none'`, `X-Frame-Options: DENY`, `nosniff`, a referrer policy and a permissions policy.

Verification: lint (9 warnings, down from 13), build, 376 unit tests (13 new), and all 20 public browser tests. A production build served with `vercel.json`'s rules passed 11 Chromium checks: landing and sign-in with no CSP violations, no app chunk on the landing, one reload then the update screen after a chunk disappears, the error screen without a reload after a chunk throws, and a framed approval page refused. A build with a Sentry DSN sent a scrubbed report (no invitation token or search text) with no CSP violations. All 72 migrations replayed on a local Postgres 16 with stubbed Auth, and `supabase/tests/operator_stats.sql` passed 15 of 15 through a minimal pgTAP stand-in; the full Supabase database suite was not run. Not verified: the hosted Sentry project, enabling Web Analytics, source map upload, and the hourly job.

## Roadmap reset — 2026-10-14

The attendance, venue, and assistant sequence is complete as product work. What ships is the event loop: Before, Day of, and After as attendance; Home as open to-dos; duplicate and assistant drafts of the plan. The workspace does not record what an event produced, or who the community would ask again.

The current roadmap is the community record in [POST_MVP_ROADMAP.md](POST_MVP_ROADMAP.md#current-roadmap-the-community-record-2026-10-14): outcomes on the event, then one bench for mentors, speakers, and sponsors, then drafts that start from that record. Co-hosting is parked. The landing Next section still shows four Exploring cards and was not changed. Docs only: `PRODUCT.md`, `README.md`, `MVP.md`, `docs/POST_MVP_ROADMAP.md`, and `docs/AUTONOMOUS_PLAN_MCP.md`.

## App name: Applied Assembly — 2026-10-10

The app at `/app` now shows the Applied Assembly wordmark and mark in place of “brie” (sidebar, sign-in, invitation, new workspace, assistant connection), and its copy, the sign-in and invitation emails, the MCP display title, server instructions and errors, and the suggested `claude mcp add` alias say Applied Assembly. Copy that made the product the actor now says “we.” Storage keys, CSS classes, `brie.*` schema versions, and the MCP machine name (`brie`) are unchanged. The magic-link template and `config.toml` subjects change only once redeployed to hosted Auth; the Edge Functions change on their next deploy. Verified: typecheck, lint, 363 unit tests; the MCP integration suite needs a live stack and was not run.

## Landing page: Applied Assembly — 2026-10-09

The landing at `/` is rebranded as Applied Assembly, “The infrastructure for technical communities,” for university tech clubs, hackathon teams, dev and AI meetups, and developer relations. Same layout and mockups, new look: graphite on warm paper with one signal orange, mono section labels (01 Plan and run, 02 Remember, 03 Connect, 04 Next), a four-block mark and favicon, and a photo of a packed community event, supplied by the maintainer, dithered in orange under a schematic grid in the hero and closing, in place of the vineyard photo, which is deleted; see LICENSING.md. Assistant examples are now a hack night, an ML workshop, an AI demo night, and a sponsor dinner. A new “What we’re assembling next” section lists four directions (sponsors, projects and judging, mentors and speakers, co-hosting), each marked Exploring and introduced as not built. The app at `/app` still says Brie. Verified: lint, build, 363 unit tests, and the eight public landing browser tests at five viewports.

## Landing page redesign — 2026-10-05

The landing at `/` now shows the product instead of describing it. A floating nav and “Start free” go to sign-in; the waitlist button, which linked to a missing `#waitlist`, and “Brie is coming soon” are gone. Sections: hero with an animated event page in the dithered vineyard frame and a phone view; a strip of event types; five feature cards (keyboard entry, the day-of calendar, phone now/next, the PDF, venue request to-dos); attendance history; four assistant examples that type a request, show the MCP tool steps, and land a cited draft; and a closing call to action. Mockups are drawings in code (`src/components/mockups/`) with fictional data, not screenshots. Animation uses `motion`, runs only on screen, and holds the finished frame under reduced motion. [PRODUCT.md](../PRODUCT.md#surface-boundary) records the new landing rules.

Verification: typecheck, lint (no new warnings), 345 unit tests, production build, and all 20 public browser tests (3 new: calls to action and section links, keyboard switching of the assistant examples, and finished mockups under reduced motion). Desktop and 375px renders were inspected, with no horizontal overflow at any test viewport.

## Venues folded into the event — 2026-10-04

The Venues tab and its list, compare, booking tracker, and request preparation screens are gone; venues now live on the event. Picking a venue that needs notice adds a “Request <venue>” to-do dated from its lead time and assigned to the event lead, which then shows on Home like any other to-do. The event shows what the team knows about the room and warns about capacity, overlapping events, and missed request dates. The run-of-show PDF carries the venue's address and day-of notes. `0067_venue_request_todos.sql` adds `tasks.request_venue_id` and the triggers that keep the request in step with the event and venue; Duplicate event now keeps an active venue. Old `/venues` and `/venues/compare` links go to Events. See [the roadmap](POST_MVP_ROADMAP.md#3-add-a-workspace-venue-directory-and-booking-tracker) for the rules.

Verification: 13 new database checks (`supabase/tests/venue_request_todos.sql`), updated venue and PDF unit tests, the MCP founder-dinner scenario (now expecting the venue request to-do), and a local browser pass.

## PR verification — 2026-10-04

[PR #30](https://github.com/pope-cruz/brie/pull/30) at `b8db4de` passes all four [CI jobs](https://github.com/pope-cruz/brie/actions/runs/37226356647), including database/reliability checks, 18 public browser tests, 25 Chromium release tests, 21 WebKit release tests, 11 MCP tests, and separate-instance Auth/Storage recovery. Refreshed local lint, all 340 unit tests, and the production build also pass, with existing lint/build warnings. See [DEPLOYMENT.md](DEPLOYMENT.md#pr-verification--2026-10-04) for scope and [open release items](DEPLOYMENT.md#open-release-items) for remaining external acceptance. Production deployment of these changes remains unverified.

## Production verification — 2026-10-02

Production at [brie.pope.dev](https://brie.pope.dev) is verified against `main` (`e573372`), with migrations through `0065`, the hosted OAuth hook, PKCE, dedicated role claims, read-only draft denial, refresh/revocation, and direct Data API/private Storage isolation. A fictional production draft passed browser edit/drop/accept, relative due dates, citations, receipt and activity checks. Hosted invitation acceptance and 375px member attachment access/isolation passed. All generated hosted fixtures were removed; existing events and pending proposals were left intact.

The operator enabled the daily `brie-daily-import-cleanup` cron at 03:15 UTC. Full local recovery now passes on separate Supabase instances with actual restored-user Mailpit sign-in and separately restored file bytes. Added repeatable browser draft/5,000-row checks, WebKit coverage, and recovery CI. Follow-up keyboard checks found and fixed focus return from Invite, event details, and phone task panels, including the Safari mobile-menu opener. These repository changes are committed in PR #30 and pass hosted CI; their production deployment remains unverified.

Remaining external checks are tracked in [DEPLOYMENT.md](DEPLOYMENT.md#open-release-items): real inbox code/invitation delivery, physical iPhone PDF behavior, hosted staging capacity, durable off-host database/Storage backups, maintainer license, and production deployment of PR #30. Evidence and limits are in [DEPLOYMENT.md](DEPLOYMENT.md#production-verification--2026-10-02), [DATA_RELIABILITY.md](DATA_RELIABILITY.md), and [LICENSING.md](LICENSING.md). Historical entries below retain their original scope and counts.

## Event files and links — 2026-10-02

Organizers can attach files and links to an event, so partnership docs, slides, orders, and receipts no longer go in the team briefing. **Files & links** sits under the event header:
- **Upload files** or drop files anywhere on the event page. Pasting a file or an http(s) link outside a text field also attaches it.
- **Add link** takes a URL and an optional name. Figma links are named from their file name, and Google, Canva, Notion, and Dropbox links show where they point.
- Everyone in the workspace sees and opens them. Files open through signed links that last an hour; the bucket is private. Owners and organizers remove items (with Undo) and restore them from **Removed files and links**. Archived events are read-only.

Storage: files live in the private `event-files` bucket at `<workspace>/<event>/<attachment id>/<name>`, 25 MB each, up to 100 items per event. `0064_event_attachments.sql` adds the `event_attachments` table; the `list_`, `add_`, `remove_`, and `restore_event_attachment` RPCs; and `event_file_access`, which the bucket's read and upload policies call. An add records size and type from the stored object, never from the browser. The client chooses the id, so a retried add changes nothing. The reliability harness now copies the `storage` schema into its scratch database alongside `auth`.

Verification: 22 new database checks, 4 new unit tests, and a release-suite step (upload, drop, link naming, member opens the file, remove and undo). The full database, reliability, unit, and browser suites pass.

Not included: copying attachments on Duplicate, assistant (MCP) access to them, previews, and permanent deletion of removed files.

## Assistant acceptance and wrap-up — 2026-09-30

Roadmap step 4 is complete in the repository. `tests/mcp/founder-dinner.test.ts` scripts the roadmap scenario “Plan a 40-person founder dinner based on our last two dinners” with the official MCP SDK client and a draft key:
- The assistant finds the last two dinners (skipping an older dinner, an unrelated event, and another workspace's dinner) and reads both plans (38 and 31 confirmed; no guest data).
- It proposes a draft that cites both dinners, states its assumptions (headcount against past attendance, copied run of show, venue not booked), merges their to-dos, and picks the venue that fits 40.
- Nothing appears in the workspace until an organizer accepts. Members and other workspaces are denied.
- Accepting creates a Draft event with unassigned to-dos (due dates counted from the new day), the run of show, the briefing, and the venue. The audit entry cites both dinners, and the call log shows exactly search, plan, plan, draft.

`supabase/tests/assistant_surface.sql` calls every assistant tool with another workspace's event and venue IDs and confirms each stays inside the key's own workspace. It also confirms that demoting the key's creator to member removes every tool.

Verification:
- 319 app tests, lint, build, and `deno check` pass.
- 455 database checks pass (12 new), and all 71 reliability assertions pass.
- 10 MCP integration tests pass (1 new scenario).

**Historical maintainer actions recorded on 2026-09-30**, now superseded by the [October 2 production observations](DEPLOYMENT.md#production-verification--2026-10-02):

1. Back up production and push migrations `0026`–`0063`; the hosted project stopped at `0025` on 2026-09-30.
2. Deploy the `mcp` function with `--no-verify-jwt`.
3. Optionally set `APP_ORIGIN` on the function.
4. Deploy the matching frontend.

None of these were performed during that implementation session. The frontend and MCP read/draft flow were subsequently observed in production; inspect current linked migration history before treating the old list as pending work.

## Draft event plans — 2026-09-30

An assistant key with **Read and propose drafts** access can call the MCP tool `create_event_plan_draft`. A proposal holds event details, to-dos with due dates relative to the event day, a run of show given as minutes from the start, a team briefing, an optional venue, **at least one assumption**, and the past events it was based on. Proposals are validated (cited events and venues must belong to the same workspace, and assignees are ignored) and saved as pending drafts that change nothing else (`0063_event_plan_drafts.sql`).

Owners and organizers review drafts on a new **Drafts** page. The review shows the assumptions to check, links to the cited events, and where each item lands. The reviewer can change the title and times or drop items. **Create draft event** creates a Draft-status event with unassigned to-dos, the schedule, the briefing, and the venue link (no booking) in one idempotent, version-checked, audited transaction. Discarding keeps the record. Members cannot see drafts.

Verification:
- 319 app tests pass (14 new: draft helpers and pages, plus the draft tool in the protocol), plus lint and production build. The reliability harness passes (70 assertions).
- 443 database checks pass (35 new): scope enforcement, required assumptions, cross-workspace citations and venues, unreadable times, limits, assignee details not stored, member and cross-workspace denial, a rejected accept leaving nothing behind, accept with changes (due dates, offsets, venue, no assignees), idempotent retry, double-accept conflict, audit, and discard.
- 9 MCP integration tests pass with the official SDK client, including proposing a draft and the tool being hidden from read-only keys.
- End to end in the local browser: I created a draft key in the app, proposed a draft through the real MCP endpoint, reviewed it, dropped one to-do, and accepted it. The database showed the Draft event with 3 unassigned to-dos, 4 schedule items, the briefing, the linked venue, and the audit entry. Checked at desktop width and 375px.

## Read-only MCP server — 2026-09-30

Added `supabase/functions/mcp`, Brie's MCP server for assistants. With a key from the Assistant access page, an assistant such as Claude Code can read workspace details, list and search events, read an event plan (`brie.event-plan/1`), and list or read venues. It can't write anything. The server uses the stateless subset of MCP Streamable HTTP, implemented in a dependency-free `protocol.ts`. Every request is authorized by the database through the service-role-only `assistant_check`/`assistant_call`, so a revoked key stops a connected assistant on its next request. `config.toml` turns off the gateway JWT check for this function. DEPLOYMENT.md lists the maintainer steps for production (`supabase functions deploy mcp --no-verify-jwt`). They were not run.

Verification: 305 app tests (18 new protocol tests), lint, production build, and a Deno type check of the function pass. `npm run test:mcp` passes 7 integration tests that connect the official MCP TypeScript SDK client (`@modelcontextprotocol/sdk` 1.31.0, a new dev dependency) to the function served locally. They cover initialization, the tool list, every read tool, workspace isolation, rejection of an unknown key, revocation during a session, and the call log. CI now serves the function and runs that suite. Database checks are unchanged at 408.

## Assistant access keys — 2026-09-30

Owners and organizers can create read-only assistant keys on a new **Assistant access** page. The page shows each key once, along with a ready-to-paste Claude Code command. It lists keys with their creator, status, last use, and expiry, supports revocation, and shows recent assistant activity. Keys are stored as hashes. Each key acts with its creator's current role, so removal, demotion to member, expiry, or revocation stops it immediately. `0062_assistant_access.sql` also adds the service-role-only `assistant_check` and `assistant_call`. `assistant_call` runs one read tool (workspace, event list and search, event plan, venue list and detail) through the app's own builders and logs every call, including failures. The MCP server that calls these arrives in the next slice.

Verification: 287 app tests (6 new), 408 database checks (37 new: key lifecycle, owner/organizer/member limits, secret and hash never listed, cross-workspace denial, malformed IDs, unknown tools, bounded call-log arguments, and denial after demotion, removal, expiry, or revocation), lint, and production build pass. In the local browser, a key was created, shown once, and listed. Calling it through local PostgREST worked with the service-role key and returned `permission denied` with the anon key. The call then appeared in the activity list.

## Planning read contract — 2026-09-30

Added `brie.event-plan/1` and `brie.event-search/1`, versioned JSON documents for reading an event's plan and finding past or upcoming events (`0061_planning_contract.sql`, `src/app/data/planningContract.ts`). They carry the event, venue, booking summary, to-dos, run of show, and attendance totals, but no attendee or member names or emails. First-time and repeat counts are owner/organizer-only. Internal builders take the reader's role so the upcoming assistant server returns the same documents. This is the first slice of roadmap step 4; no app screen uses it yet.

Verification: 281 app tests (5 new), 371 database checks (25 new: role matrix, archived history, cross-workspace denial, search windows and limits, no email or attendee name in a plan), lint, and production build pass. Fixtures were captured from the real RPCs, not written by hand.

## Venue comparison — 2026-09-30

The venue list now filters by text, type, and minimum capacity, sorts by name, capacity, or recent use, and shows each venue's past events and largest confirmed attendance. Two to four venues can be compared detail by detail (a table on desktop, one section per detail on phones). From an event, **Find a venue** checks each venue against the expected headcount, its lead time (request-by date), and other events linked to it at the same time; venues that need checking stay listed with the reason, and organizers can link one directly. `0060_venue_comparison.sql` adds the read-only `compare_venues` RPC. This completes roadmap step 3.

Verification: 276 app tests (18 new), 346 database checks (14 new), lint, and production build pass. In the local browser, the list, event fit, linking, and comparison were checked at desktop width and 375px with no horizontal scroll or console errors, using a fictional workspace `Venue QA Sep 30`. The local database was dumped to the session scratchpad and rebuilt from migrations because `0042` and `0050` had been applied by hand without migration records; its fictional data was restored. No production migration or deployment was performed.

## Venue request preparation — 2026-09-30

Added a manual NYU room request checklist, an editable and copyable outside-venue email draft, and dated booking entries for replies, quotes, holds, and confirmations. Drafts and notes stay in Brie; no email is sent and no external booking API is called.

## Venue booking tracker — 2026-09-30

Added configurable venue booking steps and per-event bookings with dated status changes, lead-time-based deadlines, archive/restore, and role-checked audit entries. The event page shows the current booking status and next deadline.

## Venue directory — 2026-09-30

Added workspace-scoped venues with versioned edits, archive/restore, role-checked RPCs, and audit entries. Events can link a venue independently of their free-text location; venue details list past linked events. Database tests cover cross-workspace isolation and member write denial.

## Workspace attendance CSV — 2026-09-30

Owners and organizers can choose from seven attendance fields and download one CSV using keyset pages of up to 1,000 people. The download applies the People page's attendance filters, escapes spreadsheet formulas, and records one audit entry with the selected fields and filters. No extra contact fields or sync were added.

## Person attendance sources — 2026-09-30

The person page now identifies the file, row, import date, importer, and receipt for every contribution, including reverted sources. Confirmed attendance totals still count only events with an active source. Database tests cover overlapping and fully reverted sources plus role isolation.

## Attendance history groups — 2026-09-30

Added owner/organizer first-time and repeat counts per event and event-based People filters. Both derive from active distinct attendee/event contributions, including archived events, so reversion changes the results. Database tests cover overlapping batches, reversion, person-detail agreement, and role isolation.

Post-MVP attendance, venue, and MCP priorities are in [POST_MVP_ROADMAP.md](POST_MVP_ROADMAP.md). The first post-MVP slice adds an organizer-only event attendance CSV export with active source references (`0026_export_event_attendance.sql`). The existing import still treats every valid row as attended, so the import screen now warns against uploading mixed RSVP/no-show lists. Mixed attendance import is split into six PRs in that roadmap. PR 1 has landed fixtures and pending tests only (`tests/fixtures/mixed-attendance-luma.csv`, `tests/fixtures/mixed-attendance-google-form.csv`, `tests/unit/mixed-attendance.test.ts`, `supabase/tests/attendance_mixed.sql`); it does not change import behavior. PR 2 adds the database model only (`0027_mixed_attendance_statuses.sql`): staged preview rows with separate RSVP and attendance statuses, an explicit organizer status map, unresolved rows for missing email, and contributions only from `attended` rows through the new `prepare_mixed_attendance_import` RPC. PR 3 (`0028_mixed_attendance_context.sql`) adds RSVP, check-in/attendance, timestamp, phone, and affiliation mapping with sample source values. When an attendance column is chosen, the import screen uses `prepare_mixed_attendance_import` and counts only values the organizer marks Attended; a file with no status columns can still be recorded as “everyone in this file attended” through the original RPC. PR 4 (`0029_mixed_attendance_preview_groups.sql`) groups the review into will count, won’t count, can’t be matched (no or invalid email), and duplicates; only will-count rows are recorded, and the mixed-list warning is gone. PR 5 (`0030_mixed_attendance_repeat_imports.sql`) shows a repeat import’s additions and differences from what is recorded (a different name, or a no-show for someone already recorded as attended) without applying them; attendance is never counted twice. It adds rollback checks for a late commit failure and release browser step 19. PR 6 (`0031_mixed_attendance_kept_rows.sql`) lets an organizer opt in, per mixed import, to keep every original row and header for 180 days; owners and organizers can download or delete them from the receipt, reverting deletes them, and the operator purges expired rows and handles per-email erasure. It also fixes the attendance CSV export writing a lone `'` for blank cells. Verification on 2026-09-26: 218 app tests, 135 database checks, 18 release browser steps, lint, and production build passed. Database migration 0026 was applied to the local development stack; it was not deployed to production.

| Slice | State | Notes |
| --- | --- | --- |
| 01 Sign-in and workspace | Local browser + hosted sign-in verified | Workspace creation/reload; hosted inbox delivery remains |
| 02 Invite and switch | Local browser + hosted invitation acceptance verified | Mismatch/replay/revocation and isolated workspaces; real invitation email delivery remains |
| 03 Create event | Local browser verified | Validation, creation and reload; hosted draft acceptance creates a real event |
| 04 Edit / archive / restore | Local browser + database verified | Version conflicts, audit entries and archive/restore |
| 05 Assign and complete tasks | Local desktop/phone browser verified | Assignment, member completion and persisted status |
| 06 Workspace tasks and recover | Local browser + database verified | Task recovery, removed-member attribution and recoverable backend failure |
| 07 Run of show | Local + CI Chromium/WebKit browser verified | Shared people, shifts, Home schedule and PDF downloads; October 4 CI passes; physical iPhone PDF check remains |
| 08 CSV preview | Local browser + capacity verified | Mixed-status mapping and 5,000-row previews; hosted capacity remains |
| 09 Commit attendance | Local browser + reliability verified | Idempotent receipts, repeated 5,000-row imports and transaction rollback |
| 10 Revert import | Local browser + reliability verified | Overlapping evidence, reversion, CSV and restored reverted receipts |
| 11 Attendance history | Local browser + database verified | Distinct event history, person queries and member privacy |
| 12 Duplicate event | Local browser + database verified | Clean Draft, reset assignments and shifted schedule |
| 13 Workspace admin | Local browser + database verified | Settings, ownership transfer and role changes across open sessions |
| 14 Release hardening | External acceptance remains | Hosted auth/security/drafts/files and local + CI separate-instance recovery pass; real inbox delivery, physical-device PDF, hosted capacity, durable backup policy and license/assets remain |

## Verification on 2026-09-12

- 34 unit/component tests pass, including sign-in cooldown, code validation, expired-code feedback, duplicate submissions, and safe return destinations.
- 18 local database checks pass: eight schema smoke checks plus ten real workspace creation, retry, validation, direct-write denial, cross-account isolation, and anonymous-access checks. Database tests roll back their fixtures.
- Production build and lint pass with existing Fast Refresh and bundle-size warnings.
- Live local email OTP, workspace creation, empty Events, sign-out, and signed-out task-link/filter preservation verified in a browser. Desktop and 375px code-entry views inspected without browser errors; mobile Events has no horizontal overflow. Fixed primary link-button text contrast discovered during inspection. A fictional `Brie QA workspace` remains in the local database under `brie-check-20260912@example.test`.
- Sign-in improvements: resend countdown, paste support and focus, actionable errors, safe deep-link return, invitation account switching, cache clearing across auth changes, failed-session retry, and workspace-load error recovery.

Full MVP release acceptance is still pending. The prior “Done” labels overstated verification: table-existence checks are not authorization coverage. See [TESTING.md](TESTING.md) for the initial manual flow, expected results, and remaining release priorities. No migrations were added in this hardening pass; redirect configuration was updated.

## shadcn scheduling and timezone follow-up

- Installed official shadcn Button, Calendar, Popover, Command, Input, Select, Sheet, Checkbox, and Dialog sources. Application actions now use the shadcn button through the existing wrapper. Component tokens/portals stay scoped to Brie; public landing styles are unchanged apart from importing the scoped token file.
- Event create/edit/duplicate and schedule forms share a calendar/time field. Workspace creation/settings and event forms use a searchable timezone picker. Schedule editing uses an accessible Sheet.
- New segments default to the event's local date/start/end. DST choices preserve saved offsets; half-hour transitions and ranges crossing a clock change are handled. Warning acknowledgment is explicit, with an advance warning for times outside the event.
- Verification: 46 tests pass; build and lint pass with Fast Refresh and bundle-size warnings. Browser checked actual Clubfest page, new segment defaults, calendar date selection, timezone search/selection, and 375px layout. No saved user event, segment, or settings data changed in browser verification.
- Ran `npx shadcn@latest mcp init --client codex` and added the suggested MCP entry to Codex's config. Restart Codex to load it. Installed source components work immediately without that restart.

## Edit entry and date entry follow-up

- Edit event is available from the shared event header on every tab and from the event list (desktop and mobile).
- "Ends on the same day" keeps the end date on the typed start date. Changing the start time moves the end time by the same duration, unless that would cross midnight; an end at or before the start suggests unchecking same day.
- Fixed task lists failing once an event had tasks (`0014_task_list_records.sql`): sorting columns were passed into `task_to_json`. Covered by `supabase/tests/task_lists.sql`.
- Verification: 52 unit/component tests and 22 database checks pass; build and lint pass with the existing warnings.

## Permission tests and hardening

- Added database tests: `invitations.sql`, `task_permissions.sql`, `membership_removal.sql`, `attendance.sql`, `function_privileges.sql`.
- Fixed accepting an invitation as a new member, which always failed with "column reference display_name is ambiguous" (`0015_permission_hardening.sql`).
- Revoked execute on internal security-definer helpers (`write_audit`, `event_attendance_count`, `*_to_json`, `require_*`, `remember_request`, and others) from `anon` and `authenticated`. Signed-out visitors could previously write audit entries for any workspace. `function_privileges.sql` fails if a new privileged function is callable without being added to the RPC allowlist. New migrations that add functions must revoke execute from `public, anon, authenticated` before granting it.
- Phones: the event list now has Duplicate and Archive/Restore. Failed archive/restore, segment remove/restore, task restore/remove, and task status changes now show an error instead of failing silently.
- CI (`.github/workflows/ci.yml`) runs lint, unit tests, build, and every migration plus database test on each pull request.
- Verification: 52 unit/component tests and 110 database checks pass; build and lint pass with the existing warnings.

## MVP assessment and editor recovery — 2026-09-13

Rough engineering estimate: **80% toward a release-ready MVP** (judgment, not a measured completion metric). All 13 functional slices have implementations. Release hardening is the remaining slice, and its acceptance work is substantial: full multi-account browser flow, responsive/keyboard checks, concurrent writes and rollback behavior, import capacity, backup restoration, and production auth/setup validation. This estimate is not a claim that 80% of acceptance criteria have passed.

- Pulled and fast-forwarded the working branch to latest main, `68b3c64` (merged permission-hardening PR).
- Fixed failed event loads opening empty edit/duplicate forms. The page now offers retry and a route back to Events; successful retry initializes the form with actual server values.
- Switching between cached event routes now resets the form to the selected event. Background refresh failures preserve unsaved input.
- Added five component regression cases for failed edit/duplicate loads and retries, initial loading, cached-event navigation, and preserving drafts after a failed refresh.
- Verification: 57 app tests and 110 local database checks pass; build and lint pass with existing Fast Refresh and bundle-size warnings. Inspected the unavailable-event editor at desktop and 375px; keyboard activation triggers retry and returns to Events. The browser check used an absent event ID without changing saved event data. The full multi-account browser demonstration remains unautomated.

Next work, in order:
1. Automate the multi-account release demonstration in `TESTING.md`, including mobile task completion and overlapping attendance imports/reversion.
2. Complete the remaining viewport/keyboard acceptance checks and fix failures.
3. Measure 5,000-row imports; exercise simultaneous writes, transaction rollback, clean setup and backup restoration in an isolated stack.
4. Finish production email/redirect setup and the maintainer license decision before release.

## Team workflow and usability — 2026-09-14

Priority agreed with the user: improve team workflows and usability first. Data reliability and release preparation remain separate follow-up work; no database migrations or infrastructure changes were made in this pass.

Implemented:
- Assigned members save task status through the member-permitted command instead of the organizer-only task editor. Other members’ tasks and archived tasks are read-only, with an explanation and fully readable notes.
- Task details use an accessible sheet with keyboard focus containment, Escape/Close handling, return focus, and explicit discard of unsaved changes. Deep-linked tasks close correctly without losing filters. Status controls and filters have accessible names. Long titles and instructions wrap on phones.
- Task saves, removal/restoration, and status changes refresh related lists and overview data. Success feedback no longer covers mobile Save buttons. Empty states reflect filters; Show all tasks clears both personal/status filters. Completed task lists no longer appear as never-created lists.
- Invitation creation explains manual sharing and role capabilities, identifies the recipient, and reports clipboard success/failure with a selectable fallback link. Team loading failures are recoverable instead of showing a false empty list. Role changes/revocation/removal/ownership transfer report results and errors; removal explains consequences before confirmation.
- Confirmation dialogs and mobile navigation trap focus, support Escape, and restore focus; choosing a navigation destination closes the mobile menu. Workspace creation and invitation acceptance refresh the switcher. The current workspace remains selectable while that list refreshes. Workspace creation now explains that display names are shared across workspaces.
- Schedule loading/error states are distinct from an empty schedule. Instructions preserve line breaks and wrap, expansion is exposed to assistive technology, and archived schedules omit editing actions.

Verification:
- 69 app tests pass, including 12 new team-workflow regressions covering member status saves, read-only/archived tasks, retry, deep links, draft protection, filter reset, invitation sharing failure, role-change failure, team-load failure, and removal confirmation/retry.
- Lint and production build pass with existing Fast Refresh and bundle-size warnings.
- Live local owner flow: created a separate QA workspace/event, added an assigned task from the overview shortcut, saved Done and reloaded, created/copied a fictional member invitation. Inspected desktop and 375px task/sheet/team layouts.
- Live local member flow: switched account through the invitation, verified a Mailpit email code, returned to and accepted the invitation; verified member navigation excludes attendance/admin; completed an assigned task in the detail sheet at 375px; reloaded Done filter and confirmed persistence; read full multiline schedule instructions; overview reported no open tasks. Member task and schedule fixtures were prepared through the existing organizer RPCs in the QA workspace, not through a second organizer browser session.
- Mobile menu: Shift+Tab wraps inside it, Escape restores Menu focus, selecting Settings closes it.
- QA fixtures remain in local workspace `Brie workflow QA · Sep 13` (`69423870-4794-4a91-a5aa-540f291ec0c9`), with `Workflow rehearsal`, test tasks/schedule, and fictional member `brie-workflow-member@example.test`. The original display name changed during workspace setup was restored. Browser approval review timed out while restoring the original sign-in; its completion could not be verified.

Remaining team/usability work: a repeatable automated multi-account browser suite; full organizer-role/ownership-transition browser coverage; all five viewports, 200% zoom, reduced-motion and landing baseline checks; remaining attendance screens’ interaction acceptance. These are not marked complete by the passing component suite.

Separate backlogs retained:
- Data reliability: the database-level items below are now verified; full-instance restore/sign-in and target-host capacity remain release checks.
- Release preparation: isolated clean setup, production email/redirect configuration, deployment readiness, and license/asset review.

## Data reliability — 2026-09-14

- Added and locally applied `0016_data_reliability.sql` after taking a database backup. It serializes workspace writes before authorization/version/assignment checks, optimizes attendance preview processing, and allows authorized receipt recovery after preview expiry or event archive. Missing previews no longer bypass receipt authorization. No RPC signature/type changes or frontend changes were needed in this pass.
- Added a repeatable isolated database harness (`npm run test:reliability`) to CI. It replays migrations from scratch using only the local Auth schema and fictional rows. Separate sessions prove overlapping commits, retries, edits, task status saves, archive/demotion/removal races, ownership transfer and reversion.
- Terminated a connection after the second contribution was inserted; every application row matched the pre-commit snapshot afterward. Injected a failure at the final audit write and verified the same rollback, including preview purge and revision updates. Same-preview/key recovery succeeds.
- A 5,000-row overlapping preview previously took 25.458 seconds. Set-based processing reduced the measured new/overlapping previews to 0.223/0.278 seconds and commits to 0.242/0.349 seconds, below the 10-second local target. These are local database measurements, not remote HTTP or browser timings.
- Restored fictional fixtures into a second empty database. Every application row and fictional Auth account matched; owner RPC access and member attendance denial passed; reverted overlapping evidence retained the correct active count.
- Verification: 125 pgTAP checks and 39 additional reliability assertions pass; all 69 app tests, lint and production build pass with existing warnings. The harness cleans up its databases and fixtures. Existing local workspace data was not reset.

Remaining: a full separate-instance Supabase restore including email-code sign-in, target-host HTTP/capacity measurements, and the other release/browser acceptance items above. Database-level restore success is not full disaster-recovery acceptance. Reproduction, hardware, timings and limits are in [DATA_RELIABILITY.md](DATA_RELIABILITY.md).

## Release hardening — 2026-09-15

Worked on a Mac without Docker, Homebrew or the Supabase CLI, so nothing below that needs the database was executed here. Everything that does not need it was run and is reported with its actual result.

Fixed the three application findings from [QA_SEED_CHECKPOINT.md](QA_SEED_CHECKPOINT.md), each with a component regression test that fails on the previous code:
- Duplicate event no longer offers Description and Location fields that `duplicate_event` ignored. The copy explains that description, location, tasks and schedule come from the original and can be edited afterwards. No migration; the RPC contract is unchanged.
- Saving an event (create, edit, duplicate) now seeds the `['event', workspace, id]` cache with the returned record and invalidates the event list, so the header, overview and attendance pages show the new status immediately instead of a stale Draft until refetch.
- Blank start or end fields now say "Enter a start date and time." / "Enter an end date and time." instead of the daylight-saving "does not exist" message.

Added browser automation with Playwright (`@playwright/test` devDependency, `playwright.config.ts`, `tests/e2e/`):
- `npm run test:e2e:public` — landing and sign-in at 1440×900, 1024×768, 768×1024, 375×812 and 320×640 with no horizontal overflow; DESIGN.md control heights (36px desktop, 44px below 768px); 200% zoom; reduced motion disables transitions; keyboard-only submit with focus on the email field and a retained address on failure; visible focus and ≥4.5:1 contrast on the primary control, lede and heading; unauthenticated deep links return to sign-in with the same-origin path; unknown app routes show the unavailable state; foreign return URLs never leave the origin. **Executed here: 18 passed.** Screenshots for each viewport were captured as evidence.
- `npm run test:e2e:release` — the multi-account demonstration from [TESTING.md](TESTING.md) in sixteen serial steps: wrong code, owner workspace creation and reload, event validation and creation, task and segment creation, status edit reflected without reload, organizer and member invitations, member acceptance on a 375px viewport with no privileged navigation and a denied direct `create_event` RPC, assignment and phone completion persisting across reload, full run-of-show reading, organizer capabilities, overlapping imports A/B with receipt totals, reversion keeping Bo and Cy, member seeing only the scalar count, duplicate as a clean draft, cross-event history counting each event once, two-tab conflict, archive/restore, filtered deep link across sign-out, cross-workspace isolation, member removal with revoked access and "Former member" attribution, and a backend outage on reload showing Retry rather than onboarding. Sign-in codes are read from Mailpit's API. **Not executed here: it needs `supabase start`.** It skips itself when Mailpit is unreachable. Its selectors were written from the current component source, and the file type-checks, but the first run on a database-capable machine may still need selector adjustments.
- CI now runs the public suite in the app job and the release suite in a new `browser` job that starts the full local stack.

Verification actually run on this pass:
- 72 unit/component tests pass (69 existing + 3 new); lint and production build pass with the existing Fast Refresh and bundle-size warnings.
- 18 public-surface browser checks pass against the Vite dev server.
- The three new component tests were confirmed to fail against the previous `EventFormPage.tsx` and pass with the fix.

Documented production sign-in email and redirect configuration in [OPERATIONS.md](OPERATIONS.md). No deployment was performed.

Still open for release acceptance, in order:
1. Run `npm run test:e2e:release` on a machine with Docker and the Supabase CLI (or let the new CI job run it) and fix any selector or behavior failures it surfaces.
2. Full separate-instance Supabase restore including email-code sign-in, and HTTP/capacity measurements through the intended host.
3. Configure production SMTP and redirect URLs on the real origin, then verify both the code and link returns.
4. Maintainer license decision and asset/dependency audit (checklist in OPERATIONS.md).

## N1–N5 product follow-up — 2026-09-19

Implemented migrations 0019–0024 and the matching app changes: two-state to-dos; several people per schedule item; opt-in atomic shifts on item and event-start edits; Home schedule; and previewed, atomic schedule paste. N6 had already shipped in 0018. The local stack was backed up to `/private/tmp/brie-before-n-slices-20260919.dump` before applying these migrations. No production migration or deployment was performed.

Verification: 206 unit/component tests pass; lint and production build pass with existing warnings. A fresh migration replay plus pgTAP and 58 isolated reliability assertions pass, including legacy-data backfill, assignment privacy, shift behavior, paste retries/rollback, and Home member scoping. The 17-step local multi-account release browser suite passes, including a new paste/shared-person/shift/Home flow; all 18 public-surface browser checks pass. Production deployment and its separate release checks remain open.

## Assistant browser sign-in — 2026-10-02

Added `/app/connect-assistant` using Supabase's native OAuth server. Cloud assistants can now discover sign-in, register, and send users through Brie's existing email-code sign-in to workspace approval. Assistant access leads with the server address and connection instructions; terminal keys are under a disclosure. Organizers choose read-only or draft access, can cancel, and can revoke connections from the existing list.

Migration 0065 binds OAuth tokens to an immutable workspace connection, checks current membership on every use and refresh, assigns a dedicated database role and MCP audience, and blocks direct Data API use. Reconnecting replaces the previous workspace connection without reviving old JWTs. Supabase owns PKCE, codes and refresh; Brie reuses the existing assistant tools and activity log.

Local verification: 340 app tests, 498 database permission checks, and 11 MCP integration tests pass. The new integration scenario uses native registration, an authorization-code exchange, official SDK discovery/tools, refresh, direct Data API denial, and immediate revocation. Email-code sign-in and approval pass in real browsers at 1440px and 320px, with no horizontal overflow or page errors; all 18 public-page regression checks also pass. Build, lint and function type check pass. No production deployment was performed during this implementation pass. The hosted browser-sign-in connection and Claude read/draft flow were subsequently observed in the [production verification](DEPLOYMENT.md#production-verification--2026-10-02); hosted hook configuration, dedicated claims, direct Data API/Storage denial, refresh and revocation were independently verified in that session.
