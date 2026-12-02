// Run with: npm run test:unit
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { buildAdminUsersCsv, csvCell } from './admin-users-csv.ts';
import type { AdminUser } from '../types/admin.ts';

const adminDir = fileURLToPath(new URL('../app/(dashboard)/admin/users/', import.meta.url));

// Sarah's 2 Dec 404: the Users list and the dashboard link to these, but the
// pages were never committed, so production answered 404.
test('every admin user page the dashboard links to exists', () => {
  for (const file of ['[id]/page.tsx', '[id]/plan/page.tsx', 'export/route.ts']) {
    assert.ok(existsSync(adminDir + file), `missing src/app/(dashboard)/admin/users/${file}`);
  }
});

function user(overrides: Partial<AdminUser>): AdminUser {
  return {
    id: '00000000-0000-0000-0000-000000000001',
    first_name: 'Jane',
    last_name: 'Agent',
    email: 'jane@example.com',
    is_admin: false,
    admin_granted_at: null,
    admin_granted_by: null,
    admin_revoked_at: null,
    admin_revoked_by: null,
    granted_by_name: null,
    account_type: 'free',
    locked_at: null,
    lock_source: null,
    created_at: '2026-12-01T15:00:00Z',
    updated_at: '2026-12-01T15:00:00Z',
    last_sign_in_at: null,
    email_confirmed_at: '2026-12-01T15:05:00Z',
    auth_provider: 'email',
    auth_created_at: '2026-12-01T15:00:00Z',
    sections_completed: 2,
    total_sections: 5,
    has_plan: true,
    ...overrides,
  };
}

test('the export lists confirmed sign-ups only', () => {
  const csv = buildAdminUsersCsv([
    user({}),
    user({ email: 'bot@example.com', email_confirmed_at: null }),
  ]);
  const lines = csv.trim().split('\r\n');
  assert.equal(lines.length, 2);
  assert.equal(
    lines[1],
    '"Jane","Agent","jane@example.com","Free","Email","2 of 5","2026-12-01",""'
  );
  assert.ok(!csv.includes('bot@example.com'));
});

test('cells that a spreadsheet would run as a formula are made text', () => {
  assert.equal(csvCell('=HYPERLINK("x")'), `"'=HYPERLINK(""x"")"`);
  assert.equal(csvCell('-1+2'), `"'-1+2"`);
  assert.equal(csvCell(null), '""');
});
