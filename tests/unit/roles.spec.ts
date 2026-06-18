import { describe, it, expect } from 'vitest'
import { isSuperAdmin, isAdmin, isStaff } from '../../src/access/roles'

describe('isSuperAdmin', () => {
  it('returns true for super-admin', () => expect(isSuperAdmin({ id: '1', role: 'super-admin' })).toBe(true))
  it('returns false for admin', () => expect(isSuperAdmin({ id: '1', role: 'admin' })).toBe(false))
  it('returns false for gatekeeper', () => expect(isSuperAdmin({ id: '1', role: 'gatekeeper' })).toBe(false))
  it('returns false for null', () => expect(isSuperAdmin(null)).toBe(false))
})

describe('isAdmin', () => {
  it('returns true for super-admin', () => expect(isAdmin({ id: '1', role: 'super-admin' })).toBe(true))
  it('returns true for admin', () => expect(isAdmin({ id: '1', role: 'admin' })).toBe(true))
  it('returns false for gatekeeper', () => expect(isAdmin({ id: '1', role: 'gatekeeper' })).toBe(false))
})

describe('isStaff', () => {
  it('returns true for all staff roles', () => {
    expect(isStaff({ id: '1', role: 'super-admin' })).toBe(true)
    expect(isStaff({ id: '1', role: 'admin' })).toBe(true)
    expect(isStaff({ id: '1', role: 'gatekeeper' })).toBe(true)
  })
  it('returns false for unknown role', () => expect(isStaff({ id: '1', role: 'visitor' })).toBe(false))
  it('returns false for null', () => expect(isStaff(null)).toBe(false))
})
