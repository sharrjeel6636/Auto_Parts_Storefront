import type { Access, FieldAccess } from 'payload'

export type Role = 'admin' | 'data_entry' | 'checker' | 'orders' | 'customer' | 'wholesale'

/** Everyone who works in the shop. Only these roles can open /admin. */
export const STAFF_ROLES: Role[] = ['admin', 'data_entry', 'checker', 'orders']
export const CATALOGUE_ROLES: Role[] = ['admin', 'data_entry']
export const ORDER_ROLES: Role[] = ['admin', 'orders']
export const IMPORT_ROLES: Role[] = ['admin', 'data_entry', 'checker']

export function hasRole(user: unknown, roles: Role[]): boolean {
  const role = (user as { role?: unknown } | null | undefined)?.role
  return roles.some((allowed) => allowed === role)
}

/** Access rule for collections and globals: true only for the given roles. */
export const allow =
  (roles: Role[]): Access =>
  ({ req }) =>
    hasRole(req.user, roles)

export const allowField =
  (roles: Role[]): FieldAccess =>
  ({ req }) =>
    hasRole(req.user, roles)

export const anyone: Access = () => true
export const adminOnly = allow(['admin'])
export const staffOnly = allow(STAFF_ROLES)

/** Reference data the storefront shows to everyone and catalogue staff maintain. */
export const catalogueAccess = {
  read: anyone,
  create: allow(CATALOGUE_ROLES),
  update: allow(CATALOGUE_ROLES),
  delete: adminOnly,
}

/**
 * Customer and order data. Storefront code writes these on the server through the Local API,
 * which does not use these rules, so the public REST API needs no access at all.
 */
export const orderAccess = {
  read: allow(ORDER_ROLES),
  create: allow(ORDER_ROLES),
  update: allow(ORDER_ROLES),
  delete: adminOnly,
}

/** Staff see every part; everyone else only the published ones. */
export const readParts: Access = ({ req }) =>
  hasRole(req.user, STAFF_ROLES) ? true : { status: { equals: 'published' } }

/** Admins reach every user; everyone else only their own record. */
export const adminOrSelf: Access = ({ req }) => {
  if (!req.user) return false
  return hasRole(req.user, ['admin']) ? true : { id: { equals: req.user.id } }
}
