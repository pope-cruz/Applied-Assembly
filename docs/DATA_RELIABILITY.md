# Data reliability verification

Run `npm run test:reliability` with Python 3, Docker and the local Supabase database running. No extra Python packages are required. To select another local container, use `python3 tests/reliability/run.py --container <name>`.

The harness creates two unique `brie_reliability_<random>` databases in that container. It copies only the Auth **schema**, replays every application migration, runs the pgTAP suite, and creates fictional fixtures. It never copies local account/session/application rows or resets the existing database. Its `finally` cleanup drops only the databases it created. If the runner is forcibly killed, inspect leftover databases with that prefix before manually removing them. Each worker has a 30-second statement timeout and the runner bounds its waits.

## What it proves

Separate PostgreSQL connections hold the first writer's transaction open after its write. The harness observes the second writer waiting on a database lock before releasing the first. These are overlapping transactions, not sequential stale-version simulations.

- Simultaneous attendance retries return one receipt and one contribution per person; competing previews conflict without partial effects.
- A preview started during an import sees its committed revision/counts.
- Event edits and assigned-member task status changes preserve the winning version. Concurrent event creation retries return one event.
- Archive and organizer demotion block queued attendance writes. Member removal blocks a queued new assignment. Competing ownership transfers leave exactly one owner.
- Terminating a connection after its second contribution has been inserted rolls back **all** affected tables. The same preview/key can subsequently succeed. A forced failure at the final audit write also rolls back the preview purge and revision increment.
- Receipt lookup recovers a completed response. Expired previews and archived events still allow authorized recovery of existing receipts; missing previews cannot bypass workspace/creator checks.
- Concurrent reversions return the same reverted receipt and increment attendance revision once.
- Two 5,000-row imports reconcile new and already-recorded people, preserve 5,000 distinct attendees, and meet the local 10-second budget for each preview/commit.
- A `pg_dump` of the fictional database restores into a second empty database. Every application row matches, including tasks, schedule, identities, contribution source rows, preview payloads, revisions, audit, and reverted batches. Fictional Auth accounts match, owner RPC access succeeds, and member attendance access remains denied.

CI runs this harness after the normal migration/database test job. The harness itself also runs all pgTAP files against its migration replay. A failure in either SQL assertions or concurrent assertions fails the job.

## Current evidence — 2026-10-02

- 498 pgTAP checks in 24 files and 73 additional reliability assertions pass against migrations through `0065`.
- Local 5,000-row RPC measurements: new preview/commit 338/458 ms; overlapping preview/commit 461/315 ms.
- The new `tests/e2e/import-capacity.spec.ts` uploads a generated fictional 5,000-row CSV through mapping, review, commit, then repeat import in a browser and verifies 5,000 distinct attendees. Browser click-to-confirmed review/receipt: new 325/326 ms; repeat 334/309 ms. These individual samples include the click, HTTP call and rendered confirmation, but exclude CSV upload/parsing and human review before clicking. They are not production or p95 figures.
- `npm run test:recovery` passed on separate Supabase instances, with source-volume deletion before destination restore, fresh roles/services, all application/Auth rows, actual restored-user Mailpit code sign-in, separately restored Storage bytes/hash and member permission checks. This complements the same-server database rehearsal; see [OPERATIONS.md](OPERATIONS.md#backup-and-restore).

The older measurements below document the original optimization and are not the current suite count.

## Evidence — 2026-09-14

Environment: local Colima/Docker, ARM64, PostgreSQL 15.8, 4 virtual CPUs and approximately 7.7 GiB available to the Docker VM. Timings include local Docker/psql process transport and JSON decoding, but exclude browser CSV parsing and remote HTTP/network latency. These are individual measurements, not p95 or production guarantees.

| 5,000-row case | Before preview optimization | Verified preview | Verified commit |
| --- | ---: | ---: | ---: |
| New identities | 4.598 s | 0.223 s | 0.242 s |
| Already recorded at this event | 25.458 s | 0.278 s | 0.349 s |

The original preview repeatedly concatenated JSON arrays and queried distinct attendance for each row. Migration `0016_data_reliability.sql` normalizes/ranks rows once, joins the active attendance set once, and aggregates results in original input order. Existing first-name, duplicate, invalid-row, and normalization behavior is retained and regression-tested.

The same migration makes event/task/schedule/settings mutations and attendance previews acquire the workspace lock before authorization, request-key lookup and validation. Membership administration and attendance commit/reversion already use that lock. This intentionally serializes writes within a small-team workspace; unrelated workspaces use different locks. RPC names, arguments and response types are unchanged, so the existing typed application API needs no changes.

Verification: **125 pgTAP checks plus 39 additional reliability assertions** (the runner prints 48 passes, including nine pgTAP file groups); 69 app tests, lint and production build pass. Existing Fast Refresh and bundle-size warnings remain. Migration 0016 is additive and replaces functions without rewriting saved rows.

## Limits and remaining release checks

The reliability Python harness alone restores on the same PostgreSQL server. The separate `test:recovery` harness now establishes fresh local roles/services, restored-user email-code sign-in via Mailpit and file-byte recovery. Neither proves remote SMTP or a durable production backup destination. The hosted backup API did not list recoverable backup records; an operator must establish and verify a database plus Storage backup schedule/destination.

Capacity fixtures cover 5,000-row new and overlapping imports, not the entire 500-event/10,000-identity envelope or concurrent workspace throughput. Re-measure on hosted staging through its HTTP/auth path; no hosted staging instance was observed during this session. Hosted production security and browser acceptance evidence is in [DEPLOYMENT.md](DEPLOYMENT.md#production-verification--2026-10-02).
