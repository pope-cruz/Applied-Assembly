import type { TaskRecord } from '../data/types'

/** The organizers' order; done goes last. */
export function sortTodos(rows: TaskRecord[]) {
  return [...rows].sort((a, b) => Number(a.status === 'done') - Number(b.status === 'done') || a.position - b.position)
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
