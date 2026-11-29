import { describe, expect, it } from 'vitest';
import { isValidEmail } from './email';

describe('email validation', () => {
  it('accepts ordinary and tagged addresses', () => {
    expect(isValidEmail('sam@juniper.example')).toBe(true);
    expect(isValidEmail("alex.o'neil+vendor@sub.example.co.uk")).toBe(true);
  });

  it('rejects malformed, overlong and header-like addresses', () => {
    expect(isValidEmail('invalid')).toBe(false);
    expect(isValidEmail('a@b')).toBe(false);
    expect(isValidEmail('a@b.c')).toBe(false);
    expect(isValidEmail('sam@example.com?bcc=attacker')).toBe(false);
    expect(isValidEmail('sam@example.com#fragment')).toBe(false);
    expect(isValidEmail('sam?headers@example.com')).toBe(false);
    expect(isValidEmail('sam@example.com\r\nBcc: attacker@example.com')).toBe(false);
    expect(isValidEmail(`${'a'.repeat(115)}@example.com`)).toBe(false);
  });
});
