import type { TaskRecord } from '../data/types'

export type TodoSort = 'order' | 'date' | 'name' | 'person'
export type TodoDue = 'any' | 'overdue' | 'week' | 'none'
export const TODO_SORTS: Array<{ value: TodoSort; label: string }> = [
  { value: 'order', label: 'Your order' },
  { value: 'date', label: 'Date' },
  { value: 'name', label: 'Name' },
  { value: 'person', label: 'Person' },
]
export const TODO_DUES: Array<{ value: TodoDue; label: string }> = [
  { value: 'any', label: 'Any date' },
  { value: 'overdue', label: 'Overdue' },
  { value: 'week', label: 'Next 7 days' },
  { value: 'none', label: 'No date' },
]

const text = (a: string, b: string) => a.localeCompare(b, undefined, { sensitivity: 'base', numeric: true })
const firstPerson = (task: TaskRecord) => task.people.find((person) => !person.former)?.name ?? null

/** Done always goes last. Ties fall back to the organizers' order. Undated and unassigned go after the rest. */
export function sortTodos(rows: TaskRecord[], sort: TodoSort = 'order') {
  const by = (a: TaskRecord, b: TaskRecord) => {
    if (sort === 'date') return a.dueDate === b.dueDate ? 0 : !a.dueDate ? 1 : !b.dueDate ? -1 : a.dueDate.localeCompare(b.dueDate)
    if (sort === 'name') return text(a.title, b.title)
    if (sort === 'person') {
      const [x, y] = [firstPerson(a), firstPerson(b)]
      return x === y ? 0 : x === null ? 1 : y === null ? -1 : text(x, y)
    }
    return 0
  }
  return [...rows].sort((a, b) => Number(a.status === 'done') - Number(b.status === 'done') || by(a, b) || a.position - b.position)
}

function addDays(date: string, days: number) {
  const next = new Date(`${date}T00:00:00Z`)
  next.setUTCDate(next.getUTCDate() + days)
  return next.toISOString().slice(0, 10)
}

/** Narrow the list: to one teammate's to-dos, by due date, and by words in the title, notes, or people. */
export function filterTodos(rows: TaskRecord[], { mine, due = 'any', query = '', today }: {
  mine?: string | null
  due?: TodoDue
  query?: string
  today: string
}) {
  const words = query.toLowerCase().split(/\s+/).filter(Boolean)
  const weekEnd = addDays(today, 6)
  return rows.filter((task) => {
    if (mine && !task.people.some((person) => person.id === mine && !person.former)) return false
    if (due === 'overdue' && !task.overdue) return false
    if (due === 'week' && !(task.dueDate && task.dueDate >= today && task.dueDate <= weekEnd)) return false
    if (due === 'none' && task.dueDate) return false
    if (!words.length) return true
    const haystack = [task.title, task.notes, ...task.people.map((person) => person.name)].join(' ').toLowerCase()
    return words.every((word) => haystack.includes(word))
  })
}

/** Who a to-do is for, by name. Removed teammates read as former members. */
export function peopleNames(task: Pick<TaskRecord, 'people'>) {
  return task.people.map((person) => (person.former ? 'Former member' : person.name)).join(', ')
}

/** New positions after putting `ids` in that order, reusing the places they already hold. */
export function reorderPositions(rows: TaskRecord[], ids: string[]) {
  const slots = rows.filter((row) => ids.includes(row.id)).map((row) => row.position).sort((a, b) => a - b)
  return new Map(ids.map((id, index) => [id, slots[index]]))
}
