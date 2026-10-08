import { useEffect, useRef, useState, type KeyboardEvent, type SyntheticEvent } from 'react'

type MemberOption = { id: string; displayName: string }

/** Pick any number of teammates. Former members already chosen stay listed so they can be kept or dropped. */
export function PeoplePicker({ label, selected, members, former, disabled, emptyLabel, onChange, onClose }: {
  label: string
  selected: string[]
  members: MemberOption[]
  former: Array<{ id: string; name: string }>
  disabled: boolean
  /** What no selection means here: Everyone on the run of show, Unassigned on a to-do. */
  emptyLabel: string
  onChange: (ids: string[]) => void
  onClose?: () => void
}) {
  const options = [
    ...members.map((member) => ({ id: member.id, name: member.displayName })),
    ...former.filter((person) => !members.some((member) => member.id === person.id)).map((person) => ({ id: person.id, name: `${person.name} (former member)` })),
  ]
  const names = selected.map((id) => options.find((person) => person.id === id)?.name ?? 'Former member')
  const ref = useRef<HTMLDetailsElement>(null)
  const [open, setOpen] = useState(false)

  // Close on a click elsewhere, like a menu.
  useEffect(() => {
    if (!open) return
    function onPointerDown(down: PointerEvent) {
      if (ref.current && !ref.current.contains(down.target as Node)) ref.current.open = false
    }
    document.addEventListener('pointerdown', onPointerDown)
    return () => document.removeEventListener('pointerdown', onPointerDown)
  }, [open])

  function onToggle(toggle: SyntheticEvent<HTMLDetailsElement>) {
    setOpen(toggle.currentTarget.open)
    if (!toggle.currentTarget.open) onClose?.()
  }
  function onKeyDown(key: KeyboardEvent<HTMLDetailsElement>) {
    if (key.key !== 'Escape' || !ref.current?.open) return
    key.preventDefault()
    key.stopPropagation()
    ref.current.open = false
    ref.current.querySelector('summary')?.focus()
  }
  return <details ref={ref} className="ros-people-picker" onToggle={onToggle} onKeyDown={onKeyDown}>
    <summary aria-label={label}>{names.length ? names.join(', ') : emptyLabel}</summary>
    <fieldset disabled={disabled}>
      <legend className="sr-only">{label}</legend>
      {options.map((person) => <label key={person.id}>
        <input type="checkbox" checked={selected.includes(person.id)}
          onChange={(change) => onChange(change.target.checked ? [...selected, person.id] : selected.filter((id) => id !== person.id))} />
        {person.name}
      </label>)}
      {options.length === 0 ? <span className="app-meta">No teammates yet.{emptyLabel === 'Everyone' ? ' Everyone will see this item.' : ''}</span> : null}
    </fieldset>
  </details>
}
