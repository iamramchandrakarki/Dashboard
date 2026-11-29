import { describe, expect, it } from 'vitest';
import { cn } from './utils';

describe('cn', () => {
  it('joins class names and resolves Tailwind conflicts', () => {
    expect(cn('px-2', 'px-4', false, undefined, 'text-sm')).toBe('px-4 text-sm');
  });

  it('returns an empty string when no class names are supplied', () => {
    expect(cn()).toBe('');
  });
});
