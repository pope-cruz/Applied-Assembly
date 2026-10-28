# Operations

For the latest verified release and prioritized operator follow-ups, read [RELEASE_STATUS.md](RELEASE_STATUS.md). The monitoring release is live; durable off-host backups, real inbox delivery, physical iPhone downloads, and license/notice decisions remain open.

These are operator responsibilities. Reversion and archive are not privacy erasure.

## Production shape

- Static frontend host that serves `index.html` for `/app/*` and keeps `/` as the landing page.
- Supabase (Docker self-host or a documented managed equivalent) with the migrations in `supabase/migrations/`.
- Production SMTP for sign-in OTP.
- The `send-invitation` Edge Function with a Resend key for invitation email. Owners can always copy the link if email is unavailable.
- Allowlisted auth redirect URLs that match the deployed origin.
- Telemetry stays off unless a later release decides otherwise.

## Production sign-in email and redirects

Follow the managed Supabase setup in [DEPLOYMENT.md](DEPLOYMENT.md#3-configure-auth-and-sign-in-email). Hosted Auth settings and email templates are entered in the Supabase dashboard; `supabase db push` applies database migrations only. A self-hosted Supabase installation needs its own Auth environment configuration and SMTP transport using the [official self-hosting instructions](https://supabase.com/docs/guides/self-hosting). In either case, verify six-digit code and email-link sign-in on the exact deployed HTTPS origin, including a return to an invitation route.

## Migrations and upgrades

1. Back up the database.
2. Apply `supabase/migrations` in order.
3. Deploy the matching frontend build.
4. Confirm sign-in, workspace creation, and one attendance import on a staging copy first.

## Backup and restore

Back up PostgreSQL daily. Verify a restore into a separate instance using fictional seed data, not production attendees.

For the automated database-level rehearsal, start the local database and run `npm run test:reliability`. It backs up fictional fixtures with `pg_dump`, restores into a second empty database, compares every application row and fictional Auth account, and checks owner/member RPC permissions. It cleans up both disposable databases. See [DATA_RELIABILITY.md](DATA_RELIABILITY.md) for scope, measurements and failure cleanup.

For full local recovery, run `npm run test:recovery` with Node 24, Docker and Supabase CLI 2.117.0. It creates isolated source/destination stacks on ports 55321–55326 and 56321–56326. Both replay migrations and provision their own roles, Auth, Mailpit and Storage. It captures fictional application/Auth rows with `pg_dump` and file bytes separately, deletes the source volume, restores into the new destination, and signs in restored owner/member users with actual emailed Mailpit codes. It verifies every application row, tasks/schedule/attendance, a reverted import, the original file hash and member write restrictions. This passed again locally on October 3, 2026, including the final cleanup/error handling. The dedicated recovery job also passed for PR #30 at `b8db4de` in the [October 4 CI run](https://github.com/pope-cruz/brie/actions/runs/37226356647).

The harness never accepts a production URL or resets the existing local stack. It removes only its generated stacks/volumes and workspace `.context/brie-recovery-*` scratch directory. After forced termination, inspect matching generated instance IDs before cleanup. If cleanup fails, it fails the run and preserves instance configuration. Its generated email-template mounts stay under the workspace because Colima may not mount macOS's system temporary directory.

Storage-byte restoration uses an operator credential. Normal organizer uploads cannot overwrite a path already referenced by an attachment; restored members still read through their own authenticated permissions. Never put the operator key in the frontend. This rehearsal establishes local recovery capability, not the existence or durability of production backups or remote SMTP delivery.

A restore check is complete when:

- The restored database accepts the owner sign-in.
- Event, task, schedule, and active attendance counts match the backup source.
- A reverted import stays reverted.
- Separately restored Storage bytes match the original hash and preserve member read/write restrictions.

Event files (`0064_event_attachments.sql`) are stored in the Storage bucket `event-files`, not in PostgreSQL, so `pg_dump` and the reliability rehearsal back up their records but not their bytes. Back up the bucket separately (for example, with the S3-compatible endpoint) on the same schedule. Removing a file in the app only hides it so it can be restored; the bytes stay in the bucket.

Local migration 0016 was preceded by a custom-format PostgreSQL backup at `/tmp/brie-before-0016-20260914.dump` inside `supabase_db_brie`. This contains local data and should remain private. It is a local pre-migration recovery copy, not an off-host or durable production backup; removing the container can remove it.

## Expired preview cleanup

Production `brie-daily-import-cleanup` was enabled and verified active on October 2, 2026 with `15 3 * * *` (03:15 UTC daily). For another installation, schedule both calls daily:

```sql
select public.purge_expired_previews();
select public.purge_expired_import_sources();
```

Expired preview payloads and kept original rows past their 180-day limit are hidden from reads immediately; these commands delete them.

## Statistics

Migration `0072_operator_stats.sql` adds an `ops` schema for the operator. It isn't exposed through the Data API, and browser roles have no grants on it. Read it in the SQL editor:

```sql
select * from ops.weekly_stats limit 12;        -- accounts, workspaces, activations, active workspaces, events, to-dos, imports, drafts, assistant calls
select * from ops.workspace_retention;          -- per signup week: workspaces that came back in days 8–30 and 31–90
select * from ops.workspace_funnel order by created_at desc;  -- per workspace: members, events, to-dos, imports, activation
```

- **Activated** means the workspace has an event, a to-do and a second person; `activated_at` is when the last of the three arrived.
- **Active** means someone created or changed something that day (events, to-dos, run of show, imports, files, venues, joins, invitations, drafts, audited actions). Assistant reads don't count.
- `ops.workspace_daily_activity` keeps one row per workspace per UTC day. Source rows keep only their latest update time, so the hourly `select ops.record_workspace_activity();` job (see [DEPLOYMENT.md](DEPLOYMENT.md#5-operate-and-verify)) records each day before a later edit replaces it. The migration backfills history from current timestamps, so days before it ran are undercounted.
- Funnel counts are current rows. Removed to-dos and run-of-show rows are deleted for good, so they no longer count.
- Everything is per workspace or per week. Don't add per-person views: the product preserves history without scoring people.

## Error reports and page views

Optional; setup is in [DEPLOYMENT.md](DEPLOYMENT.md#error-reports-and-page-views). The code is `src/app/lib/telemetry.ts`.

- **Sentry** receives the error, its stack trace, browser and OS, the page path, and the signed-in account id (a UUID, never the email). It does not receive cookies, headers, request bodies, console arguments, DOM interaction text, IP addresses (with the project setting on), or screen recordings. For unexpected database errors it receives the function name and error code with a generic message. Server messages and `details` stay local because either can hold rejected values. Storage URLs also lose their file paths.
- **Vercel Web Analytics** receives page views with ids replaced by `:id`, plus the referrer, country, browser and device type. It sets no cookies.
- Before anything leaves, every URL loses its query string and fragment (search text, return paths, OAuth request ids, signed file tokens, session fragments), and `/app/invite/<token>` becomes `/app/invite/:token`.

## Scoped erasure

Product MVP has no workspace or account deletion screen. An operator purge must:

1. Preview impact: memberships, events, tasks, segments, event attachments, attendees, contributions, previews, and audit IDs for one workspace.
2. Export or retain a backup according to the operator’s retention policy.
3. Delete only that workspace’s rows, and the Storage objects under `event-files/<workspace id>/`. Do not delete an `auth.users` row if the person still belongs to another workspace.
4. Record that this is permanent erasure, not attendance reversion.

Deleting a workspace row also deletes its `ops.workspace_daily_activity` rows. Sentry keeps an erased account's id on past error reports until they expire under the Sentry project's retention; delete them there if required.

To remove one person's kept original import rows in a workspace (for example, on request), run `select public.erase_import_source_rows('<workspace id>', '<email>');`. It returns the number of rows removed. Kept rows without an email cannot be matched to a person; delete that import's kept rows from its receipt instead. This removes only kept source rows, not the person's attendance or identity.

## License decision checklist

Before publishing:

- [ ] Confirm AGPL-3.0-only or another license with maintainers. Do not add a LICENSE file silently.
- [ ] Preserve dependency/font notices; see [LICENSING.md](LICENSING.md) for the October 2 audit.
- [ ] Do not distribute Helvetica Neue font files.

## Release demonstration

Use two workspaces and three roles:

1. Owner creates workspace A and invites an organizer and a member.
2. Organizer creates an event, assigns a task, and adds a schedule.
3. Member completes the task on a 375px-wide viewport.
4. Organizer imports `supabase/sample-attendance.csv`, then imports a second event so one person repeats.
5. Revert the first import and confirm overlapping attendance remains.
6. Confirm workspace B cannot read workspace A.
