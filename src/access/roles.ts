import type { Access } from 'payload'

type UserWithRole = {
  id: string
  role?: string
}

export const isSuperAdmin = (user: UserWithRole | null) => user?.role === 'super-admin'
export const isAdmin = (user: UserWithRole | null) =>
  user?.role === 'admin' || user?.role === 'super-admin'
export const isStaff = (user: UserWithRole | null) =>
  user?.role === 'gatekeeper' || user?.role === 'admin' || user?.role === 'super-admin'

export const superAdminOnly: Access = ({ req }) => {
  return isSuperAdmin(req.user as UserWithRole | null)
}

export const adminOrSuperAdmin: Access = ({ req }) => {
  return isAdmin(req.user as UserWithRole | null)
}

export const staffAccess: Access = ({ req }) => {
  return isStaff(req.user as UserWithRole | null)
}

export const authenticatedOnly: Access = ({ req }) => {
  return !!req.user
}
