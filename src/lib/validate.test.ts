import { describe, expect, it } from 'vitest'
import { clean, formatDate, friendlyError, isUuid, isValidEmail, isValidToken, parseISODate, validatePassword, validateText } from './validate'

describe('validation', () => {
  it('strips control characters but keeps newlines', () => {
    expect(clean('  hi\u0000 there\nok\u0007 ')).toBe('hi there\nok')
  })
  it('enforces required and max length', () => {
    expect(validateText('Name', '   ', 10)).toBe('Name is required.')
    expect(validateText('Name', 'x'.repeat(11), 10)).toMatch(/10 characters/)
    expect(validateText('Note', '', 10, false)).toBeNull()
  })
  it('checks passwords', () => {
    expect(validatePassword('short')).not.toBeNull()
    expect(validatePassword('aaaaaaaaaaaa')).not.toBeNull()
    expect(validatePassword('correct horse battery')).toBeNull()
  })
  it('checks emails', () => {
    expect(isValidEmail('a@b.co')).toBe(true)
    expect(isValidEmail('nope')).toBe(false)
  })
  it('accepts only 32-char hex tokens', () => {
    expect(isValidToken('a'.repeat(32))).toBe(true)
    expect(isValidToken('A'.repeat(32))).toBe(false)
    expect(isValidToken("' or 1=1 --")).toBe(false)
    expect(isValidToken(undefined)).toBe(false)
  })
  it('checks uuids', () => {
    expect(isUuid('123e4567-e89b-12d3-a456-426614174000')).toBe(true)
    expect(isUuid('not-a-uuid')).toBe(false)
  })
  it('parses dates as local', () => {
    const d = parseISODate('2026-12-07')!
    expect(d.getDate()).toBe(7)
    expect(parseISODate('garbage')).toBeNull()
    expect(formatDate('garbage')).toBe('garbage')
  })
  it('hides internals in errors', () => {
    expect(friendlyError({ message: 'free_plan_limit' })).toMatch(/free plan/)
    expect(friendlyError({ message: 'relation "x" does not exist' })).toBe('Something went wrong. Please try again.')
  })
})

import { DEFAULT_MESSAGE, normalizePhone, relativeDays, renderMessage } from './validate'
import { viberChatUrl, whatsappUrl } from './messaging'

describe('phone numbers and messaging', () => {
  it('normalises Bulgarian numbers', () => {
    expect(normalizePhone('0881234567')).toBe('+359881234567')
    expect(normalizePhone('088 123 4567')).toBe('+359881234567')
    expect(normalizePhone('+359 88 123 4567')).toBe('+359881234567')
    expect(normalizePhone('00359881234567')).toBe('+359881234567')
    expect(normalizePhone('359881234567')).toBe('+359881234567')
    expect(normalizePhone('+44 7700 900123')).toBe('+447700900123')
  })
  it('rejects things that are not phone numbers', () => {
    expect(normalizePhone('hello')).toBeNull()
    expect(normalizePhone('123')).toBeNull()
    expect(normalizePhone('+0123456789')).toBeNull()
    expect(normalizePhone('881234567')).toBeNull()
    expect(normalizePhone("+359'; drop table")).toBeNull()
  })
  it('builds links with the plus sign encoded', () => {
    expect(viberChatUrl('+359881234567')).toBe('viber://chat?number=%2B359881234567')
    expect(whatsappUrl('Hi there', '+359881234567')).toBe('https://wa.me/359881234567?text=Hi%20there')
    expect(whatsappUrl('Hi')).toBe('https://wa.me/?text=Hi')
  })
  it('fills the message template', () => {
    expect(renderMessage('', 'Mila')).toBe(DEFAULT_MESSAGE.replace('{student}', 'Mila'))
    expect(renderMessage('Здравей! Ето напредъка на {student}:', 'Мила')).toBe('Здравей! Ето напредъка на Мила:')
  })
  it('describes elapsed time', () => {
    const d = new Date()
    const iso = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
    expect(relativeDays(iso)).toBe('today')
  })
})
