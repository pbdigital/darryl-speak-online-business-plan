// Run with: npm run test:unit
import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  hasLinkToken,
  linkPageCopy,
  linkPageQuery,
  readEmailLink,
  safeNext,
} from './email-link.ts';

const read = (query: string) => readEmailLink(new URLSearchParams(query));

// Ruth, 20 Dec: her reset link was used up before she clicked it. The values
// must survive the hop from the email link to the button page unchanged.
test('the button page gets the same token, type and next as the email link', () => {
  const link = read('token_hash=abc123&type=recovery&next=/reset-password');
  assert.equal(hasLinkToken(link), true);
  const carried = read(linkPageQuery(link));
  assert.deepEqual(carried, link);
});

test('a link with no token, or a token with no type, has nothing to check', () => {
  assert.equal(hasLinkToken(read('')), false);
  assert.equal(hasLinkToken(read('token_hash=abc')), false);
  assert.equal(hasLinkToken(read('type=recovery')), false);
  assert.equal(hasLinkToken(read('code=xyz')), true);
});

test('an unknown type is dropped rather than passed to Supabase', () => {
  assert.equal(read('token_hash=abc&type=nonsense').type, null);
});

test('the page says what the button will do', () => {
  assert.equal(linkPageCopy(read('token_hash=a&type=recovery')).button, 'Set my new password');
  assert.equal(linkPageCopy(read('token_hash=a&type=signup')).button, 'Confirm my email');
  // A PKCE reset link has no type, so the reset page in next tells us.
  assert.equal(linkPageCopy(read('code=a&next=/reset-password')).button, 'Set my new password');
  assert.equal(linkPageCopy(read('code=a')).button, 'Continue');
});

test('next only allows same-site paths', () => {
  assert.equal(safeNext('/reset-password'), '/reset-password');
  assert.equal(safeNext('//evil.example'), '/plan');
  assert.equal(safeNext('https://evil.example'), '/plan');
  assert.equal(safeNext('/\\evil.example'), '/plan');
  assert.equal(safeNext(null), '/plan');
});
