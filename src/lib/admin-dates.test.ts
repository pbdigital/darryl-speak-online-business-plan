// Run with: npm run test:unit
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { formatAdminDate, formatAdminDateTime } from './admin-dates.ts';
import { matchesCompletion } from './admin-users-filter.ts';

// Tester, 3 Dec: one sign-up showed as 26/11 on Users and Nov 25 on the
// member page. Admin dates now always use New York time, whatever the
// browser's or server's zone.
test('admin dates use New York time and one style', () => {
  assert.equal(formatAdminDate('2026-11-26T02:30:00Z'), 'Nov 25, 2026');
  assert.equal(formatAdminDateTime('2026-12-02T22:47:00Z'), 'Dec 2, 2026, 5:47 PM EST');
  assert.equal(formatAdminDate(null), '-');
  assert.equal(formatAdminDateTime(null, 'Never'), 'Never');
  assert.equal(formatAdminDate('not a date'), '-');
});

// Tester, 3 Dec: Not Started found 8 members and missed 264 at 0%.
test('Not Started includes members whose plan has no saved section', () => {
  const noPlan = { sections_completed: 0, total_sections: 5 };
  const started = { sections_completed: 2, total_sections: 5 };
  const done = { sections_completed: 5, total_sections: 5 };
  assert.equal(matchesCompletion(noPlan, 'not-started'), true);
  assert.equal(matchesCompletion(started, 'not-started'), false);
  assert.equal(matchesCompletion(started, 'in-progress'), true);
  assert.equal(matchesCompletion(done, 'in-progress'), false);
  assert.equal(matchesCompletion(done, 'completed'), true);
  assert.equal(matchesCompletion(noPlan, 'completed'), false);
  assert.equal(matchesCompletion(noPlan, 'all'), true);
});
