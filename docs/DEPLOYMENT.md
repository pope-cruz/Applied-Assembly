# Deployment plan and manual runbook

This is a manual path for a **Vercel static frontend + managed Supabase** installation. Brie serves the public page at `/` and the organizing app at `/app`. The browser calls Supabase directly. The assistant MCP server and optional invitation email run as Supabase Edge Functions. `vercel.json` makes direct visits and reloads of `/app/...` routes serve the React app.

Production is live at [brie.pope.dev](https://brie.pope.dev). Hosted project settings are managed separately from this repository. Keep credentials, owners, SMTP settings, and backup policy in a private operator record.

## Monitoring setup — 2026-10-27

[PR #43](https://github.com/pope-cruz/brie/pull/43) is merged and its `5d7bcdb` production deployment is assigned to `brie.pope.dev`. All four [hosted CI jobs](https://github.com/pope-cruz/brie/actions/runs/40623710308) passed. Production application migrations through `0073` were applied after private schema/data backups; the restricted statistics recorder works independently of installation-specific table grants. The hourly `brie-hourly-workspace-activity` job runs at minute 7; the existing daily cleanup job remains active.

The existing Sentry project is `popecruz/brie`. IP storage prevention and default scrubbing are enabled. Its DSN, organization/project slugs, and limited source-map upload token are configured in Vercel Production; the token is a build secret. Web Analytics uses the included Hobby plan. The assistant and invitation functions were updated to versions 6 and 4 and both reject unauthenticated requests with HTTP 401.

Live acceptance passed: [synthetic Sentry issue BRIE-1](https://popecruz.sentry.io/issues/7815898939/) received the correct release and a mapped SDK source frame, with synthetic query/fragment markers absent from its URL. The test issue is resolved. Vercel recorded the test page view as `/`; the analytics script returns 200. Deep links return 200, missing assets and public source maps return 404, and security headers are present. [RELEASE_STATUS.md](RELEASE_STATUS.md) is the current handoff and prioritized follow-up list.

## Open release items

Updated 2026-10-27. Remaining items need an operator, a maintainer or a physical device. Check an item off when its evidence is recorded, and link that evidence.

- [ ] **Real inbox delivery.** Sign in with an address you can read, then send an invitation to it. Confirm that the code email and the invitation email both arrive, and that the invitation link opens `/app/invite/<token>` on the production host. Earlier production checks used intercepted codes. See [Invitation email](#invitation-email).
- [ ] **Physical iPhone PDF.** On an iPhone in Safari, download a run-of-show PDF and an event attachment. Then open and share each one. Automated WebKit coverage passes but does not exercise the device viewer or share sheet.
- [ ] **Hosted 5,000-row timing.** Create a hosted staging project (none was observed). Then import, commit and re-import the fictional 5,000-row file through its HTTP/Auth path. Record repeated timings and distinct attendance. Current figures are local single samples, not p95; see [DATA_RELIABILITY.md](DATA_RELIABILITY.md).
- [ ] **Durable off-host backups.** Choose a database and Storage backup destination, schedule and retention. Then rehearse a restore from it into a separate project with real email-code sign-in. The backup API listed no records and PITR is disabled; see [OPERATIONS.md](OPERATIONS.md#backup-and-restore).
- [ ] **License and assets.** Choose Brie's repository license. Decide how to handle the missing exact-version notices for `fontkit@2.0.4`, `brotli@1.3.3`, `dfa@1.2.0` and `react-remove-scroll-bar@2.3.8`. See [LICENSING.md](LICENSING.md).
- [x] **Confirm the current frontend deployment and custom domain.** Superseded by the verified PR #43 release above, which includes PR #30. Vercel confirms the production deployment and the `brie.pope.dev` assignment. Real inbox delivery and physical-device acceptance remain separate open items.

Closed on 2026-10-04: hosted CI for PR #30 passed all four jobs, including the full WebKit suite. An earlier local WebKit workspace-creation timeout traced to host memory pressure rather than an app hang; see [TESTING.md](TESTING.md#automated-browser-suites).

## PR verification — 2026-10-04

Verified [PR #30](https://github.com/pope-cruz/brie/pull/30) at `b8db4ded14c20817098e839ee9c0ac7b378227c2`:

- Refreshed local lint, unit tests (340 passed across 38 files), and production build. Lint retains 11 existing Fast Refresh warnings; the build retains bundle-size warnings.
- All four jobs passed in the [October 4 CI run](https://github.com/pope-cruz/brie/actions/runs/37226356647): lint/unit/build; migrations, database tests and reliability; public/collaboration browser flows and MCP; and separate-instance Auth/file recovery. Browser results were 18 public, 25 Chromium release, and 21 WebKit release tests; all 11 MCP tests passed.
- The CI recovery job restored fictional Auth/application rows, signed in restored users through Mailpit, and verified separately restored Storage bytes and member restrictions. These jobs use isolated local Supabase stacks on GitHub runners.

Production deployment of this PR has not been independently verified. Remaining work is tracked in [Open release items](#open-release-items). The historical production checks below apply to `e573372`.

## Production verification — 2026-10-02

Verified the live installation at the final HTTPS origin with isolated fictional accounts, workspaces, drafts and files. All generated hosted fixtures and OAuth clients were removed afterward. Existing events, assistant connections and the pending OpenAI proposal were left intact. No frontend deployment or application migration was performed in this session.

- Repository HEAD and `origin/main` were `e573372098b6550de07525c0ab0aa68cc1c5f90e`. GitHub reports a [successful Vercel deployment](https://vercel.com/pgc9002-3129s-projects/brie/61EgzLBCnZy3Kikhx82cgJgFip39) for that commit and three passing [CI jobs](https://github.com/pope-cruz/brie/actions/runs/37073594285). The verification/focus-fix changes described below are now committed in PR #30 and pass hosted CI; their production deployment remains unverified. See the [October 4 PR verification](#pr-verification--2026-10-04).
- The homepage returned HTTP 200; direct `/app/...` routes loaded. The existing Claude connection read workspace/event plans and proposed drafts. The existing OpenAI proposal (13 to-dos, 9 schedule items, 6 assumptions, two citations) remained pending.
- Linked hosted migration history matches the repository through `0065_assistant_oauth.sql`. The `mcp` function is version 4 and `send-invitation` is version 3, both with gateway `verify_jwt=false`. Auth uses `public.assistant_access_token_hook`; the dedicated `brie_assistant` database role is `NOLOGIN`. The private `event-files` bucket has a 25 MB limit.
- Actual hosted OAuth registration, PKCE authorization-code exchange, hook-generated role/audience claims, MCP reads/drafts, read-only proposal denial, direct Data API and private Storage denial, refresh, and access/refresh denial after revocation passed. Discovery works; unauthenticated MCP requests return 401.
- A fictional draft was proposed through MCP and reviewed in the production browser: title/date edits, dropped to-do/schedule items, acceptance, correct relative due dates, unassigned tasks, briefing, retained citations, accepted receipt, and assistant activity all passed.
- Fictional accounts authenticated through hosted Auth; invitation creation/acceptance and workspace isolation passed. At 375px, a member read the event and opened a signed attachment with matching bytes; attendance/admin writes and outsider Storage access were denied.
- **Production operations change:** enabled `pg_cron` and scheduled the active `brie-daily-import-cleanup` job at `15 3 * * *` (03:15 UTC daily), calling both `purge_expired_previews()` and `purge_expired_import_sources()`. This verification was not wholly read-only.
- Hosted Auth configuration has six-digit OTP, confirmations enabled, the final origin as Site URL, and Resend SMTP on port 465. Browser sign-in used a generated test OTP through the real verification flow; no email was sent to fictional inboxes. This proves the hosted verification flow, not real inbox code/invitation delivery.

Full local recovery now passes on distinct Supabase instances, including restored Auth identities, actual Mailpit code sign-in, application rows, separately backed-up Storage bytes, and member restrictions; see [OPERATIONS.md](OPERATIONS.md#backup-and-restore). The 5,000-row browser measurements are local only.

Remaining external acceptance: real inbox code/invitation delivery, physical iPhone/Safari PDF behavior, 5,000-row timing on hosted staging, a durable off-host database and Storage backup destination/schedule, and the maintainer license decision. No hosted staging project/branch was observed. The backup API reported no listed backup records and PITR disabled; that does not establish a durable recovery policy. The connected Vercel account could not independently confirm the custom-domain deployment assignment. See [LICENSING.md](LICENSING.md) for the dependency/font review.

## Plan

| Stage | Owner action | Done when |
| --- | --- | --- |
| 1. Release check | Run the checks below and resolve the open release items | Local build, database tests, release browser flow, license and asset decision are recorded |
| 2. Staging | Create a separate Supabase project and stable staging site | A new user and an invited teammate can sign in by code and link, then complete the release demonstration |
| 3. Production backend | Create the production Supabase project, apply migrations, configure Auth/SMTP, backups and cleanup | Schema is current; real inbox receives the code; backup and restore procedure is rehearsed |
| 4. Production frontend | Import the repo into Vercel, set production browser values, attach the final domain | `/` and direct `/app/...` URLs load over HTTPS |
| 5. Go live | Repeat sign-in, invitation, permission and attendance checks on the final origin | The operator signs off and records the deployed commit and project settings |

Use separate Supabase projects for staging and production. If Vercel Preview deployments will run the app, point Preview variables at staging. A stable staging domain is easier to allowlist than every temporary preview URL. Do not let a preview build point at production data.

## 1. Prepare and check the release

From the repository root:

```bash
npm ci
npm run lint
npm test
npm run build
```

On a machine with Docker and the Supabase CLI, use a **disposable** local stack to replay every migration and run the database and browser checks in [SETUP.md](SETUP.md) and [TESTING.md](TESTING.md). `supabase db reset` erases that local stack's saved data:

```bash
supabase start
supabase db reset
supabase test db
npm run test:reliability
npm run test:recovery
npm run test:e2e:release
npm run test:e2e:webkit
```

The release browser suite requires Mailpit and may skip when the stack is unavailable. Confirm that it actually ran and passed. Finish the [open release items](#open-release-items). The full local separate-instance rehearsal passes; it does not prove the production backup destination or remote SMTP.

## 2. Create the Supabase project and apply the schema

1. In the [Supabase dashboard](https://supabase.com/dashboard), create a project for the target environment. Save its project reference, database password, project URL, and **publishable** API key in the private operator record. The browser may use a publishable key even though the current variable is named `VITE_SUPABASE_ANON_KEY`; a legacy `anon` key also works. Never use a secret or `service_role` key in a `VITE_` variable.
2. Install or update the [Supabase CLI](https://supabase.com/docs/guides/local-development/cli/getting-started). In this repo, sign in and link to the **target** project. Check the project reference before any push:

   ```bash
   supabase login
   supabase link --project-ref <target-project-ref>
   supabase migration list
   supabase db push --dry-run
   ```

3. Review the pending migration list. On a new project it should include this repo's `supabase/migrations/` files through `0073_operator_recorder_permissions.sql`. For an existing project, take a recoverable backup first. Apply only after confirming the target:

   ```bash
   supabase db push
   supabase migration list
   ```

4. Do not run `supabase db reset` against a hosted project. Do not use `--include-seed` for production. Do not edit the hosted schema by hand; add a migration to the repo for future changes. The local `supabase/config.toml` Auth settings and local HTML templates are **not** installed on a managed project by `db push`; configure them in the dashboard as described next.

If migration history differs from the repository, stop and compare it before using any repair command. One person should push migrations at a time.

## 3. Configure Auth and sign-in email

In the target Supabase project's **Authentication** settings:

1. Under **Providers → Email**, enable email sign-in and allow new users to sign up. Brie creates accounts through `signInWithOtp` and then creates a workspace in the app. Keep email verification enabled for production and test a brand-new account as well as a returning account. The local stack has different confirmation settings.
2. Under **URL Configuration**, set **Site URL** to `https://<exact-app-host>/app`. Add a redirect URL that matches `https://<exact-app-host>/app/sign-in?return=...`; the current local configuration uses `https://<exact-app-host>/app/sign-in?**`. Add the plain `/app/sign-in` URL if the dashboard requires it. Use the exact trusted host, including any staging host; avoid a broad wildcard over unrelated domains. The app constructs the redirect from `window.location.origin`, and the final route may include an invitation token or query string. Test an emailed link from a nested route to confirm the allowlist works.
3. Under **Emails → SMTP Settings**, connect a real sender, verify its sending domain with the provider, and set the sender address/name. New Free projects cannot edit hosted email templates while using Supabase's built-in sender. The built-in sender is restricted and unsuitable for real users. Store SMTP credentials in Supabase, never in Vercel or Git.
4. Under **Email Templates**, set both **Magic Link / OTP** and **Confirm signup** to the content of [`supabase/templates/magic_link.html`](../supabase/templates/magic_link.html). It contains `{{ .Token }}` for the six-digit code and no clickable verification link, so email security scanners cannot consume the link before the user sees it. Set an appropriate subject such as “Your Brie sign-in code.” These dashboard changes are separate from the local template files. Set the hosted Email OTP length to six; `supabase db push` does not apply either setting. Review Auth email rate limits and expiry; the app waits 60 seconds before resend.
5. From the deployed origin, request a code at `/app/sign-in` and verify it in the form. Repeat for a newly invited address and confirm that sign-in returns to `/app/invite/<token>`.

After the first Vercel deployment gives you its assigned `*.vercel.app` origin, add that exact HTTPS origin to the Auth redirect list and use it for the first sign-in check. Before switching to a custom domain, add the final HTTPS origin to the redirect list, set Site URL to the final `/app` URL, and repeat the code/link checks on the final domain. Remove obsolete origins when no longer needed.

### Invitation email

Owners' invitations are emailed by the `send-invitation` Edge Function through Resend. It creates the invitation with the same `create_invitation` command the app uses, so only owners can send. Without it, the app still creates the invitation and asks the owner to copy the link.

1. Create a Resend API key with sending access only. Use a verified sending domain; Resend's `onboarding@resend.dev` sender only delivers to the Resend account's own address.
2. Set the function's secrets. `APP_ORIGIN` is the app's HTTPS origin used in the emailed link; the function never trusts a request's origin outside local development.

   ```bash
   supabase secrets set RESEND_API_KEY=<key> APP_ORIGIN=https://<exact-app-host> INVITE_FROM="Brie <invites@<verified-domain>>"
   ```

3. Deploy it with `supabase functions deploy send-invitation`.
4. Invite an address you can read and confirm the email arrives and its link opens `/app/invite/<token>` on the app host. The function skips email (but still returns the link) after 30 invitations from one owner in an hour; failures are logged under **Edge Functions → send-invitation → Logs**.

### Assistant (MCP) server

Cloud assistants connect with browser sign-in. Users add the server URL from **Assistant access**, choose Connect in their assistant, sign in with their Brie email, choose one workspace and approve read-only or draft access. Manual keys remain available under **Terminal or manual key setup**.

Supabase Auth handles OAuth registration, PKCE, authorization codes, access tokens and refresh. Brie stores a workspace grant and enforces the creator's current role, expiry and revocation on every request. **Install the token hook before enabling OAuth:** OAuth tokens would otherwise inherit a normal signed-in user's permissions. Migration 0065 also installs a Data API pre-request guard; if you already have a custom pre-request function, combine the guards before applying this migration.

1. Apply migrations through `0065_assistant_oauth.sql`.
2. In **Authentication → Hooks**, enable the Custom Access Token hook `public.assistant_access_token_hook`. Check that normal email sign-in still works. This hook gives OAuth tokens the `brie_assistant` role, the canonical MCP audience and an immutable connection ID. Do not enable OAuth until the hook is active.
3. Use an asymmetric JWT signing key (ES256 or RS256) so the function can verify the assistant token through JWKS.
4. In **Authentication → OAuth Server**, enable OAuth and dynamic registration. Set the authorization path so that **Site URL + path** is exactly `https://<app-host>/app/connect-assistant`. With the existing Site URL ending in `/app`, the path is `/connect-assistant`.
5. Deploy `mcp` without the gateway JWT check: `supabase functions deploy mcp --no-verify-jwt`. Set `MCP_PUBLIC_URL` to the exact public `https://<project-ref>.supabase.co/functions/v1/mcp` address (use the same origin as the Auth JWT issuer; verify this when using a custom Supabase domain); set `APP_ORIGIN` to the app origin for draft review links. Neither value is secret.
6. From a cloud assistant that supports remote MCP OAuth, add that URL, connect and complete email-code sign-in. Confirm the approval page shows the assistant's name, callback address, workspace and permissions. Ask for upcoming events and confirm activity appears in Brie. Test read-only and draft access separately.
7. Revoke the connection in Brie and verify an existing access token fails on its next request. Reconnecting must require a new workspace approval; if another workspace owner revoked it, its creator can use **Reset sign-in** on the revoked connection before reconnecting. Recheck direct Data API and private Storage denial with an OAuth token on the hosted installation.

The protected resource document is at `<server-url>?metadata=resource`, advertised in `WWW-Authenticate` on 401. It points to `<supabase-origin>/auth/v1`; Supabase publishes the authorization server metadata. The official MCP SDK covers this discovery in the local integration suite. Tokens are never forwarded to app RPCs: the function validates signature, expiry, issuer, audience, role and connection ID, then calls only service-role assistant entry points. Existing key connections still use `assistant_check`/`assistant_call`.

The OAuth Server feature is currently beta. Hosted dashboard settings and Auth hooks are not applied by `supabase db push`. Repeat this connection test on the intended cloud client before treating a deployment as complete. See [Supabase's OAuth setup](https://supabase.com/docs/guides/auth/oauth-server/getting-started) and [MCP guide](https://supabase.com/docs/guides/auth/oauth-server/mcp-authentication).

## 4. Deploy the frontend with Vercel

1. In [Vercel](https://vercel.com/new), import this Git repository. Set **Framework Preset** to Vite and **Root Directory** to the repository root. Use `npm run build` as the build command and `dist` as the output directory. The repo's Node checks use Node 24; select Node 24 for the Vercel project as well.
2. Add these project environment variables for the **Production** environment before the build:

   | Name | Value | Exposure |
   | --- | --- | --- |
   | `VITE_SUPABASE_URL` | `https://<target-project-ref>.supabase.co` | Public browser value |
   | `VITE_SUPABASE_ANON_KEY` | Target project's publishable key (`sb_publishable_...`) | Public browser value |

   Optional, for error reports (see [Error reports and page views](#error-reports-and-page-views)):

   | Name | Value | Exposure |
   | --- | --- | --- |
   | `VITE_SENTRY_DSN` | The Sentry project's DSN | Public browser value |
   | `SENTRY_AUTH_TOKEN` | Sentry auth token with release and source map upload access | **Build secret**, never `VITE_` |
   | `SENTRY_ORG`, `SENTRY_PROJECT` | Sentry organization and project slugs | Build only |

   Set Preview to the staging project's values if previews need working sign-in. Vite embeds `VITE_` values into the built JavaScript; changing them in Vercel requires a new deployment. Never add a Supabase secret/service-role key, database password, or SMTP credential to this frontend project.
3. Deploy the selected commit. Vercel's Git integration can deploy later commits automatically; that does **not** apply database migrations or copy Auth settings. Coordinate schema changes before merging frontend code that requires them.
4. Open the assigned HTTPS URL. Check `/` and `/app/sign-in`, then paste a nested app URL into a fresh tab and reload it. The rewrite in `vercel.json` must serve the SPA while preserving the URL. A missing file under `/assets/` must return 404, not the app: that is how a tab left open across a deploy notices and reloads onto the new build.

   `vercel.json` also sets a Content Security Policy. It allows browser connections only to this origin, `*.supabase.co` and `*.sentry.io`. If the app uses a custom Supabase domain, add it to `connect-src` before deploying, or sign-in will fail. The policy blocks the Vercel Toolbar on preview deployments; that is expected. `frame-ancestors 'none'` and `X-Frame-Options: DENY` stop other sites from framing the app, including the assistant approval page.
5. Add the final domain under Vercel **Domains**, complete its DNS instructions, wait for HTTPS to work, and update Supabase Auth URLs as above. Recheck on the final host.

If you host the static `dist/` directory elsewhere, configure that host to serve `index.html` for `/app` and `/app/*`, retain the public `/` page, and set the two `VITE_` variables **at build time**. Do not copy the local `.env.local` into a deployed site.

## 5. Operate and verify

In the Supabase dashboard, create a daily **Integrations → Cron** SQL job that runs:

```sql
select public.purge_expired_previews();
select public.purge_expired_import_sources();
```

These functions are restricted from browser roles. Monitor job failures.

Create a second, hourly job for [operator statistics](OPERATIONS.md#statistics), so a day of work is recorded before a later edit replaces its timestamps:

```sql
select ops.record_workspace_activity();
```

Production uses the `brie-hourly-workspace-activity` job at minute 7 of every hour. Configure database backups and retention appropriate to the real data, and rehearse a restore into a separate project or instance with actual email-code sign-in. [OPERATIONS.md](OPERATIONS.md) has the data recovery and scoped erasure notes.

Before inviting real users, run the [release demonstration](TESTING.md) on the deployed origin with fictional data: new owner sign-in and workspace creation; organizer/member invitations; member permission boundaries; event/task/schedule; attendance import and reversion; direct deep links; sign-out and return. Verify the production SMTP sender and final domain, and record the deployed Git commit plus migration list. The local CI workflow checks code and migrations but does not deploy them.

For later releases: back up production, apply and verify new migrations, deploy the matching frontend build, then repeat the focused sign-in and workflow checks. If a frontend deployment fails, use Vercel's deployment history to return to the previous build. A frontend rollback does not roll back database migrations, so keep migrations compatible with the previous build until the release is stable.

## Error reports and page views

Both are optional and off until configured. Neither records names, emails, IP addresses, or screen recordings; see [OPERATIONS.md](OPERATIONS.md#error-reports-and-page-views) for exactly what leaves the browser.

**Sentry (errors).** Create a Sentry project for a browser JavaScript app. In its settings, turn on **Prevent storing of IP addresses**. Add `VITE_SENTRY_DSN` to the Vercel Production environment, and `SENTRY_AUTH_TOKEN`, `SENTRY_ORG` and `SENTRY_PROJECT` so the build uploads source maps and then deletes them from `dist/`. Redeploy. To confirm, open the browser console on the deployed site and run `setTimeout(() => { throw new Error('Sentry check') })`; the error should appear in Sentry with the page path and no query string. Errors are reported only from production builds. Reported: crashes caught by the app's error screen, uncaught errors, and database errors the app didn't expect (not refusals such as `FORBIDDEN` or `CONFLICT`, and not dropped connections).

**Vercel Web Analytics (page views).** In the Vercel project, open **Analytics** and enable Web Analytics, then redeploy. The app sends page views only on Vercel builds (`VITE_VERCEL_ENV` is set by Vercel), with ids collapsed to `:id` so pages group together. The Hobby plan includes page views; custom events need Pro.

**Edge Functions.** The `mcp` function logs requests it couldn't complete, with the tool and workspace, under **Edge Functions → mcp → Logs**. `send-invitation` already logs failed email sends.

## Historical production backlog — 2026-09-30

On 2026-09-30 the hosted project was recorded as having migrations only through `0025`, while the repository had `0026`–`0063` (attendance export and mixed imports, attendance history, venues, venue comparison, planning contract, assistant keys, and draft plans). The linked migration list was not inspected during that September session. This historical snapshot is superseded by the [October 2 production verification](#production-verification--2026-10-02), which inspected linked history through `0065` and verified the hosted Claude read/draft flow. Do not treat the old pending set as the current backlog.

For any remaining backend or deployment work, first inspect the current state. Order matters, because a frontend rollback does not undo migrations:

1. Back up production. Then run `supabase migration list --linked` and confirm the pending set against the current repository, now through `0065`.
2. If migrations are pending, review the dry run before `supabase db push`, then run `supabase migration list --linked` again.
3. Add `select public.purge_expired_import_sources();` to the daily cron job (section 5) if it isn't there yet.
4. Verify the **Assistant (MCP) server** settings above against the hosted configuration. Update settings or deploy the function with `--no-verify-jwt` only when required by a reviewed change.
5. Deploy or promote the matching frontend if a release is pending. Then, with fictional data, complete the remaining sign-in and permission checks, including revoking a test key and confirming it gets 401.

Migration `0064_event_attachments.sql` (event files and links) also creates the private Storage bucket `event-files` (25 MB per file) and its two `storage.objects` policies. Verify its migration record and confirm under Storage in the dashboard that the bucket exists and is not public, then upload a fictional file on a test event and open it as a member. Seeing the upload controls alone does not verify Storage enforcement.

## References

- [Supabase database migrations](https://supabase.com/docs/guides/deployment/database-migrations) and [deployment environment management](https://supabase.com/docs/guides/deployment)
- [Supabase email OTP](https://supabase.com/docs/guides/auth/auth-email-passwordless), [email templates](https://supabase.com/docs/guides/auth/auth-email-templates), [custom SMTP](https://supabase.com/docs/guides/auth/auth-smtp), and [API keys](https://supabase.com/docs/guides/getting-started/api-keys)
- [Supabase Cron](https://supabase.com/docs/guides/cron) and [production checklist](https://supabase.com/docs/guides/deployment/going-into-prod)
- [Vercel Vite SPA routing](https://vercel.com/docs/frameworks/frontend/vite), [Git deployments](https://vercel.com/docs/git), and [environment variables](https://vercel.com/docs/environment-variables)
