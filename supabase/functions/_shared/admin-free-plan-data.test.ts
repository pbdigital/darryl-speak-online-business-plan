import type { User } from 'jsr:@supabase/supabase-js@2';
import { buildFreePlanReport, isTestAccount } from './admin-free-plan-data.ts';
import type { ProfileRow } from './admin-users-data.ts';

function assertEquals(actual: unknown, expected: unknown): void {
  const a = JSON.stringify(actual);
  const e = JSON.stringify(expected);
  if (a !== e) throw new Error(`Expected ${e}, received ${a}`);
}

const NOW = new Date('2026-11-30T00:00:00.000Z');

function authUser(id: string): User {
  return {
    id,
    email: `${id}@example.com`,
    created_at: '2026-01-01T00:00:00.000Z',
    last_sign_in_at: null,
  } as unknown as User;
}

function profile(id: string, overrides: Partial<ProfileRow> = {}): ProfileRow {
  return {
    id,
    first_name: null,
    last_name: null,
    is_admin: false,
    admin_granted_at: null,
    admin_granted_by: null,
    admin_revoked_at: null,
    admin_revoked_by: null,
    account_type: 'free',
    locked_at: null,
    lock_source: null,
    created_at: '2026-11-01T00:00:00.000Z',
    updated_at: '2026-11-01T00:00:00.000Z',
    ...overrides,
  };
}

Deno.test('counts the free plan funnel by sign-up window', () => {
  const report = buildFreePlanReport(
    {
      authUsers: ['a', 'b', 'c', 'old-member', 'staff'].map(authUser),
      profiles: [
        // a: signed up 2 days ago, started, finished section 3 and plan, printed
        profile('a'),
        // b: signed up 20 days ago, locked
        profile('b', { locked_at: '2026-11-29T00:00:00.000Z' }),
        // c: signed up 60 days ago via free plan, now a member
        profile('c', { account_type: 'member' }),
        // old-member: member who never used the free plan, not in the cohort
        profile('old-member', { account_type: 'member' }),
        // staff: tried the free plan, then made an admin (and so a member)
        profile('staff', { account_type: 'member', is_admin: true }),
      ],
      plans: [
        { id: 'plan-a', user_id: 'a', year: 2027 },
        { id: 'plan-a-old', user_id: 'a', year: 2026 },
      ],
      sections: [
        { id: 's1', business_plan_id: 'plan-a', section_key: 'swot', data: { x: 1 }, updated_at: '' },
        { id: 's2', business_plan_id: 'plan-a', section_key: 'income-planning', data: { y: 1 }, updated_at: '' },
      ],
      events: [
        { user_id: 'a', event_key: 'signed_up', created_at: '2026-11-28T00:00:00.000Z' },
        { user_id: 'a', event_key: 'section_done:income-planning', created_at: '2026-11-28T00:00:00.000Z' },
        { user_id: 'a', event_key: 'section_done:swot', created_at: '2026-11-28T00:00:00.000Z' },
        { user_id: 'a', event_key: 'plan_done', created_at: '2026-11-28T00:00:00.000Z' },
        { user_id: 'a', event_key: 'printed', created_at: '2026-11-28T00:00:00.000Z' },
        { user_id: 'b', event_key: 'signed_up', created_at: '2026-11-10T00:00:00.000Z' },
        { user_id: 'c', event_key: 'signed_up', created_at: '2026-10-01T00:00:00.000Z' },
        { user_id: 'staff', event_key: 'signed_up', created_at: '2026-11-27T00:00:00.000Z' },
      ],
    },
    NOW
  );

  assertEquals(report.funnel.all, {
    signed_up: 3,
    started: 1,
    finished_section_3: 1,
    finished_plan: 1,
    printed: 1,
    locked: 1,
    became_member: 1,
  });
  assertEquals(report.funnel.last_30_days.signed_up, 2);
  assertEquals(report.funnel.last_7_days.signed_up, 1);
  assertEquals(report.users.map((u) => u.id), ['a', 'b', 'c']);
  assertEquals(report.users[0].sections_done, 2);
  assertEquals(report.users[0].sections, ['swot', 'income-planning']);
  assertEquals(report.users[1].sections, []);
  assertEquals(report.section_counts.all, {
    reflection: 0,
    swot: 1,
    'income-planning': 1,
    mindset: 0,
    accountability: 0,
  });
  assertEquals(report.section_counts.last_7_days.swot, 1);
  assertEquals(report.users[2].joined, true);
});

Deno.test('leaves out free sign-ups that never confirmed their email', () => {
  const confirmed = (id: string): User =>
    ({ ...authUser(id), email_confirmed_at: '2026-11-01T00:05:00.000Z' }) as User;

  const report = buildFreePlanReport(
    {
      // old-confirmed: free account from before sign-up events existed
      // bot: signed up with someone else's email and never confirmed
      authUsers: [confirmed('old-confirmed'), authUser('bot')],
      profiles: [profile('old-confirmed'), profile('bot')],
      plans: [],
      sections: [],
      events: [],
    },
    NOW
  );

  assertEquals(report.users.map((u) => u.id), ['old-confirmed']);
  assertEquals(report.funnel.all.signed_up, 1);
});

Deno.test('leaves out test and staff sign-ups', () => {
  assertEquals(
    [
      'pbdigital.tester+bizplan10nov@gmail.com',
      'someone@pbdigital.com.au',
      'agent@example.test',
      'sarah@darryldavisseminars.com',
      'team@darrylspeaks.com',
      'cornacchiosb+2027plantest@gmail.com',
      'cornacchiosb+freeplan@gmail.com',
      'jane.agent@gmail.com',
      'jane+listings@gmail.com',
      'contest.winner@gmail.com',
    ].map(isTestAccount),
    [true, true, true, true, true, true, true, false, false, false]
  );

  const tester = { ...authUser('t'), email: 'pbdigital.tester+x@gmail.com', email_confirmed_at: '2026-11-01T00:00:00.000Z' } as unknown as User;
  const report = buildFreePlanReport(
    {
      authUsers: [tester, { ...authUser('r'), email_confirmed_at: '2026-11-01T00:00:00.000Z' } as unknown as User],
      profiles: [profile('t'), profile('r')],
      plans: [],
      sections: [],
      events: [],
    },
    NOW
  );
  assertEquals(report.users.map((u) => u.id), ['r']);
});

Deno.test('counts a finished section only when this year\'s plan has answers for it', () => {
  const report = buildFreePlanReport(
    {
      authUsers: ['a'].map(authUser),
      profiles: [profile('a')],
      plans: [{ id: 'plan-a', user_id: 'a', year: 2027 }],
      sections: [
        { id: 's1', business_plan_id: 'plan-a', section_key: 'reflection', data: { x: 1 }, updated_at: '' },
        { id: 's2', business_plan_id: 'plan-a', section_key: 'swot', data: {}, updated_at: '' },
      ],
      events: [
        { user_id: 'a', event_key: 'signed_up', created_at: '2026-11-28T00:00:00.000Z' },
        { user_id: 'a', event_key: 'section_done:reflection', created_at: '2026-11-28T00:00:00.000Z' },
        { user_id: 'a', event_key: 'section_done:swot', created_at: '2026-11-28T00:00:00.000Z' },
      ],
    },
    NOW
  );
  assertEquals(report.users[0].sections, ['reflection']);
  assertEquals(report.users[0].sections_done, 1);
});
