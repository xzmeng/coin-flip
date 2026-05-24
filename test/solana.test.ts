import { describe, expect, it } from 'vitest';
import { getNetwork, getRpcUrl } from '@/lib/solana';

describe('solana helpers', () => {
  it('returns rpc url from env', () => {
    expect(getRpcUrl()).toMatch(/^https?:\/\//);
  });
  it('returns network from env', () => {
    expect(getNetwork()).toBe('devnet');
  });
});
