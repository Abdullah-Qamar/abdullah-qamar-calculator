// Unit tests for the stored role (US-14) and theme (US-15) preferences.
import { describe, expect, it } from 'vitest';
import { parseRole } from './role.ts';
import { parsePreference, resolveTheme } from './theme.ts';

describe('US-14 role', () => {
  it('AC-14.1 / AC-14.2 defaults to borrower, remembers officer', () => {
    expect(parseRole(null)).toBe('borrower');
    expect(parseRole('junk')).toBe('borrower');
    expect(parseRole('officer')).toBe('officer');
  });
});

describe('US-15 theme', () => {
  it('AC-15.1 system is the default and follows the OS', () => {
    expect(parsePreference(null)).toBe('system');
    expect(parsePreference('junk')).toBe('system');
    expect(resolveTheme('system', true)).toBe('dark');
    expect(resolveTheme('system', false)).toBe('light');
  });
  it('AC-15.2 an explicit choice wins over the OS', () => {
    expect(resolveTheme('light', true)).toBe('light');
    expect(resolveTheme('dark', false)).toBe('dark');
  });
});
