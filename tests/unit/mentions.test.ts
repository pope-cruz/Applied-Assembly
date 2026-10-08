import { describe, expect, it } from 'vitest'
import { activeMention, matchMembers, removeMention, takeMentions } from '../../src/app/lib/mentions'

const members = [
  { id: 'ana', displayName: 'Ana Lopez' },
  { id: 'sam', displayName: 'Sam Park' },
  { id: 'sami', displayName: 'Sami Roy' },
]

describe('@ mentions', () => {
  it('finds the @word being typed, not an email or a finished word', () => {
    expect(activeMention('Book room @an', 13)).toEqual({ start: 10, query: 'an' })
    expect(activeMention('@', 1)).toEqual({ start: 0, query: '' })
    expect(activeMention('mail ana@x.com', 14)).toBeNull()
    expect(activeMention('Book @ana room', 14)).toBeNull()
  })

  it('matches any word of a name', () => {
    expect(matchMembers('lo', members).map((member) => member.id)).toEqual(['ana'])
    expect(matchMembers('sam', members).map((member) => member.id)).toEqual(['sam', 'sami'])
    expect(matchMembers('', members)).toHaveLength(3)
  })

  it('takes the @word out and keeps one space', () => {
    expect(removeMention('Book @an room', 5, 8)).toEqual({ text: 'Book room', caret: 5 })
    expect(removeMention('Book room @an', 10, 13)).toEqual({ text: 'Book room ', caret: 10 })
    expect(removeMention('@an', 0, 3)).toEqual({ text: '', caret: 0 })
  })

  it('assigns finished @names by first name or whole name, only when one teammate fits', () => {
    expect(takeMentions('Book the room @ana @SamPark', members)).toEqual({ title: 'Book the room', ids: ['ana', 'sam'] })
    expect(takeMentions('Email @nobody about it', members)).toEqual({ title: 'Email @nobody about it', ids: [] })
    expect(takeMentions('Ask ana@example.com', members)).toEqual({ title: 'Ask ana@example.com', ids: [] })
  })
})
