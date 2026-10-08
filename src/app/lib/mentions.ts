type Member = { id: string; displayName: string }

/** The @word being typed just before the caret, if any. */
export function activeMention(text: string, caret: number) {
  const match = /(^|\s)@([^\s@]*)$/.exec(text.slice(0, caret))
  return match ? { start: caret - match[2].length - 1, query: match[2] } : null
}

/** Teammates whose name, or any word of it, starts with what was typed. */
export function matchMembers(query: string, members: Member[], limit = 6) {
  const typed = query.toLowerCase()
  return members
    .filter((member) => member.displayName.toLowerCase().split(/\s+/).concat(member.displayName.toLowerCase()).some((word) => word.startsWith(typed)))
    .slice(0, limit)
}

/** Drops the @word between `start` and `caret`, keeping one space where it was. */
export function removeMention(text: string, start: number, caret: number) {
  const before = text.slice(0, start).replace(/\s+$/, '')
  const after = text.slice(caret).replace(/^\s+/, '')
  const joined = before && after ? `${before} ${after}` : before || after
  return { text: before && !after ? `${before} ` : joined, caret: before ? before.length + 1 : 0 }
}

/**
 * Finished @names in a title: “Book the room @Ana” → “Book the room”, Ana.
 * A name matches a teammate's first name or whole name (spaces left out), and only if one teammate has it.
 */
export function takeMentions(text: string, members: Member[]) {
  const ids: string[] = []
  const title = text.replace(/(^|\s)@([^\s@]+)/g, (whole, space: string, name: string) => {
    const typed = name.toLowerCase()
    const found = members.filter((member) => {
      const full = member.displayName.toLowerCase()
      return full.split(/\s+/)[0] === typed || full.replace(/\s+/g, '') === typed
    })
    if (found.length !== 1) return whole
    if (!ids.includes(found[0].id)) ids.push(found[0].id)
    return space
  }).replace(/\s{2,}/g, ' ').trim()
  return { title, ids }
}
