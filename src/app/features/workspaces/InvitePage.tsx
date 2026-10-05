import { useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { useQuery, useQueryClient } from '@tanstack/react-query'
import { Button, ErrorRetry } from '../../components/ui'
import { acceptInvitation, declineInvitation, peekInvitation } from '../../data/api'
import { toAppError } from '../../data/errors'
import { roleLabel } from '../../data/types'
import { rememberWorkspace, workspacePath } from '../../lib/paths'
import { useSession } from '../auth/SessionProvider'

export function InvitePage() {
  const queryClient = useQueryClient()
  const { token = '' } = useParams()
  const { user, loading, signOut } = useSession()
  const navigate = useNavigate()
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [declined, setDeclined] = useState(false)
  const peek = useQuery({
    queryKey: ['invite', token],
    queryFn: () => peekInvitation(token),
    enabled: Boolean(token),
    retry: false,
  })

  async function accept() {
    setBusy(true)
    setError(null)
    try {
      const result = await acceptInvitation(token)
      await queryClient.invalidateQueries({ queryKey: ['workspaces'] })
      rememberWorkspace(result.workspaceId)
      navigate(workspacePath(result.workspaceId), { replace: true })
    } catch (caught) {
      setError(toAppError(caught).message)
    } finally {
      setBusy(false)
    }
  }

  async function decline() {
    setBusy(true)
    setError(null)
    try {
      await declineInvitation(token)
      setDeclined(true)
    } catch (caught) {
      setError(toAppError(caught).message)
    } finally {
      setBusy(false)
    }
  }

  if (declined) {
    return (
      <div className="app-entry">
        <div className="app-entry-card">
          <Link to="/" className="app-wordmark">
            brie
          </Link>
          <h1 className="app-h1">Invitation declined</h1>
          <p className="app-lede" role="status">
            You won’t join {peek.data?.workspaceName ?? 'this workspace'}. The owner will see that you declined.
          </p>
          <Button variant="secondary" onClick={() => navigate('/app', { replace: true })}>Your workspaces</Button>
        </div>
      </div>
    )
  }

  return (
    <div className="app-entry">
      <div className="app-entry-card">
        <Link to="/" className="app-wordmark">
          brie
        </Link>
        <h1 className="app-h1">Join a workspace</h1>
        {peek.isLoading ? <p className="app-lede">Checking this invitation…</p> : null}
        {peek.isError ? (
          <>
            <ErrorRetry
              message={toAppError(peek.error).message}
              onRetry={() => peek.refetch()}
            />
            <p className="app-lede">Ask the workspace owner for a new link if you haven’t joined yet.</p>
            <Button variant="secondary" onClick={() => navigate(user ? '/app' : '/app/sign-in', { replace: true })}>
              {user ? 'Your workspaces' : 'Sign in to see your workspaces'}
            </Button>
          </>
        ) : null}
        {peek.data ? (
          <>
            {peek.data.alreadyMember ? (
              <>
                <p className="app-lede">You already belong to {peek.data.workspaceName} as {roleLabel(peek.data.role)}.</p>
                <Button onClick={() => {
                  if (!peek.data.workspaceId) return
                  rememberWorkspace(peek.data.workspaceId)
                  navigate(workspacePath(peek.data.workspaceId), { replace: true })
                }}>Continue</Button>
              </>
            ) : (
              <p className="app-lede">
                You’re invited to {peek.data.workspaceName} as {roleLabel(peek.data.role)}. Invitation
                sent to {peek.data.emailMasked}.
              </p>
            )}
            {!peek.data.alreadyMember && (loading ? <p role="status">Checking your account…</p> : !user ? (
              <Button onClick={() => navigate(`/app/sign-in?return=${encodeURIComponent(`/app/invite/${token}`)}`)}>
                Sign in to accept
              </Button>
            ) : (
              <>
                <p className="app-lede">Signed in as {user.email}.</p>
                {error ? <p role="alert" className="app-error-text">{error}</p> : null}
                <div className="app-toolbar">
                  <Button busy={busy} onClick={accept}>
                    Accept invitation
                  </Button>
                  <Button variant="secondary" disabled={busy} onClick={decline}>
                    Decline
                  </Button>
                  <Button variant="quiet" disabled={busy} onClick={async () => {
                    setBusy(true)
                    setError(null)
                    try {
                      await signOut()
                      navigate(`/app/sign-in?return=${encodeURIComponent(`/app/invite/${token}`)}`, { replace: true })
                    } catch { setError('Couldn’t switch accounts. Check your connection and try again.') }
                    finally { setBusy(false) }
                  }}>Sign in with another email</Button>
                </div>
              </>
            ))}
          </>
        ) : null}
      </div>
    </div>
  )
}
