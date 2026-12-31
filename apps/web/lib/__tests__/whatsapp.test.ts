import { describe, expect, it } from 'vitest'
import { waLink } from '../whatsapp'

describe('waLink', () => {
  it('adds the Egyptian code to local mobiles, including Arabic digits', () => {
    expect(waLink('0100 123 4567')).toBe('https://wa.me/201001234567')
    expect(waLink('٠١٠٠١٢٣٤٥٦٧')).toBe('https://wa.me/201001234567')
  })
  it('keeps international numbers and encodes the text', () => {
    expect(waLink('+971 50 123 4567', 'a b')).toBe('https://wa.me/971501234567?text=a%20b')
    expect(waLink('0020 100 123 4567')).toBe('https://wa.me/201001234567')
  })
})
