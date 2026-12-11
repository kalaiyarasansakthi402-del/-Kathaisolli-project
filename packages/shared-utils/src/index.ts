export function formatDuration(totalSeconds: number | null | undefined): string {
  if (!totalSeconds || totalSeconds < 0) return '00:00';
  const sec = Math.floor(totalSeconds);
  const hours = Math.floor(sec / 3600);
  const minutes = Math.floor((sec % 3600) / 60);
  const seconds = sec % 60;

  const mm = String(minutes).padStart(2, '0');
  const ss = String(seconds).padStart(2, '0');

  if (hours > 0) {
    return `${hours}:${mm}:${ss}`;
  }
  return `${mm}:${ss}`;
}

export function formatTamilDuration(totalSeconds: number | null | undefined): string {
  if (!totalSeconds || totalSeconds <= 0) return '0 நிமிடம்';
  const sec = Math.floor(totalSeconds);
  const hours = Math.floor(sec / 3600);
  const minutes = Math.floor((sec % 3600) / 60);

  if (hours > 0 && minutes > 0) {
    return `${hours} மணி ${minutes} நிமி`;
  }
  if (hours > 0) {
    return `${hours} மணிநேரம்`;
  }
  return `${Math.max(1, minutes)} நிமிடங்கள்`;
}

export function formatTamilDate(dateInput: string | Date | null | undefined): string {
  if (!dateInput) return '';
  const d = new Date(dateInput);
  if (isNaN(d.getTime())) return '';

  return d.toLocaleDateString('ta-IN', {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
  });
}

export function slugify(text: string): string {
  return text
    .toString()
    .trim()
    .toLowerCase()
    .replace(/[\s\W-]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

export function truncate(text: string | null | undefined, maxLen: number): string {
  if (!text) return '';
  if (text.length <= maxLen) return text;
  return text.slice(0, maxLen).trim() + '...';
}

export function formatFileSize(bytes: number | null | undefined): string {
  if (!bytes || bytes <= 0) return '0 B';
  const k = 1024;
  const sizes = ['B', 'KB', 'MB', 'GB', 'TB'];
  const i = Math.floor(Math.log(bytes) / Math.log(k));
  return `${parseFloat((bytes / Math.pow(k, i)).toFixed(1))} ${sizes[i]}`;
}

export const formatBytes = formatFileSize;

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

const USER_ID_REGEX = /^KTH-[0-9A-Z]{10}$/;

/**
 * Returns `publicId` if it is a valid `KTH-XXXXXXXXXX` ID;
 * otherwise deterministically derives one from `fallbackId`.
 */
export function resolveUserId(
  publicId: string | null | undefined,
  fallbackId: string | null | undefined,
): string {
  if (typeof publicId === 'string') {
    const trimmed = publicId.trim().toUpperCase();
    if (USER_ID_REGEX.test(trimmed)) return trimmed;
  }
  return formatUserId(fallbackId);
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

const VKSBIN_REGEX = /^[0-9A-Z]{5}$/;

/**
 * Returns `vksbin` if it is a valid 5-character uppercase alphanumeric VKSBIN;
 * otherwise deterministically derives one from `fallbackId`.
 */
export function resolveVksbin(
  vksbin: string | null | undefined,
  fallbackId: string | null | undefined,
): string {
  if (typeof vksbin === 'string') {
    const trimmed = vksbin.trim().toUpperCase();
    if (VKSBIN_REGEX.test(trimmed)) return trimmed;
  }
  return formatVksbin(fallbackId);
}



