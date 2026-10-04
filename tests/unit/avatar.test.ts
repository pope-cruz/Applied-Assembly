import { describe, expect, it } from 'vitest'
import { centerSquare, initials } from '../../src/app/lib/avatar'

describe('initials', () => {
  it('uses the first and last names', () => {
    expect(initials('Sam Rivera')).toBe('SR')
    expect(initials('  ana maría de la cruz ')).toBe('AC')
  })
  it('uses one letter for a single name', () => {
    expect(initials('Sam')).toBe('S')
  })
  it('skips words that do not start with a letter', () => {
    expect(initials('Alex Morgan (QA)')).toBe('AM')
  })
  it('keeps non-Latin letters whole', () => {
    expect(initials('Élodie Ōta')).toBe('ÉŌ')
  })
  it('falls back to the email, then a placeholder', () => {
    expect(initials('', 'pat@example.test')).toBe('P')
    expect(initials('')).toBe('?')
  })
})

describe('centerSquare', () => {
  it('crops the middle of a wide photo', () => {
    expect(centerSquare(400, 300)).toEqual({ x: 50, y: 0, side: 300 })
  })
  it('crops the middle of a tall photo', () => {
    expect(centerSquare(300, 500)).toEqual({ x: 0, y: 100, side: 300 })
  })
})
