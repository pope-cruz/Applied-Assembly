# Applied Assembly — release status and next steps

Updated October 27, 2026. This is the current handoff; older dated verification notes remain historical evidence.

## This release

The latest main branch includes the Applied Assembly rebrand and refreshed landing, shared and reorderable to-dos, sorting/filtering, @-assignment, and attachment renaming. [PR #43](https://github.com/pope-cruz/brie/pull/43) is merged. Its merge commit `5d7bcdb` is deployed to `brie.pope.dev` in the [production deployment](https://vercel.com/pgc9002-3129s-projects/brie/2zyw6K614RcoEgjHd2PUtp7fwXZz).

| Area | Result |
| --- | --- |
| Error monitoring | Existing `popecruz/brie` Sentry project connected in Vercel Production; limited source-map credential stored as a build secret; IP storage prevention enabled. Synthetic production exception [BRIE-1](https://popecruz.sentry.io/issues/7815898939/) arrived with the correct release and a mapped SDK source frame. The received URL excluded the synthetic query/fragment markers. The test issue is resolved; its evidence remains available. Public `.map` requests return 404. |
| Page views | Included Hobby Web Analytics enabled; its live script returns HTTP 200 and the dashboard recorded the production test visit as `/`. URLs lose queries, fragments, invitation tokens, and page-specific IDs. |
| Private statistics | Production migrations current through `0073`; weekly activity, activation, and retention available in the private `ops` schema. Hourly recorder active at minute 7. Browser roles cannot read the schema or run the recorder. |
| Deployment recovery | Friendly route errors and a single automatic reload for stale chunks, with loop protection. Missing assets return 404. Landing and organizing app load separately. |
| Privacy and security | Reports exclude console/DOM breadcrumbs, request payloads, server error text, and private Storage paths. Security headers permit the app's Supabase connection. Critical/high/moderate dependency audit findings cleared; three low findings remain in the development-only shadcn CLI. |
| Backend | Assistant function v6 and invitation function v4 deployed with existing authentication settings preserved. Both return HTTP 401 to unauthenticated requests. |
| Backups | Private schema/data snapshots saved before production migrations. These snapshots do not establish a scheduled off-host recovery policy or back up Storage file bytes. |

## Verification

- 379 unit tests, lint, and production build pass. Existing Fast Refresh/ref warnings and large PDF bundle warnings remain.
- 20 public browser checks and all 20 local Chromium release-demonstration scenarios pass. Assistant approval, proposal review, import capacity, and accessibility scenarios also passed.
- All 11 MCP/OAuth protocol tests pass.
- All database suites and 78 reliability assertions pass, including independent writes, overlapping 5,000-row imports, permissions, and restore verification. The statistics suite includes 18 assertions.
- All four jobs passed in the [final hosted CI run](https://github.com/pope-cruz/brie/actions/runs/40623710308) at `83ea9ee`: code/build, migrations/reliability, separate-instance Auth/Storage recovery, and browser/MCP coverage. Browser totals: 20 public, 25 Chromium release, and 21 WebKit release checks; all 11 protocol tests also passed.
- Local WebKit timed out while loading during the long planning scenario. Keep this observation separate from the hosted Safari-engine result and from a physical iPhone check.

## To do, in order

1. **Make backups durable — operator.** Choose an off-host destination, schedule, retention, and cost limit for both PostgreSQL and private Storage files. Rehearse recovery into a separate project. The passing isolated restore test is useful evidence, but not a production backup service.
2. **Check real inbox delivery — operator.** On the live domain, receive a sign-in code and a teammate invitation in inboxes the operator controls. Confirm the invitation returns to its intended page. Automated Mailpit tests do not establish real SMTP delivery.
3. **Check physical iPhone downloads — device owner.** In Safari, download, open, and share a run-of-show PDF and an event attachment. Hosted WebKit tests cannot exercise the device viewer or share sheet.
4. **Finish distribution decisions — maintainer.** Choose the repository's own license and resolve the exact-version dependency notice gaps in [LICENSING.md](LICENSING.md). The old vineyard image has already been removed; the current event photo is recorded as supplied by the maintainer.
5. **Optional next engineering work.** Measure 5,000-row imports on hosted staging before making hosted performance claims; address the three low development-tool advisories when a compatible fix exists; split PDF bundles if real use shows slow first exports.

## Product work after release

The recommended next slice remains **event outcomes under After**: record the projects, talks, or workshops produced by an event. Then add a shared record of mentors, speakers, and sponsors, and carry that context into the next assistant draft. Co-hosting and judging remain parked. See [POST_MVP_ROADMAP.md](POST_MVP_ROADMAP.md).

## Where to operate it

- [Live app](https://brie.pope.dev/app)
- [Sentry issues](https://popecruz.sentry.io/issues/?project=4512314354368512)
- [Vercel analytics](https://vercel.com/pgc9002-3129s-projects/brie/analytics)
- [Deployment runbook](DEPLOYMENT.md) and [operations](OPERATIONS.md)

Credentials stay in the hosting/provider settings and private operator records. No credential is stored in this handoff.
