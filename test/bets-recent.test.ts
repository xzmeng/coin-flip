import { beforeEach, describe, expect, it, vi } from 'vitest';

const limitMock = vi.fn();
const orderByMock = vi.fn(() => ({ limit: limitMock }));
const fromMock = vi.fn(() => ({ orderBy: orderByMock }));
const selectMock = vi.fn(() => ({ from: fromMock }));

vi.mock('@/lib/db', () => ({
  db: () => ({ select: selectMock }),
  schema: {
    bets: {
      id: 'id',
      txSignature: 'tx_signature',
      userPubkey: 'user_pubkey',
      amountLamports: 'amount_lamports',
      result: 'result',
      payoutStatus: 'payout_status',
      createdAt: 'created_at',
    },
  },
}));

describe('GET /api/bets/recent', () => {
  beforeEach(() => {
    limitMock.mockReset();
    orderByMock.mockClear();
    fromMock.mockClear();
    selectMock.mockClear();
  });

  it('returns serialized bets', async () => {
    const now = new Date('2026-05-24T00:00:00Z');
    limitMock.mockResolvedValueOnce([
      {
        id: 1,
        txSignature: 'sig-1',
        userPubkey: 'user-1',
        amountLamports: 1000n,
        result: 'heads',
        payoutStatus: 'sent',
        createdAt: now,
      },
    ]);
    const { GET } = await import('@/app/api/bets/recent/route');
    const res = await GET();
    const body = await res.json();
    expect(body.bets).toHaveLength(1);
    expect(body.bets[0].amountLamports).toBe('1000');
    expect(body.bets[0].createdAt).toBe(now.toISOString());
  });

  it('returns empty list on db error', async () => {
    limitMock.mockRejectedValueOnce(new Error('boom'));
    const { GET } = await import('@/app/api/bets/recent/route');
    const res = await GET();
    const body = await res.json();
    expect(res.status).toBe(200);
    expect(body.bets).toEqual([]);
  });
});
