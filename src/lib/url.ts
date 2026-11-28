const ALLOWED_PROTOCOLS = new Set(['http:', 'https:']);

export function isSafeExternalUrl(value: string): boolean {
  const candidate = value.trim();
  if (candidate.length === 0) return false;

  try {
    const url = new URL(candidate);

    if (!ALLOWED_PROTOCOLS.has(url.protocol)) return false;
    if (url.hostname.length === 0) return false;
    if (url.username.length > 0 || url.password.length > 0) return false;

    return true;
  } catch {
    return false;
  }
}

export function normalizeExternalUrl(value: string): string | null {
  const candidate = value.trim();
  if (candidate.length === 0) return null;

  const withProtocol = /^[a-z][a-z0-9+.-]*:/i.test(candidate)
    ? candidate
    : `https://${candidate}`;

  return isSafeExternalUrl(withProtocol) ? withProtocol : null;
}
