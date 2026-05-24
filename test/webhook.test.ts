import { createHmac } from 'node:crypto';
import { beforeEach, describe, expect, it, vi } from 'vitest';

const onConflictDoNothing = vi.fn().mockResolvedValue(undefined);
const valuesMock = vi.fn(() => ({ onConflictDoNothing }));
const insertMock = vi.fn(() => ({ values: valuesMock }));

vi.mock('@/lib/db', () => ({
  db: () => ({ insert: insertMock }),
  schema: { webhookEvents: { hookdeckEventId: 'hookdeck_event_id' } },
}));

const alertMock = vi.fn().mockResolvedValue(undefined);
vi.mock('@/lib/alert', () => ({ alert: alertMock }));

function sign(body: string, secret = 'test-secret'): string {
  return createHmac('sha256', secret).update(body, 'utf8').digest('base64');
}

function makeRequest(body: string, headers: Record<string, string>): Request {
  return new Request('http://localhost/api/webhook/helius', {
    method: 'POST',
    headers,
    body,
  });
}

describe('POST /api/webhook/helius', () => {
  beforeEach(() => {
    insertMock.mockClear();
    valuesMock.mockClear();
    onConflictDoNothing.mockClear();
    alertMock.mockClear();
  });

  it('rejects missing signature with 401 and alerts', async () => {
    const { POST } = await import('@/app/api/webhook/helius/route');
    const res = await POST(makeRequest('{}', {}));
    expect(res.status).toBe(401);
    expect(alertMock).toHaveBeenCalledWith('error', expect.stringContaining('signature'));
    expect(insertMock).not.toHaveBeenCalled();
  });

  it('rejects bad signature with 401', async () => {
    const { POST } = await import('@/app/api/webhook/helius/route');
    const res = await POST(
      makeRequest('{"a":1}', {
        'x-hookdeck-signature': sign('{"different":true}'),
        'x-hookdeck-event-id': 'evt_1',
      }),
    );
    expect(res.status).toBe(401);
    expect(insertMock).not.toHaveBeenCalled();
  });

  it('rejects missing event id with 400', async () => {
    const body = '{"ok":true}';
    const { POST } = await import('@/app/api/webhook/helius/route');
    const res = await POST(
      makeRequest(body, { 'x-hookdeck-signature': sign(body) }),
    );
    expect(res.status).toBe(400);
    expect(alertMock).toHaveBeenCalled();
  });

  it('rejects invalid json with 400', async () => {
    const body = 'not-json';
    const { POST } = await import('@/app/api/webhook/helius/route');
    const res = await POST(
      makeRequest(body, {
        'x-hookdeck-signature': sign(body),
        'x-hookdeck-event-id': 'evt_2',
      }),
    );
    expect(res.status).toBe(400);
  });

  it('persists event with idempotency on valid signed payload', async () => {
    const body = JSON.stringify({ kind: 'tx', sig: 'abc' });
    const { POST } = await import('@/app/api/webhook/helius/route');
    const res = await POST(
      makeRequest(body, {
        'x-hookdeck-signature': sign(body),
        'x-hookdeck-event-id': 'evt_3',
      }),
    );
    expect(res.status).toBe(200);
    expect(insertMock).toHaveBeenCalledTimes(1);
    expect(valuesMock).toHaveBeenCalledWith({
      hookdeckEventId: 'evt_3',
      payload: { kind: 'tx', sig: 'abc' },
    });
    expect(onConflictDoNothing).toHaveBeenCalled();
  });

  it('returns 500 and alerts when db insert throws', async () => {
    onConflictDoNothing.mockRejectedValueOnce(new Error('db down'));
    const body = JSON.stringify({ kind: 'tx' });
    const { POST } = await import('@/app/api/webhook/helius/route');
    const res = await POST(
      makeRequest(body, {
        'x-hookdeck-signature': sign(body),
        'x-hookdeck-event-id': 'evt_4',
      }),
    );
    expect(res.status).toBe(500);
    expect(alertMock).toHaveBeenCalledWith('error', expect.stringContaining('db'));
  });
});
