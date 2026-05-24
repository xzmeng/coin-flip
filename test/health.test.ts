import { beforeEach, describe, expect, it, vi } from 'vitest';

const executeMock = vi.fn();
vi.mock('@/lib/db', () => ({
  db: () => ({ execute: executeMock }),
  schema: {},
}));

describe('GET /api/health', () => {
  beforeEach(() => {
    executeMock.mockReset();
  });

  it('returns reachable when db query succeeds', async () => {
    executeMock.mockResolvedValueOnce([{ '?column?': 1 }]);
    const { GET } = await import('@/app/api/health/route');
    const res = await GET();
    const body = await res.json();
    expect(body.ok).toBe(true);
    expect(body.db).toBe('reachable');
    expect(body.network).toBe('devnet');
  });

  it('returns unreachable when db query throws', async () => {
    executeMock.mockRejectedValueOnce(new Error('connection refused'));
    const { GET } = await import('@/app/api/health/route');
    const res = await GET();
    const body = await res.json();
    expect(body.ok).toBe(false);
    expect(body.db).toBe('unreachable');
  });
});
