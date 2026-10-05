import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useQuery, useQueryClient } from '@tanstack/react-query'
import { Button, ConfirmDialog, ErrorRetry, Field, SkeletonRows } from '../../components/ui'
import {
  changeMemberRole,
  leaveWorkspace,
  listTeam,
  removeMember,
  revokeInvitation,
  transferOwnership,
  updateDisplayName,
  type WorkspaceSummary,
} from '../../data/api'
import { toAppError } from '../../data/errors'
import { canAdminWorkspace, roleLabel, type MemberRole } from '../../data/types'
import { lastWorkspace } from '../../lib/paths'
import { useCurrentWorkspace } from './workspaceContext'
import { InviteFields, InviteLink, useInvitation } from './InviteForm'

/** The team: names and roles for everyone; invitations, roles, and removal for the owner. */
export function TeamPage() {
  const workspace = useCurrentWorkspace()
  const queryClient = useQueryClient()
  const owner = canAdminWorkspace(workspace.role)
  const team = useQuery({ queryKey: ['team', workspace.id], queryFn: () => listTeam(workspace.id) })
  const [error, setError] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)
  const [notice, setNotice] = useState('')

  async function teamAction(action: () => Promise<unknown>, success: string) {
    if (busy) return false
    setBusy(true); setError(null); setNotice('')
    try {
      await action()
      setNotice(success)
      await Promise.all(['team', 'workspace', 'workspaces'].map((key) => queryClient.invalidateQueries({ queryKey: [key] })))
      return true
    } catch (caught) { setError(toAppError(caught).message); return false }
    finally { setBusy(false) }
  }

  const members = (team.data?.members ?? []).filter((member) => !member.removedAt)
  const me = members.find((member) => member.id === workspace.membershipId)

  return (
    <div className="app-page">
      <h1 className="app-h1">Team</h1>
      <p className="app-lede">
        {owner
          ? 'Everyone here can see event plans. Only you manage the team.'
          : 'Everyone here can see event plans. The owner manages the team.'}
      </p>
      {notice ? <p role="status" className="app-banner">{notice}</p> : null}
      {owner ? <InviteSection workspaceId={workspace.id} /> : null}
      {team.isLoading ? <SkeletonRows count={3} /> : null}
      {team.isError ? <ErrorRetry message="Couldn’t load the team. Retry to see current members." onRetry={() => team.refetch()} /> : null}
      {team.data ? (
        <>
          <h2 className="app-section-title" style={{ marginTop: owner ? 32 : 0 }}>Members</h2>
          {owner && members.length === 1 ? <p className="app-lede">Add your organizing team.</p> : null}
          {owner
            ? <OwnerTeam workspace={workspace} members={members} busy={busy} error={error} setError={setError} teamAction={teamAction} />
            : members.map((member) => (
              <div key={member.id} className="app-toolbar app-team-row">
                <div>
                  <strong>{member.displayName}</strong>{member.id === workspace.membershipId ? <span className="app-meta"> (you)</span> : null}
                  <p className="app-meta">{roleLabel(member.role)}</p>
                </div>
              </div>
            ))}
          {owner ? <Invitations workspaceId={workspace.id} invitations={team.data.invitations} busy={busy} teamAction={teamAction} /> : null}
          {!owner && error ? <p className="app-error-text" role="alert">{error}</p> : null}
        </>
      ) : null}
      <YourName current={me?.displayName ?? workspace.displayName ?? ''} onSaved={(name) => setNotice(`Your name is now ${name}.`)} />
      <LeaveWorkspace workspace={workspace} />
    </div>
  )
}

function InviteSection({ workspaceId }: { workspaceId: string }) {
  const invitation = useInvitation(workspaceId)
  return <>
    <h2 className="app-section-title" style={{ marginTop: 24 }}>Invite teammate</h2>
    <p className="app-lede">Brie emails your teammate a link to join. You can also copy the link and share it yourself.</p>
    <div className="app-page-narrow">
      <InviteFields invitation={invitation} />
      {invitation.error ? <p className="app-error-text" role="alert">{invitation.error}</p> : null}
      {invitation.result ? <InviteLink key={invitation.result.link} result={invitation.result} /> : null}
    </div>
  </>
}

type TeamAction = (action: () => Promise<unknown>, success: string) => Promise<boolean>
type Members = Awaited<ReturnType<typeof listTeam>>['members']

function OwnerTeam({ workspace, members, busy, error, setError, teamAction }: {
  workspace: WorkspaceSummary
  members: Members
  busy: boolean
  error: string | null
  setError: (error: string | null) => void
  teamAction: TeamAction
}) {
  const [removeId, setRemoveId] = useState<string | null>(null)
  const [transferId, setTransferId] = useState<string | null>(null)
  const owner = members.find((member) => member.role === 'owner')
  return <>
    {members.map((member) => (
      <div key={member.id} className="app-toolbar app-team-row">
        <div>
          <strong>{member.displayName}</strong>{member.id === workspace.membershipId ? <span className="app-meta"> (you)</span> : null}
          <p className="app-meta">
            {member.email} · {roleLabel(member.role)}
          </p>
        </div>
        {member.role !== 'owner' ? (
          <>
            <select
              className="app-select"
              style={{ maxWidth: 160 }}
              aria-label={`Role for ${member.displayName}`}
              disabled={busy}
              value={member.role}
              onChange={async (event) => {
                const role = event.target.value as MemberRole
                await teamAction(() => changeMemberRole(workspace.id, member.id, role, member.version), `${member.displayName} is now ${roleLabel(role)}.`)
              }}
            >
              <option value="organizer">Organizer</option>
              <option value="member">Member</option>
            </select>
            <Button variant="quiet" disabled={busy} onClick={() => { setError(null); setRemoveId(member.id) }}>
              Remove
            </Button>
            <Button variant="secondary" disabled={busy} onClick={() => { setError(null); setTransferId(member.id) }}>
              Make owner
            </Button>
          </>
        ) : null}
      </div>
    ))}
    {error ? <p className="app-error-text" role="alert">{error}</p> : null}
    {removeId ? <ConfirmDialog title="Remove teammate?"
      body={`${members.find((member) => member.id === removeId)?.displayName || 'This teammate'} will lose access to this workspace. Their previous assignments remain in its history.${error ? ` ${error}` : ''}`}
      actionLabel="Remove teammate" danger pending={busy} onCancel={() => setRemoveId(null)}
      onConfirm={async () => {
        const member = members.find((item) => item.id === removeId)
        if (member && await teamAction(() => removeMember(workspace.id, member.id, member.version), 'Teammate removed.')) setRemoveId(null)
      }} /> : null}
    {transferId && owner ? (
      <ConfirmDialog
        title="Transfer ownership?"
        body={`You will become an organizer. This teammate will become the only owner.${error ? ` ${error}` : ''}`}
        pending={busy}
        actionLabel="Transfer ownership"
        danger
        onCancel={() => setTransferId(null)}
        onConfirm={async () => {
          const target = members.find((member) => member.id === transferId)
          if (!target) return
          if (await teamAction(() => transferOwnership(workspace.id, target.id, owner.version, target.version), 'Ownership transferred.')) setTransferId(null)
        }}
      />
    ) : null}
  </>
}

function Invitations({ workspaceId, invitations, busy, teamAction }: {
  workspaceId: string
  invitations: Awaited<ReturnType<typeof listTeam>>['invitations']
  busy: boolean
  teamAction: TeamAction
}) {
  const invitation = useInvitation(workspaceId)
  return <>
    <h2 className="app-section-title" style={{ marginTop: 32 }}>
      Invitations
    </h2>
    {invitations.length === 0 ? <p className="app-meta">No invitations waiting for a response.</p> : null}
    {invitations.map((invite) => (
      <div key={invite.id} className="app-toolbar app-team-row">
        <span>
          {invite.email} · {roleLabel(invite.role)} · {invite.declined ? 'Declined' : invite.expired ? 'Expired' : `expires ${new Date(invite.expiresAt).toLocaleDateString()}`}
        </span>
        <div className="app-toolbar">
          <Button variant="secondary" disabled={busy || invitation.busy} onClick={() => { void invitation.send(invite.email, invite.role, true) }}>
            Resend
          </Button>
          <Button
            variant="quiet"
            disabled={busy}
            onClick={() => teamAction(() => revokeInvitation(invite.id), invite.declined ? `Invitation for ${invite.email} removed.` : `Invitation for ${invite.email} revoked.`)}
          >
            {invite.declined ? 'Remove' : 'Revoke'}
          </Button>
        </div>
      </div>
    ))}
    {invitation.error ? <p className="app-error-text" role="alert">{invitation.error}</p> : null}
    {invitation.result ? <div className="app-page-narrow"><InviteLink key={invitation.result.link} result={invitation.result} /></div> : null}
  </>
}

/** A person's display name is theirs, not the workspace's, so it changes everywhere they belong. */
function YourName({ current, onSaved }: { current: string; onSaved: (name: string) => void }) {
  const queryClient = useQueryClient()
  const [editing, setEditing] = useState(false)
  const [name, setName] = useState(current)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)
  return (
    <section style={{ marginTop: 32 }} aria-labelledby="your-name-title">
      <h2 id="your-name-title" className="app-section-title">Your name</h2>
      {editing ? (
        <form className="app-page-narrow" onSubmit={async (event) => {
          event.preventDefault()
          setBusy(true); setError(null)
          try {
            const saved = await updateDisplayName(name)
            setEditing(false)
            onSaved(saved.displayName)
            await Promise.all(['team', 'workspace', 'workspaces'].map((key) => queryClient.invalidateQueries({ queryKey: [key] })))
          } catch (caught) { setError(toAppError(caught).message) }
          finally { setBusy(false) }
        }}>
          <Field label="Display name" error={error ?? undefined} hint="Teammates see this in every workspace you belong to.">
            <input className="app-input" value={name} maxLength={80} required autoFocus onChange={(event) => setName(event.target.value)} />
          </Field>
          <div className="app-toolbar">
            <Button type="submit" busy={busy}>Save name</Button>
            <Button type="button" variant="quiet" disabled={busy} onClick={() => { setEditing(false); setName(current); setError(null) }}>Cancel</Button>
          </div>
        </form>
      ) : (
        <div className="app-toolbar">
          <p className="app-lede" style={{ margin: 0 }}>{current || 'No name set'}</p>
          <Button variant="secondary" onClick={() => { setName(current); setEditing(true) }}>Change name</Button>
        </div>
      )}
    </section>
  )
}

function LeaveWorkspace({ workspace }: { workspace: WorkspaceSummary }) {
  const queryClient = useQueryClient()
  const navigate = useNavigate()
  const [confirming, setConfirming] = useState(false)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const owner = workspace.role === 'owner'
  return (
    <section style={{ marginTop: 32 }} aria-labelledby="leave-title">
      <h2 id="leave-title" className="app-section-title">Leave workspace</h2>
      {owner ? (
        <p className="app-meta">You’re the owner. Make someone else the owner before you leave.</p>
      ) : (
        <>
          <p className="app-meta" style={{ marginBottom: 8 }}>You’ll lose access to {workspace.name}. Your past assignments stay in its history.</p>
          <Button variant="secondary" onClick={() => { setError(null); setConfirming(true) }}>Leave {workspace.name}</Button>
        </>
      )}
      {confirming ? <ConfirmDialog title={`Leave ${workspace.name}?`}
        body={`You’ll lose access right away. To come back, ask the owner for a new invitation.${error ? ` ${error}` : ''}`}
        actionLabel="Leave workspace" danger pending={busy} onCancel={() => setConfirming(false)}
        onConfirm={async () => {
          setBusy(true); setError(null)
          try {
            await leaveWorkspace(workspace.id)
            try { if (lastWorkspace() === workspace.id) localStorage.removeItem('brie:last-workspace') } catch { /* private mode */ }
            queryClient.removeQueries({ predicate: (query) => query.queryKey[0] !== 'workspaces' })
            await queryClient.invalidateQueries({ queryKey: ['workspaces'] })
            navigate('/app', { replace: true })
          } catch (caught) { setError(toAppError(caught).message); setBusy(false) }
        }} /> : null}
    </section>
  )
}
