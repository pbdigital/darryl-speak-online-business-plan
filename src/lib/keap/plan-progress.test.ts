// Run with: npm run test:unit
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { allSectionsComplete, hasAnswer, hasSavedSinceCreated } from './plan-progress.ts';

const created = '2026-11-05T00:00:00.000Z';

test('an empty or blank section is not an answer', () => {
  assert.equal(hasAnswer({}), false);
  assert.equal(hasAnswer({ goals: [{ name: ' ', amount: null }], total: 0, done: false }), false);
  assert.equal(hasAnswer({ goals: [{ name: 'Trip', amount: null }] }), true);
  assert.equal(hasAnswer({ income: 120000 }), true);
});

test("a member plan copied forward hasn't been started until the agent saves", () => {
  const copied = [{ section_key: 'swot', data: { strengths: 'Referrals' }, updated_at: created }];
  assert.equal(hasSavedSinceCreated(created, copied), false);
  const edited = [...copied, { section_key: 'mindset', data: { word: 'Focus' }, updated_at: '2026-12-10T01:00:00Z' }];
  assert.equal(hasSavedSinceCreated(created, edited), true);
});

test('a save of nothing still does not count as started', () => {
  const blank = [{ section_key: 'swot', data: { strengths: '' }, updated_at: '2026-12-10T01:00:00Z' }];
  assert.equal(hasSavedSinceCreated(created, blank), false);
});

test('a save in the first seconds after the plan is created is part of creating it', () => {
  const early = [{ section_key: 'swot', data: { strengths: 'x' }, updated_at: '2026-11-05T00:00:03Z' }];
  assert.equal(hasSavedSinceCreated(created, early), false);
});

test('finished needs every section present and complete', () => {
  const keys = ['a', 'b'];
  const done = (_key: string, data: Record<string, unknown>) => data.ok === true;
  const both = [
    { section_key: 'a', data: { ok: true }, updated_at: created },
    { section_key: 'b', data: { ok: true }, updated_at: created },
  ];
  assert.equal(allSectionsComplete(keys, both, done), true);
  assert.equal(allSectionsComplete(keys, both.slice(0, 1), done), false);
  assert.equal(allSectionsComplete(keys, [both[0], { ...both[1], data: { ok: false } }], done), false);
});
