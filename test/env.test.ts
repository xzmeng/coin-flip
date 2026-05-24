import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { env, resetEnvCacheForTests } from '@/lib/env';

const original = { ...process.env };

describe('env()', () => {
  beforeEach(() => {
    resetEnvCacheForTests();
    process.env = { ...original };
  });
  afterEach(() => {
    process.env = { ...original };
    resetEnvCacheForTests();
  });

  it('parses valid env', () => {
    const e = env();
    expect(e.NEXT_PUBLIC_SOLANA_NETWORK).toBe('devnet');
    expect(e.DATABASE_URL).toMatch(/^postgres:\/\//);
  });

  it('caches across calls', () => {
    expect(env()).toBe(env());
  });

  it('throws when required var missing', () => {
    delete process.env.DATABASE_URL;
    resetEnvCacheForTests();
    expect(() => env()).toThrow(/DATABASE_URL/);
  });

  it('throws when network value is invalid', () => {
    process.env.NEXT_PUBLIC_SOLANA_NETWORK = 'mainnet'; // wrong, should be mainnet-beta
    resetEnvCacheForTests();
    expect(() => env()).toThrow(/NEXT_PUBLIC_SOLANA_NETWORK/);
  });
});
