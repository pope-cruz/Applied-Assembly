import { useId, useRef, useState, type InputHTMLAttributes, type KeyboardEvent, type Ref } from 'react'
import { activeMention, matchMembers, removeMention } from '../lib/mentions'

type Member = { id: string; displayName: string }

/**
 * A text input where typing @ lists teammates. Picking one (Enter, Tab, or a click)
 * calls onPick and takes the @name out of the text.
 */
export function MentionInput({ value, members, onValue, onPick, inputRef, onKeyDown, onBlur, ...rest }: Omit<InputHTMLAttributes<HTMLInputElement>, 'value' | 'onChange'> & {
  value: string
  members: Member[]
  onValue: (value: string) => void
  onPick: (memberId: string) => void
  inputRef?: Ref<HTMLInputElement>
}) {
  const listId = useId()
  const own = useRef<HTMLInputElement | null>(null)
  const [mention, setMention] = useState<{ start: number; query: string; caret: number } | null>(null)
  const [active, setActive] = useState(0)
  const options = mention ? matchMembers(mention.query, members) : []
  const open = options.length > 0

  function setRefs(element: HTMLInputElement | null) {
    own.current = element
    if (typeof inputRef === 'function') inputRef(element)
    else if (inputRef) inputRef.current = element
  }

  function read(element: HTMLInputElement) {
    const caret = element.selectionStart ?? element.value.length
    const found = activeMention(element.value, caret)
    setMention(found ? { ...found, caret } : null)
    setActive(0)
  }

  function pick(member: Member) {
    if (!mention) return
    const next = removeMention(value, mention.start, mention.caret)
    onValue(next.text)
    onPick(member.id)
    setMention(null)
    requestAnimationFrame(() => own.current?.setSelectionRange(next.caret, next.caret))
  }

  function keyDown(key: KeyboardEvent<HTMLInputElement>) {
    if (open) {
      if (key.key === 'ArrowDown' || key.key === 'ArrowUp') {
        key.preventDefault()
        setActive((current) => (current + (key.key === 'ArrowDown' ? 1 : -1) + options.length) % options.length)
        return
      }
      if (key.key === 'Enter' || key.key === 'Tab') {
        key.preventDefault()
        key.stopPropagation()
        pick(options[active])
        return
      }
      if (key.key === 'Escape') {
        key.preventDefault()
        key.stopPropagation()
        setMention(null)
        return
      }
    }
    onKeyDown?.(key)
  }

  return (
    <div className="mention">
      <input ref={setRefs} {...rest} value={value} role="combobox" aria-autocomplete="list" aria-expanded={open}
        aria-controls={open ? listId : undefined} aria-activedescendant={open ? `${listId}-${active}` : undefined}
        onChange={(change) => { onValue(change.target.value); read(change.target) }}
        onSelect={(select) => { if (mention) read(select.currentTarget) }}
        onKeyDown={keyDown}
        onBlur={(blur) => { setMention(null); onBlur?.(blur) }} />
      {open ? (
        <ul id={listId} role="listbox" className="mention-list" aria-label="Teammates">
          {options.map((member, index) => (
            <li key={member.id} id={`${listId}-${index}`} role="option" aria-selected={index === active}
              onMouseDown={(down) => { down.preventDefault(); pick(member) }} onMouseEnter={() => setActive(index)}>
              {member.displayName}
            </li>
          ))}
        </ul>
      ) : null}
    </div>
  )
}
