import type { Permission, User } from './types';

/**
 * The API decides what a role can do and sends the result as a list of
 * permissions. The screen only asks that list, so a role added later needs no
 * change here and a person given one extra ability sees it straight away.
 */
export function can(user: User | null, permission: Permission): boolean {
  if (!user) return false;
  if (user.role === 'admin') return true;
  return (user.permissions ?? []).includes(permission);
}

export function anyOf(user: User | null, permissions: Permission[]): boolean {
  return permissions.some((permission) => can(user, permission));
}
