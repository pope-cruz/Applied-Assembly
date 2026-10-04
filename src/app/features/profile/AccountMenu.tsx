import { useQuery } from '@tanstack/react-query'
import { DropdownMenu } from 'radix-ui'
import { getMyProfile } from '../../data/api'
import { Avatar } from './Avatar'

/** The signed-in person at the foot of the sidebar: their profile and signing out. */
export function AccountMenu({
  fallbackName,
  email,
  signingOut,
  onSignOut,
  onEditProfile,
}: {
  fallbackName: string
  email: string
  signingOut: boolean
  onSignOut: () => void
  onEditProfile: () => void
}) {
  const profile = useQuery({ queryKey: ['profile'], queryFn: getMyProfile })
  const name = profile.data?.displayName || fallbackName
  const address = profile.data?.email || email
  return (
    <DropdownMenu.Root>
      <DropdownMenu.Trigger className="app-account-row" aria-label={`Account: ${name}`} disabled={signingOut}>
        <Avatar name={name} email={address} path={profile.data?.avatarPath ?? null} />
        <span className="app-account-text">
          <span className="app-account-name">{name}</span>
          <span className="app-account-email">{address}</span>
        </span>
      </DropdownMenu.Trigger>
      <DropdownMenu.Portal container={document.querySelector<HTMLElement>('.brie-app')}>
        <DropdownMenu.Content className="app-account-menu" side="top" align="start" sideOffset={4}>
          <DropdownMenu.Item className="app-account-menu-item" disabled={!profile.data}
            onSelect={onEditProfile}>
            Edit profile
          </DropdownMenu.Item>
          <DropdownMenu.Item className="app-account-menu-item" onSelect={onSignOut}>
            {signingOut ? 'Signing out…' : 'Sign out'}
          </DropdownMenu.Item>
        </DropdownMenu.Content>
      </DropdownMenu.Portal>
    </DropdownMenu.Root>
  )
}
