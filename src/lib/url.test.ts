import { describe, expect, it } from 'vitest';
import { isSafeExternalUrl, normalizeExternalUrl } from './url';

describe('external URL validation', () => {
  it('accepts http and https URLs', () => {
    expect(isSafeExternalUrl('https://vendor.example')).toBe(true);
    expect(isSafeExternalUrl('http://vendor.example/path?q=1')).toBe(true);
  });

  it('rejects unsafe or malformed URLs', () => {
    expect(isSafeExternalUrl('javascript:alert(1)')).toBe(false);
    expect(isSafeExternalUrl('data:text/html,hello')).toBe(false);
    expect(isSafeExternalUrl('file:///etc/passwd')).toBe(false);
    expect(isSafeExternalUrl('ftp://vendor.example')).toBe(false);
    expect(isSafeExternalUrl('https://user:pass@vendor.example')).toBe(false);
    expect(isSafeExternalUrl('vendor.example')).toBe(false);
    expect(isSafeExternalUrl('   ')).toBe(false);
    expect(
      isSafeExternalUrl(`https://vendor.example/${'a'.repeat(2040)}`),
    ).toBe(false);
    expect(isSafeExternalUrl('https://vendor.example/a\nb')).toBe(false);
    expect(isSafeExternalUrl('https://vendor.example/a\tb')).toBe(false);
    expect(isSafeExternalUrl('https://vendor.example/a b')).toBe(false);
  });

  it('normalizes a bare domain to https', () => {
    expect(normalizeExternalUrl('vendor.example/path')).toBe(
      'https://vendor.example/path',
    );
    expect(normalizeExternalUrl('javascript:alert(1)')).toBeNull();
  });
});
