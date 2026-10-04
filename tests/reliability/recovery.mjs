// Full local Supabase recovery: distinct containers, volumes, roles and services.
// Only isolated fictional source data is backed up. Never accepts a production URL.
import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import { createHash, randomBytes, randomUUID } from 'node:crypto'
import { cpSync, mkdtempSync, readFileSync, rmSync, writeFileSync, mkdirSync } from 'node:fs'
import { resolve } from 'node:path'
import { createClient } from '@supabase/supabase-js'

const root = resolve(import.meta.dirname, '../..')
// Colima mounts the user's workspace, but may not mount macOS's system tmpdir.
mkdirSync(resolve(root, '.context'), { recursive: true })
const scratch = mkdtempSync(resolve(root, '.context/brie-recovery-'))
const suffix = randomUUID().slice(0, 8)
const instances = []
const pass = (message) => console.log(`PASS ${message}`)
const hash = (bytes) => createHash('sha256').update(bytes).digest('hex')
const run = (bin, args, input, cwd = root) => execFileSync(bin, args, { input, cwd, encoding: 'utf8', maxBuffer: 32 * 1024 * 1024, timeout: 180_000, stdio: ['pipe', 'pipe', 'pipe'] })
const sql = (instance, statement) => run('docker', ['exec', '-i', `supabase_db_${instance.id}`, 'psql', '-XqAt', '-v', 'ON_ERROR_STOP=1', '-U', 'postgres', '-d', 'postgres'], statement).trim()
const rpc = async (client, name, args) => {
  const result = await client.rpc(name, args)
  assert.equal(result.error, null, `${name}: ${result.error?.message}`)
  return result.data
}
async function start(name, port) {
  const dir = resolve(scratch, name)
  const id = `brie_recovery_${suffix}_${name}`
  mkdirSync(resolve(dir, 'supabase'), { recursive: true })
  for (const folder of ['migrations', 'templates']) cpSync(resolve(root, 'supabase', folder), resolve(dir, 'supabase', folder), { recursive: true })
  let config = readFileSync(resolve(root, 'supabase/config.toml'), 'utf8').replace('project_id = "brie"', `project_id = "${id}"`)
  for (let i = 0; i < 6; i++) config = config.replaceAll(String(54321 + i), String(port + i))
  writeFileSync(resolve(dir, 'supabase/config.toml'), config)
  const instance = { id, dir }
  instances.push(instance)
  console.log(`Starting isolated ${name} instance`)
  // Template mounts are resolved from the CLI working directory, not --workdir.
  run('supabase', ['start', '--exclude', 'studio,postgres-meta,realtime,imgproxy,logflare,vector,supavisor,edge-runtime'], undefined, dir)
  run('docker', ['exec', `supabase_kong_${id}`, 'test', '-f', '/home/kong/templates/email/magic_link.html'])
  const status = JSON.parse(run('supabase', ['status', '-o', 'json'], undefined, dir))
  assert.equal(new URL(status.API_URL).hostname, '127.0.0.1')
  instance.status = status
  return instance
}
function snapshot(instance) {
  const tables = sql(instance, "select tablename from pg_tables where schemaname='public' order by tablename").split('\n').filter(Boolean)
  const rows = tables.map((table) => sql(instance, `select coalesce(jsonb_agg(x order by x::text),'[]') from (select to_jsonb(t) x from public."${table}" t) s`))
  for (const table of ['users', 'identities']) rows.push(sql(instance, `select coalesce(jsonb_agg(x order by x::text),'[]') from (select to_jsonb(t) x from auth.${table} t) s`))
  return hash(JSON.stringify(rows))
}
async function otpLogin(instance, email) {
  const app = createClient(instance.status.API_URL, instance.status.ANON_KEY, { auth: { persistSession: false, autoRefreshToken: false } })
  assert.equal((await app.auth.signInWithOtp({ email, options: { shouldCreateUser: false } })).error, null)
  const mailUrl = `http://127.0.0.1:${new URL(instance.status.API_URL).port * 1 + 3}`
  for (let attempt = 0; attempt < 40; attempt++) {
    const response = await fetch(`${mailUrl}/api/v1/search?query=${encodeURIComponent(`to:${email}`)}&limit=10`)
    const messages = (await response.json()).messages ?? []
    if (messages[0]) {
      const mail = await (await fetch(`${mailUrl}/api/v1/message/${messages[0].ID}`)).json()
      const code = /\b(\d{6})\b/.exec(`${mail.Text ?? ''} ${mail.HTML?.replace(/<[^>]+>/g, ' ') ?? ''}`)?.[1]
      assert.ok(code, 'Restored instance delivers a six-digit code')
      assert.equal((await app.auth.verifyOtp({ email, token: code, type: 'email' })).error, null)
      return app
    }
    await new Promise((resolve) => setTimeout(resolve, 250))
  }
  throw new Error('Restored instance did not deliver an email code to Mailpit')
}
let failure
try {
  const source = await start('source', 55321)
  const app = createClient(source.status.API_URL, source.status.ANON_KEY, { auth: { persistSession: false, autoRefreshToken: false } })
  const email = `recovery-owner-${suffix}@example.test`
  const password = randomBytes(24).toString('hex')
  assert.equal((await app.auth.signUp({ email, password })).error, null)
  const workspace = (await rpc(app, 'create_workspace', { p_name: 'Fictional recovery rehearsal', p_timezone: 'UTC', p_display_name: 'Rehearsal owner', p_request_key: randomUUID() })).workspace.id
  const event = await rpc(app, 'create_event', { p_workspace_id: workspace, p_title: 'Recovery dinner', p_description: '', p_location: '', p_starts_at: '2026-11-12T18:00:00Z', p_ends_at: '2026-11-12T20:00:00Z', p_timezone: 'UTC', p_lead_membership_id: null, p_request_key: randomUUID() })
  await rpc(app, 'save_task', { p_workspace_id: workspace, p_task_id: null, p_event_id: event.id, p_title: 'Restored caterer task', p_notes: '', p_due_date: '2026-11-05', p_assignee_membership_id: null, p_status: 'todo', p_expected_version: null, p_request_key: randomUUID() })
  await rpc(app, 'save_segment_people', { p_workspace_id: workspace, p_event_id: event.id, p_segment_id: null, p_title: 'Restored doors', p_starts_at: '2026-11-12T18:00:00Z', p_ends_at: '2026-11-12T18:30:00Z', p_person_ids: [], p_instructions: '', p_ack_warnings: false, p_expected_version: null, p_request_key: randomUUID() })
  const receipts = []
  for (const names of [['Ada', 'Bo'], ['Bo', 'Cy']]) {
    const preview = await rpc(app, 'prepare_attendance_import', { p_workspace_id: workspace, p_event_id: event.id, p_file_label: 'fictional.csv', p_file_hash: hash(names.join(',')), p_parser_version: 'brie-csv-1', p_mapping: {}, p_rows: names.map((name, i) => ({ name, email: `${name.toLowerCase()}@example.test`, rowNumber: i + 2 })), p_blank_count: 0 })
    receipts.push(await rpc(app, 'commit_attendance_import', { p_preview_id: preview.id, p_skip_invalid_ack: false, p_idempotency_key: randomUUID() }))
  }
  const impact = await rpc(app, 'preview_revert_import', { p_workspace_id: workspace, p_batch_id: receipts[0].id })
  await rpc(app, 'revert_attendance_import', { p_workspace_id: workspace, p_batch_id: receipts[0].id, p_expected_batch_version: impact.batchVersion, p_expected_attendance_version: impact.attendanceVersion })
  const memberEmail = `recovery-member-${suffix}@example.test`
  const member = createClient(source.status.API_URL, source.status.ANON_KEY, { auth: { persistSession: false, autoRefreshToken: false } })
  assert.equal((await member.auth.signUp({ email: memberEmail, password: randomBytes(24).toString('hex') })).error, null)
  const invite = await rpc(app, 'create_invitation', { p_workspace_id: workspace, p_email: memberEmail, p_role: 'member' })
  await rpc(member, 'accept_invitation', { p_token: invite.token })
  const attachmentId = randomUUID()
  const path = `${workspace}/${event.id}/${attachmentId}/fictional.txt`
  const bytes = Buffer.from('Fictional recovery file: caterer order 42.\n')
  assert.equal((await app.storage.from('event-files').upload(path, bytes, { contentType: 'text/plain' })).error, null)
  await rpc(app, 'add_event_attachment', { p_workspace_id: workspace, p_event_id: event.id, p_attachment_id: attachmentId, p_kind: 'file', p_title: 'Fictional recovery file', p_url: null, p_storage_path: path })
  const sourceSnapshot = snapshot(source)
  const data = run('docker', ['exec', `supabase_db_${source.id}`, 'pg_dump', '-U', 'postgres', '-d', 'postgres', '--data-only', '--no-owner', '--schema=public', '--schema=auth', '--exclude-table=auth.schema_migrations'])
  const fileBackup = await app.storage.from('event-files').download(path)
  assert.equal(fileBackup.error, null)
  const recoveredBytes = Buffer.from(await fileBackup.data.arrayBuffer())
  assert.equal(hash(recoveredBytes), hash(bytes))
  pass('Database/Auth backup and separate Storage-byte backup captured')
  // Remove the source, including its volume: the destination cannot reuse it.
  run('supabase', ['stop', '--project-id', source.id, '--no-backup'])
  const destination = await start('destination', 56321)
  sql(destination, `set session_replication_role=replica;\n${data}\nset session_replication_role=origin;`)
  assert.equal(snapshot(destination), sourceSnapshot)
  pass('Every application row plus Auth users/identities matches on a separate instance')
  const owner = await otpLogin(destination, email)
  const plan = await rpc(owner, 'get_event_plan', { p_workspace_id: workspace, p_event_id: event.id })
  assert.equal(plan.todos[0].title, 'Restored caterer task')
  assert.equal(plan.schedule[0].title, 'Restored doors')
  assert.equal(plan.attendance.confirmed, 2)
  const restoredImports = await rpc(owner, 'list_event_imports', { p_workspace_id: workspace, p_event_id: event.id })
  assert.equal(restoredImports.find((batch) => batch.id === receipts[0].id).status, 'reverted')
  pass('Actual restored owner email-code sign-in reads tasks, schedule, attendance and reverted receipt')
  // A restore is an operator action. Normal uploads deliberately reject an
  // already attached path, preventing organizers from replacing saved bytes.
  const storageOperator = createClient(destination.status.API_URL, destination.status.SERVICE_ROLE_KEY, { auth: { persistSession: false, autoRefreshToken: false } })
  assert.equal((await storageOperator.storage.from('event-files').upload(path, recoveredBytes, { contentType: 'text/plain' })).error, null)
  const restoredMember = await otpLogin(destination, memberEmail)
  const opened = await restoredMember.storage.from('event-files').download(path)
  assert.equal(opened.error, null)
  assert.equal(hash(Buffer.from(await opened.data.arrayBuffer())), hash(bytes))
  assert.ok((await restoredMember.rpc('list_event_people', { p_workspace_id: workspace, p_event_id: event.id, p_query: '', p_page: 1 })).error)
  assert.ok((await restoredMember.storage.from('event-files').upload(`${workspace}/${event.id}/${randomUUID()}/denied.txt`, bytes)).error)
  pass('Restored member reads exact Storage bytes and retains attendance/file-write restrictions')
  console.log('Full local separate-instance recovery passed. Hosted backup durability and remote SMTP are separate checks.')
} catch (error) {
  failure = error
}
const cleanupFailures = []
for (const instance of instances.reverse()) {
  assert.ok(instance.id.startsWith(`brie_recovery_${suffix}_`))
  try { run('supabase', ['stop', '--project-id', instance.id, '--no-backup']) } catch { cleanupFailures.push(instance.id) }
}
if (cleanupFailures.length) {
  const cleanupError = new Error(`Cleanup required for ${cleanupFailures.join(', ')}. Instance configuration preserved at ${scratch}`)
  throw new AggregateError(failure ? [failure, cleanupError] : [cleanupError], 'Recovery cleanup failed')
}
rmSync(scratch, { recursive: true, force: true })
if (failure) throw failure
