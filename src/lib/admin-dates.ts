/**
 * One date style for every admin page, in DDS's own time zone (New York).
 * Fixing the zone also means the server and the browser print the same text,
 * so React doesn't throw a hydration mismatch on admin pages.
 */
const ADMIN_TIME_ZONE = 'America/New_York';

const dateFormat = new Intl.DateTimeFormat('en-US', {
  timeZone: ADMIN_TIME_ZONE,
  month: 'short',
  day: 'numeric',
  year: 'numeric',
});

const dateTimeFormat = new Intl.DateTimeFormat('en-US', {
  timeZone: ADMIN_TIME_ZONE,
  month: 'short',
  day: 'numeric',
  year: 'numeric',
  hour: 'numeric',
  minute: '2-digit',
  timeZoneName: 'short',
});

/** "Dec 2, 2026", or the fallback when there's no date. */
export function formatAdminDate(value: string | null | undefined, fallback = '-'): string {
  if (!value) return fallback;
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? fallback : dateFormat.format(date);
}

/** "Dec 2, 2026, 5:47 PM EST", or the fallback when there's no date. */
export function formatAdminDateTime(value: string | null | undefined, fallback = '-'): string {
  if (!value) return fallback;
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? fallback : dateTimeFormat.format(date);
}
