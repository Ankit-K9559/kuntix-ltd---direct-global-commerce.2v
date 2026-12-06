/**
 * Shared client-side input sanitization and bounds-validation helpers.
 */

const CONTROL_CHARS_RE = /[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g;
const ANGLE_BRACKETS_RE = /[<>]/g;

export function sanitizeSingleLine(value: string, maxLength = 160): string {
  return value
    .replace(/[\r\n]+/g, ' ')
    .replace(CONTROL_CHARS_RE, '')
    .replace(ANGLE_BRACKETS_RE, '')
    .replace(/\s{2,}/g, ' ')
    .trim()
    .slice(0, maxLength);
}

export function sanitizeMultiline(value: string, maxLength = 1200): string {
  return value
    .replace(/\r\n/g, '\n')
    .replace(/\r/g, '\n')
    .replace(CONTROL_CHARS_RE, '')
    .replace(ANGLE_BRACKETS_RE, '')
    .trim()
    .slice(0, maxLength);
}

export function sanitizeFilename(value: string, fallback = 'document'): string {
  const cleaned = value.replace(/[^A-Za-z0-9._-]/g, '-').replace(/-+/g, '-').slice(0, 80);
  return cleaned || fallback;
}

export function isValidCorporateEmail(value: string): boolean {
  const trimmed = value.trim();
  if (trimmed.length < 5 || trimmed.length > 254) return false;
  return /^[^\s@<>]+@[^\s@<>]+\.[^\s@<>]{2,}$/.test(trimmed);
}

export function clampInteger(
  raw: string | number,
  min: number,
  max: number,
  fallback: number
): number {
  const num = typeof raw === 'number' ? raw : Number(raw);
  if (!Number.isFinite(num)) return fallback;
  return Math.min(max, Math.max(min, Math.round(num)));
}
