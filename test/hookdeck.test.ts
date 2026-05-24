import { createHmac } from 'node:crypto';
import { describe, expect, it } from 'vitest';
import { verifyHookdeckSignature } from '@/lib/hookdeck';

const SECRET = 'shh';

function sig(body: string) {
  return createHmac('sha256', SECRET).update(body, 'utf8').digest('base64');
}

describe('verifyHookdeckSignature', () => {
  it('returns false when header missing', () => {
    expect(verifyHookdeckSignature('body', null, SECRET)).toBe(false);
  });

  it('returns false on mismatched signature', () => {
    expect(verifyHookdeckSignature('body', sig('other'), SECRET)).toBe(false);
  });

  it('returns true on matching signature', () => {
    expect(verifyHookdeckSignature('body', sig('body'), SECRET)).toBe(true);
  });

  it('returns false when secret is wrong', () => {
    expect(verifyHookdeckSignature('body', sig('body'), 'wrong-secret')).toBe(false);
  });

  it('returns false when header length differs from expected', () => {
    // short non-base64-32-byte payload exercises the length-guard branch
    expect(verifyHookdeckSignature('body', 'abc', SECRET)).toBe(false);
  });
});
