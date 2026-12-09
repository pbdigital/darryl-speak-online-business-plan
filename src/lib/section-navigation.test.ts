// Run with: npm run test:unit
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { editableSteps, furthestReachableStep, nextUnfinishedSection } from './section-navigation.ts';

test('editable parts leave out Overview and Complete, in step order', () => {
  const names = { 5: 'Complete', 0: 'Overview', 2: 'Weaknesses', 1: 'Strengths', 4: 'Threats', 3: 'Opportunities' };
  assert.deepEqual(editableSteps(names), [
    { step: 1, name: 'Strengths' },
    { step: 2, name: 'Weaknesses' },
    { step: 3, name: 'Opportunities' },
    { step: 4, name: 'Threats' },
  ]);
});

test('a section with no parts has nothing to edit', () => {
  assert.deepEqual(editableSteps({ 0: 'Overview', 1: 'Complete' }), []);
  assert.deepEqual(editableSteps({}), []);
});

test('a finished section unlocks every step on a fresh browser', () => {
  assert.equal(furthestReachableStep(0, 6, true), 5);
});

test('an unfinished section only unlocks the steps already reached', () => {
  assert.equal(furthestReachableStep(3, 6, false), 3);
  assert.equal(furthestReachableStep(0, 6, false), 0);
});

test('after a section, go to the next unfinished one', () => {
  assert.equal(nextUnfinishedSection(1, [true, false, false, false, false]), 2);
});

test('a finished next section is skipped (Darryl finished 5 before 4)', () => {
  assert.equal(nextUnfinishedSection(3, [true, true, true, false, true]), 4);
  assert.equal(nextUnfinishedSection(4, [true, false, true, true, true]), 2);
});

test('it wraps round to an earlier unfinished section', () => {
  assert.equal(nextUnfinishedSection(4, [false, true, true, true, true]), 1);
});

test('when every section is finished there is no next section', () => {
  assert.equal(nextUnfinishedSection(4, [true, true, true, true, true]), null);
});

test('the section just left is never the next one', () => {
  assert.equal(nextUnfinishedSection(2, [true, false, true, true, true]), null);
});
