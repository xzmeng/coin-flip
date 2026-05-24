import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { resetEnvCacheForTests } from '@/lib/env';

const originalEnv = { ...process.env };

describe('alert', () => {
  beforeEach(() => {
    vi.restoreAllMocks();
    process.env = { ...originalEnv };
    resetEnvCacheForTests();
  });

  afterEach(() => {
    process.env = { ...originalEnv };
    resetEnvCacheForTests();
  });

  it('drops silently when telegram not configured', async () => {
    delete process.env.TELEGRAM_BOT_TOKEN;
    delete process.env.TELEGRAM_CHAT_ID;
    const warnSpy = vi.spyOn(console, 'warn').mockImplementation(() => {});
    const fetchSpy = vi.spyOn(globalThis, 'fetch').mockResolvedValue(new Response('{}'));
    const { alert } = await import('@/lib/alert');
    await alert('error', 'boom');
    expect(fetchSpy).not.toHaveBeenCalled();
    expect(warnSpy).toHaveBeenCalled();
  });

  it('posts to telegram with network prefix when configured', async () => {
    process.env.TELEGRAM_BOT_TOKEN = 'token';
    process.env.TELEGRAM_CHAT_ID = '123';
    const fetchSpy = vi
      .spyOn(globalThis, 'fetch')
      .mockResolvedValue(new Response('{"ok":true}'));
    const { alert } = await import('@/lib/alert');
    await alert('warn', 'low balance');
    expect(fetchSpy).toHaveBeenCalledOnce();
    const [url, init] = fetchSpy.mock.calls[0]!;
    expect(url).toContain('/bottoken/sendMessage');
    const body = JSON.parse((init as RequestInit).body as string);
    expect(body.chat_id).toBe('123');
    expect(body.text).toBe('[devnet][warn] low balance');
  });

  it('adds [preview] prefix when VERCEL_ENV=preview', async () => {
    process.env.TELEGRAM_BOT_TOKEN = 'token';
    process.env.TELEGRAM_CHAT_ID = '123';
    process.env.VERCEL_ENV = 'preview';
    const fetchSpy = vi
      .spyOn(globalThis, 'fetch')
      .mockResolvedValue(new Response('{"ok":true}'));
    const { alert } = await import('@/lib/alert');
    await alert('info', 'hi');
    const body = JSON.parse((fetchSpy.mock.calls[0]![1] as RequestInit).body as string);
    expect(body.text).toBe('[preview][devnet][info] hi');
  });

  it('does not throw when telegram fetch fails', async () => {
    process.env.TELEGRAM_BOT_TOKEN = 'token';
    process.env.TELEGRAM_CHAT_ID = '123';
    vi.spyOn(globalThis, 'fetch').mockRejectedValue(new Error('network'));
    const errSpy = vi.spyOn(console, 'error').mockImplementation(() => {});
    const { alert } = await import('@/lib/alert');
    await expect(alert('error', 'x')).resolves.toBeUndefined();
    expect(errSpy).toHaveBeenCalled();
  });

  it('logs when telegram returns non-2xx', async () => {
    process.env.TELEGRAM_BOT_TOKEN = 'token';
    process.env.TELEGRAM_CHAT_ID = '123';
    vi.spyOn(globalThis, 'fetch').mockResolvedValue(
      new Response('rate limit', { status: 429 }),
    );
    const errSpy = vi.spyOn(console, 'error').mockImplementation(() => {});
    const { alert } = await import('@/lib/alert');
    await alert('error', 'x');
    expect(errSpy).toHaveBeenCalled();
  });
});
