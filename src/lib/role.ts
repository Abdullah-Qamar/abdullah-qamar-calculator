// The two roles from docs/app-roles.md. There is no login: the role only changes emphasis,
// copy and defaults, never what can be calculated.

export type Role = 'borrower' | 'officer';

export const ROLE_STORAGE_KEY = 'role';

export function parseRole(value: string | null): Role {
  return value === 'officer' ? 'officer' : 'borrower';
}
