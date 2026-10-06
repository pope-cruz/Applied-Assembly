# Operations

These are operator responsibilities. Reversion and archive are not privacy erasure.

## Production shape

- Static frontend host that serves `index.html` for `/app/*` and keeps `/` as the approved landing page.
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

## Landing waitlist

Addresses left on the landing page are in `public.waitlist_signups`, which the API never exposes. Read them in the SQL editor with `select email, created_at from public.waitlist_signups order by created_at;`. To remove someone on request, run `delete from public.waitlist_signups where email = lower('<email>');`. `join_waitlist` accepts at most 30 new addresses a minute across all visitors.

## Scoped erasure

Product MVP has no workspace or account deletion screen. An operator purge must:

1. Preview impact: memberships, events, tasks, segments, event attachments, attendees, contributions, previews, and audit IDs for one workspace.
2. Export or retain a backup according to the operator’s retention policy.
3. Delete only that workspace’s rows, and the Storage objects under `event-files/<workspace id>/`. Do not delete an `auth.users` row if the person still belongs to another workspace.
4. Record that this is permanent erasure, not attendance reversion.

To remove one person's kept original import rows in a workspace (for example, on request), run `select public.erase_import_source_rows('<workspace id>', '<email>');`. It returns the number of rows removed. Kept rows without an email cannot be matched to a person; delete that import's kept rows from its receipt instead. This removes only kept source rows, not the person's attendance or identity.

## License decision checklist

Before publishing:

- [ ] Confirm AGPL-3.0-only or another license with maintainers. Do not add a LICENSE file silently.
- [ ] Resolve the vineyard image provenance and preserve dependency/font notices; see [LICENSING.md](LICENSING.md) for the October 2 audit.
- [ ] Do not distribute Helvetica Neue font files.

## Release demonstration

Use two workspaces and three roles:

1. Owner creates workspace A and invites an organizer and a member.
2. Organizer creates an event, assigns a task, and adds a schedule.
3. Member completes the task on a 375px-wide viewport.
4. Organizer imports `supabase/sample-attendance.csv`, then imports a second event so one person repeats.
5. Revert the first import and confirm overlapping attendance remains.
6. Confirm workspace B cannot read workspace A.
