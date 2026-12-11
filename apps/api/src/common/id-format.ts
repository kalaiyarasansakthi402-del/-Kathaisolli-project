const ALPHANUMERIC_CHARS = '0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZ';

/**
 * Deterministically formats a user UUID into a 10-character alphanumeric public ID:
 * KTH-XXXXXXXXXX (e.g. KTH-ABBUXWKBPD, KTH-D909A2O0P8, KTH-0000000001).
 */
export function formatUserId(id: string | null | undefined): string {
  if (!id) return 'KTH-0000000001';
  const trimmed = id.trim();
  if (/^KTH-[0-9A-Z]{10}$/.test(trimmed)) return trimmed;

  let h1 = 0x811c9dc5;
  let h2 = 0x9e3779b9;
  for (let i = 0; i < trimmed.length; i++) {
    const ch = trimmed.charCodeAt(i);
    h1 = Math.imul(h1 ^ ch, 0x01000193) >>> 0;
    h2 = Math.imul(h2 ^ (ch + i), 0x85ebca6b) >>> 0;
  }

  let code = '';
  for (let i = 0; i < 10; i++) {
    h1 = Math.imul(h1 ^ (h2 >>> (i % 16)) ^ (i + 1), 0x27d4eb2d) >>> 0;
    h2 = Math.imul(h2 ^ (h1 >>> ((i + 3) % 16)), 0x165667b1) >>> 0;
    const idx = ((h1 ^ h2) >>> 0) % ALPHANUMERIC_CHARS.length;
    code += ALPHANUMERIC_CHARS[idx];
  }
  return `KTH-${code}`;
}

/**
 * Deterministically formats a book/series UUID into a unique 5-character
 * uppercase alphanumeric Book Identification Number (VKSBIN), e.g. A1B2C, XFADC, 00001, 9B84D.
 */
export function formatVksbin(id: string | null | undefined): string {
  if (!id) return '00001';
  const trimmed = id.trim();
  if (/^[0-9A-Z]{5}$/.test(trimmed)) return trimmed;

  let h1 = 0x811c9dc5;
  let h2 = 0x9e3779b9;
  for (let i = 0; i < trimmed.length; i++) {
    const ch = trimmed.charCodeAt(i);
    h1 = Math.imul(h1 ^ ch, 0x01000193) >>> 0;
    h2 = Math.imul(h2 ^ (ch + i * 7), 0x85ebca6b) >>> 0;
  }

  let code = '';
  for (let i = 0; i < 5; i++) {
    h1 = Math.imul(h1 ^ (h2 >>> (i % 13)) ^ (i + 3), 0x27d4eb2d) >>> 0;
    h2 = Math.imul(h2 ^ (h1 >>> ((i + 5) % 13)), 0x165667b1) >>> 0;
    const idx = ((h1 ^ h2) >>> 0) % ALPHANUMERIC_CHARS.length;
    code += ALPHANUMERIC_CHARS[idx];
  }
  return code;
}
