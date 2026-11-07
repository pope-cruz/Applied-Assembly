# Post-MVP roadmap

Two parts. The current roadmap is the community record. The attendance, venue, and assistant sequence under [Completed](#completed-attendance-venues-and-planning-access) is finished and stays as the record of what shipped. [MVP.md](../MVP.md) remains the original release scope. [SLICE_STATUS.md](SLICE_STATUS.md) is the completion ledger.

## Current roadmap: the community record (2026-10-14)

The event loop is built. An organizer can plan a night, run it, import who came, and start the next plan from the last plan. Home is open to-dos. After is an attendance import. The workspace does not record what the night produced, or the mentors, speakers, and sponsors a community would ask again.

The landing “Next” section lists sponsors, projects and judging, mentors and speakers, and co-hosting as four directions under exploration. Those are one missing record, split into four names. Build the sequence below. The landing has not been rewritten to match, and it should not gain another card while it still shows the old four.

Nothing in this sequence is built.

### 1. Outcomes on the event

A short list under After, typed like to-dos. Each row has a title, a kind (project, talk, or workshop), and a name. A hack night records the demos. A speaker night records the talk. A workshop records what was taught.

**Done when:** an organizer can close the event and answer what happened without leaving Applied Assembly.

Judging, scores, and a public gallery are not this step.

### 2. One bench, three roles

Mentors, speakers, and sponsors are one object: someone who is not a teammate and not an attendee, with a history of which events they were part of. One list, a role on each row, and a link from an outcome to that record. A sponsor’s ask, and whether the team delivered, are fields on the sponsor row.

**Done when:** duplicating last year’s hackathon shows last year’s sponsors and mentors, and a new officer can read them in the workspace.

### 3. The next plan starts from that record

Duplicate and the assistant already copy to-dos, the run of show, and the venue. They should also carry last time’s outcomes and bench as context for the new draft. An organizer still accepts a draft before anything is created.

**Done when:** a draft from last fall can name who sponsored, who mentored, and what shipped, and nothing enters the workspace until an organizer accepts it.

### Parked

Co-hosting, one event across two workspaces with each community keeping its own team and attendance, waits until one community’s record is worth sharing. A run of show is not that record.

Also parked: judging workflows, public project galleries, CRM sync, and outreach. Files and links already ship on the event; copying them on Duplicate, and letting the assistant read them, were left out when attachments shipped. They are worth doing when step 3 needs last year’s documents. They are not a substitute for the list above.

## Completed: attendance, venues, and planning access

Baseline audited against the repository on 2026-09-26. The progress notes and [SLICE_STATUS.md](SLICE_STATUS.md) record what closed after that date, including mixed imports, history, venues on the event, draft plans, event attachments, and assistant browser sign-in. The [October 2 production verification](DEPLOYMENT.md#production-verification--2026-10-02) records what was observed live. The gaps in the table were true on that date.

**Status (2026-10-14):** steps 1–4 below shipped in the repository. Mixed attendance import, first-time and repeat history, venues on the event, and assistant drafts are in the product. Leftovers that were never this sequence, and are not the current roadmap: XLSX and pasted tables, identities without email, applying a proposed rename or no-show from a repeat import, native Luma or Partiful connections, CRM sync, and a consent model for outreach.

## Baseline as of 2026-09-26

| Area | Shipped foundation | Gap against the roadmap |
| --- | --- | --- |
| Events and planning | Workspace-scoped events, to-dos, schedule, briefing, duplication, archive, and run-of-show PDF (`src/app/features/events`, `tasks`, `schedule`; migrations `0003`–`0025`) | No separate template library or assistant-readable planning contract. |
| People and attendance | CSV import, editable Email/Name mapping, server-side preview, email-keyed identities, deduplication, receipts/reversion, event and person history (`src/app/features/attendance`, `src/app/lib/csv.ts`; migrations `0008`–`0016`) | Every valid imported row is treated as attended. RSVP, waitlist, no-show, unknown, and check-in are not represented. No identity without email, manual entry, paste, XLSX, contact context, or review of ambiguous matches. |
| Provenance and export | File label/hash, parser/mapping metadata, source row number, and active batch evidence are stored. This slice adds an organizer-only event CSV export with source references (`0026_export_event_attendance.sql`). | Raw rows and ignored columns are not retained. Rejected row detail disappears after commit. There is no workspace-wide CRM export or sync. |
| Permissions | Owner/organizer can read attendance details; members see only event totals. Database RPCs enforce workspace roles and deny direct table access. | Contact-use consent, retention policy for new source data, and assistant scopes must be decided before outreach or MCP writes. |
| Venues and links | Event has a free-text location; descriptions and briefings can contain text. | No structured venue, booking state, event links, contacts, costs, restrictions, or history. |
| MCP | No Brie MCP server. | Scoped read resources, draft-plan commands, review of changes, and action audit trail remain to be designed. The local shadcn MCP tool mentioned in `SLICE_STATUS.md` is a development tool, not product MCP access. |

## Sequence

### 1. Make mixed attendance files safe to import

**Landed.** The six-PR narrative below was written while the work was in flight, including lines that say later PRs had not started. The rules it describes are what shipped. Read the status at the top of this completed section before treating a sentence here as still open.

Extend the existing CSV flow and database preview instead of replacing it. Add editable mappings for RSVP status, check-in/attendance status, timestamp, phone, and affiliation, with a preview of source values. Require the organizer to explicitly decide which source values mean **attended**; default unrecognized and unmapped attendance to **unknown**. Show unresolved rows before commit. Preserve RSVP and attendance as separate fields, so “registered” never implies “attended.” Reimporting the same source should show proposed additions/changes without silently overwriting a person's history.

The current `attendees` table requires email and merges only on normalized email. Keep that safe rule until a reviewed identity model exists. For missing email, stage an unresolved source row; do not merge names. Store bounded raw row JSON and original headers in a protected import-source table only after a retention/erasure decision. Keep the current contribution model as the source of confirmed attendance, so old imports and reversion retain their meaning. Make every new RPC subject to the same role checks and `function_privileges.sql` allowlist.

**Done when:** a mixed fixture with RSVP yes/no, checked-in, no-show, blank status, duplicate email, and missing email previews each outcome; only explicitly confirmed attendance contributes to counts/history; unresolved rows remain visible for review; a repeat import shows no duplicate attendance; rollback and cross-workspace tests pass. Add real fictional exports from at least two differing column schemes before adding presets. CSV first; XLSX and pasted tables can use the same normalized row boundary once CSV behavior is trusted.

**Six-PR plan:** PR 1 has landed fixtures and pending tests only; import behavior is unchanged and every valid row is still counted as attended. PR 2 (`0027_mixed_attendance_statuses.sql`) adds the database model: `prepare_mixed_attendance_import` stages each row in `import_preview_rows` with separate `rsvp_status` (`yes`, `no`, `unknown`) and `attendance_status`, applies the organizer's explicit source-value map (blank, unmapped and unrecognized values are `unknown`), stages rows without email as `unresolved`, and commits contributions only for `attended` rows. PR 3 (`0028_mixed_attendance_context.sql`) moves the import screen to that RPC whenever the organizer chooses an attendance column. Obvious RSVP values are suggested; attendance values are never suggested, so nothing counts until the organizer marks a value Attended (a column of check-in times gets one choice for every non-blank value). A file with no status columns can still be recorded as “everyone in this file attended” through `prepare_attendance_import`. Timestamp, phone, and affiliation are staged for review only, never used for matching or attendance, and deleted with the other staged detail on commit. PR 4 (`0029_mixed_attendance_preview_groups.sql`) returns a `group` for each staged row (`will-count`, `wont-count`, `needs-review`, `duplicate`) and the review screen shows those groups, with phone, affiliation, and timestamp beside rows that can’t be matched. Only will-count rows are recorded, rows that can’t be matched must be acknowledged before recording, and the import screen no longer warns that every valid row counts. PR 5 (`0030_mixed_attendance_repeat_imports.sql`) reports each staged row’s stored name, whether an earlier import already records the person at this event, and proposed `changes`. A repeat attended row is already recorded and adds only another active source, so attendance is never counted twice and reverting either import keeps the person while the other stays active. A different name in the file is shown but the stored name is kept; a later no-show for someone already recorded as attended is shown but the earlier attendance stays until that import is reverted. Applying a proposed change is not supported yet. Database tests cover the repeat, rename, no-show, and a late commit failure that rolls back the batch, contributions, and revision while keeping staged rows; release browser step 19 imports the Luma fixture twice. PR 6 (`0031_mixed_attendance_kept_rows.sql`) keeps original rows and headers, decided as follows: opt-in per mixed import (off by default); every row of the file, including rows that did not count; owners and organizers only, downloaded as CSV from the receipt; deleted after 180 days, on revert, or on request; expired rows hidden at once and removed by the operator's daily `purge_expired_import_sources()`; per-person erasure by email through the operator's `erase_import_source_rows`. Plain “everyone attended” imports cannot keep rows. In the original plan, PR 2 separates RSVP status from attendance status (`attended`, `no_show`, `unknown`) on preview rows, stages rows without email as unresolved, leaves the confirmed-attendance contribution model in place, and revokes new RPCs from `public`, `anon`, and `authenticated` while adding them to the `function_privileges.sql` allowlist. PR 3 adds optional RSVP, check-in/attendance, timestamp, phone, and affiliation mapping, with sample source values, and requires the organizer to choose which values mean attended (unmapped or unrecognized stays unknown). PR 4 groups the preview into will-count, won't-count, and needs-review, counts only confirmed attendance, and removes the mixed-list warning. PR 5 makes a repeat import show proposed additions and changes, with no duplicate attendance and no silent overwrite, and adds rollback tests plus a release browser step. PR 6 retains raw rows and original headers as CSV; the retention and erasure approach is decided in that PR.

Coverage is in `tests/unit/mixed-attendance.test.ts` and `supabase/tests/attendance_mixed.sql`. The fixtures are `tests/fixtures/mixed-attendance-luma.csv` (Luma-style guest export: `name`, `email`, `phone_number`, `approval_status`, `checked_in_at`, `created_at`) and `tests/fixtures/mixed-attendance-google-form.csv` (Google Form/Sheets response sheet: `Timestamp`, `Email Address`, `Full name`, `Will you attend?`, `Checked in at the door?`, `Phone number`, `School or organization`).

### 2. Make the history useful to organizers

Add first-time/repeat attendance and event-based segments using distinct confirmed event attendance, not batch counts. Add source-aware context on a person's profile. Extend the current event CSV export to a workspace-wide, paginated/streamed export suitable for Clay or another CRM. Define who may use contact fields, consent state, retention, and erasure before adding automated outreach or direct sync. A CSV bridge is enough until real demand and documented APIs justify sync.

**Done when:** first-time/repeat counts agree with person histories across overlapping imports and reversion; exports contain only permitted, explicitly selected fields; an organizer can explain the origin of each exported attendance fact.

**Progress:** First-time/repeat event counts and organizer History filters count distinct attendee/event pairs from active batches, include archived events, and recalculate after reversion. The person page shows every file and source row, import date, importer, receipt link, and reverted label. Reverted-only events remain visible as provenance without adding to confirmed totals. A workspace CSV now exports only explicitly selected fields, applies the History group filters, uses keyset pages of at most 1,000 people, and writes one audit entry for the chosen fields and filters. RSVP and no-show status remain part of step 1.

### 3. Add a workspace venue directory and booking tracker

Create workspace-scoped venues with capacity, location, cost, accessibility, equipment, booking contact/link, lead time, restrictions, and event notes. Associate an event with a venue without removing its free-text location. Add configurable booking steps and dated statuses. For NYU rooms, prepare requirements and track the manual request. For external spaces, draft an editable email using event details and track replies, quotes, holds, confirmation, and deadlines. Keep sending or booking behind organizer review and a documented process.

**Done when:** an organizer can compare suitable venues, reuse past notes, prepare a request, and see its status and deadlines without an external API. Different venue workflows can have different steps.

**Directory slice:** Workspace venues now record capacity, location, cost, accessibility, equipment, booking details, lead time, restrictions, and notes. Owners and organizers can edit and archive/restore them; members can read them. Events can link a venue without changing their typed location, and venue detail shows past linked events.

**Booking tracker slice:** Each venue has configurable ordered steps with offsets from its lead-time deadline. Starting a booking snapshots those steps for the event; owners and organizers date each status update. The event shows the current step and next deadline, while archived bookings retain their steps for restoration.

**Request preparation slice:** NYU room bookings have a manual checklist populated from event and venue details. Outside venues get an editable email draft that organizers can save and copy; Brie never sends it. Organizers log replies, quotes, holds, and confirmations as dated entries that can be archived and restored.

**Comparison slice (step complete):** The venue list filters and sorts venues and shows their past use. Organizers and members can compare two to four venues side by side. From an event, Find a venue checks capacity against an expected headcount, the request-by date from each venue's lead time, and other events already linked at the same time, and keeps unsuitable venues listed with the reason (`0060_venue_comparison.sql`).

**Folded into the event (2026-10-04):** For student orgs a venue matters at two moments: the booking deadline weeks ahead, and what the team needs to know on the day and next time. Venues no longer have a sidebar tab or their own list, compare, booking tracker, or request preparation screens; the data and RPCs stay, and assistants still read venues.
- The event's venue picker lists the workspace's venues and can add a new one, which is linked straight away. Once linked, the event shows the venue's type, capacity, address, request-by date, past use, and day-of notes (access, equipment, restrictions, notes), and warns when past attendance there exceeded its capacity, another event holds it at the same time, or the request-by date has passed.
- A venue with days of notice to book adds a to-do, “Request <venue>”, due that many days before the event's local day and assigned to the event lead (`0067_venue_request_todos.sql`). It is an ordinary to-do on Home and under Mine. Moving the event or changing the notice moves an open request. Switching venues replaces it; a done one stays. A removed one isn't added back. Duplicate event keeps an active venue, and the copy gets its own request.
- The run-of-show PDF names the venue and its address and lists its day-of notes after the team briefing.

### 4. Expose a scoped MCP planning surface

After the core objects and permission policy settle, expose read-only event, task, run-of-show, venue, link, template/previous-event, and authorized attendance-summary resources. Then allow creation of a **draft** event plan, with assumptions and a reviewable change summary in Brie. Any assignment, contact, booking, or publication requires explicit organizer review; all assistant actions use workspace permission checks and an audit entry. Do not expose attendee contact data by default.

**Done when:** “Plan a 40-person founder dinner based on our last two dinners” produces a usable draft inside the correct workspace, with cited prior events and visible assumptions. Cross-workspace and member-role access tests must cover the MCP surface.

**Planning contract slice:** `get_event_plan` and `search_events` return versioned documents (`brie.event-plan/1`, `brie.event-search/1`) with the event, venue, booking summary, to-dos, run of show, and attendance totals. They exclude attendee and member contact data and who is assigned (`0061_planning_contract.sql`).

**Assistant access slice:** Owners and organizers create workspace-scoped assistant keys (read-only in the app for now). A key acts with its creator's current role and stops on removal, demotion, expiry, or revocation. Service-role-only `assistant_call` runs read tools through the app's own builders and logs every call; the Assistant access page shows keys and recent activity (`0062_assistant_access.sql`).

**MCP server slice:** The `mcp` Edge Function serves the read tools over MCP Streamable HTTP. Tools cover the workspace, events (list and search), event plans, and venues. Every request is authorized in the database and logged, and a revoked key stops a connected assistant immediately. An integration suite drives it with the official MCP SDK client in CI. The hosted read/draft flow was [observed in production on October 2](DEPLOYMENT.md#production-verification--2026-10-02); DEPLOYMENT.md retains the runbook and remaining hosted acceptance checks.

**Draft plans slice:** A `read_draft` key can propose a draft event plan with required assumptions and cited past events. Owners and organizers review it under Drafts, can adjust the title and times or drop items, and accept it as a Draft event (unassigned to-dos, schedule, briefing, venue link without booking) in one audited transaction (`0063_event_plan_drafts.sql`). Nothing enters the workspace before acceptance.

**Step complete (2026-09-30):** `tests/mcp/founder-dinner.test.ts` runs the “done when” scenario through the official MCP SDK client: the draft lands in the correct workspace, cites the last two dinners, states its assumptions, and becomes a usable Draft event only when an organizer accepts it. `supabase/tests/assistant_surface.sql` and the MCP suite cover cross-workspace and member-role access across every tool. Deployment was pending at that implementation checkpoint. On October 2, migrations through `0065`, hosted OAuth hook/PKCE/refresh/revocation, read-only enforcement, Data API/Storage denial and production browser draft edit/drop/accept with citations were verified using fictional fixtures, which were then removed. The existing Claude connection and OpenAI pending proposal remain intact. Real inbox delivery and the other external release checks remain in DEPLOYMENT.md.

## First delivered slice in this pass

This note is the export slice as it landed, not a description of today’s import. Mixed attendance import, completed in step 1 above, counts only the values an organizer marks as attended.

An owner or organizer can export the event's **confirmed** attendance as CSV from the Attendance page. The export has one row per active attendee, with name, email, `attended` status, and every active file/row source. It follows batch reversion and is generated from a permission-checked database RPC. It is a bridge for manual CRM work, not a claim that every source file’s RSVP column has been interpreted.

To try it locally, create an event, open **After → Import attendance**, and choose [`supabase/sample-attendance.csv`](../supabase/sample-attendance.csv). Review the preview, acknowledge the invalid row, and commit. Return to **Attendance → Export CSV**. The download contains three distinct attendees and file/row source references; the duplicate and invalid rows are excluded.

Current supported input remains UTF-8 CSV, at most 2 MiB and 5,000 rows, with Email required and optional Name, plus adding one person by hand. XLSX, pasted tables, phone-only identities, source-specific extra columns, and native Luma/Partiful/NYU Engage/Google Sheets/Clay connections are not yet supported.

**Luma guest exports and manual entry (2026-11-06).** A file with Luma's guest-export headers (`guest_id`, `email`, `approval_status`, `checked_in_at`; the export starts with a UTF-8 BOM) is recognized on upload. People are matched on the `email` column, the guest's Luma account email; email answers to custom registration questions are never used for identity. This is the one case where an attendance value is suggested: any time in `checked_in_at` is pre-set to Attended, and the organizer can still change it. Mapping attendance to any other column starts with nothing marked. The full 39-column header is in `tests/fixtures/luma-guest-export.csv`, with made-up guests. **Add person** on the event's Attendance page records one email and optional name as attended. It goes through `prepare_attendance_import`/`commit_attendance_import` as a one-row batch labelled “Added manually · email”, with a unique hash, so each addition gets its own receipt and is undone by reverting it. The name is stored only for an email new to the workspace; an existing person keeps their stored name. Someone already recorded at the event gets no new batch.
