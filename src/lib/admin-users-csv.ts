import type { AdminUser } from '@/types/admin';

const HEADERS = [
  'First name',
  'Last name',
  'Email',
  'Plan',
  'Sign-in',
  'Sections completed',
  'Signed up',
  'Last sign in',
];

/**
 * Quotes a CSV cell. Cells that start with =, +, - or @ get a leading
 * apostrophe so a spreadsheet shows them as text instead of running them as
 * a formula (sign-up names are typed by the public).
 */
export function csvCell(value: string | number | null | undefined): string {
  let text = value === null || value === undefined ? '' : String(value);
  if (/^[=+\-@\t\r]/.test(text)) text = `'${text}`;
  return `"${text.replace(/"/g, '""')}"`;
}

function isoDate(value: string | null): string {
  return value ? value.slice(0, 10) : '';
}

/** Confirmed sign-ups only, the same people the Users list shows by default. */
export function buildAdminUsersCsv(users: AdminUser[]): string {
  const rows = users
    .filter((user) => user.email_confirmed_at)
    .map((user) =>
      [
        user.first_name,
        user.last_name,
        user.email,
        user.account_type === 'free' ? 'Free' : 'POWER AGENT',
        user.auth_provider === 'wordpress' ? 'POWER AGENT login' : 'Email',
        `${user.sections_completed} of ${user.total_sections}`,
        isoDate(user.created_at),
        isoDate(user.last_sign_in_at),
      ]
        .map(csvCell)
        .join(',')
    );
  return [HEADERS.map(csvCell).join(','), ...rows].join('\r\n') + '\r\n';
}
