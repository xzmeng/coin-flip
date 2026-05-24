import { env } from '@/lib/env';

export type AlertLevel = 'info' | 'warn' | 'error';

export async function alert(level: AlertLevel, message: string): Promise<void> {
  const e = env();
  const network = e.NEXT_PUBLIC_SOLANA_NETWORK;
  const prefix = e.VERCEL_ENV === 'preview' ? '[preview]' : '';
  const text = `${prefix}[${network}][${level}] ${message}`.trim();

  if (!e.TELEGRAM_BOT_TOKEN || !e.TELEGRAM_CHAT_ID) {
    console.warn('[alert] telegram not configured, dropping:', text);
    return;
  }

  try {
    const res = await fetch(
      `https://api.telegram.org/bot${e.TELEGRAM_BOT_TOKEN}/sendMessage`,
      {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ chat_id: e.TELEGRAM_CHAT_ID, text }),
      },
    );
    if (!res.ok) {
      console.error('[alert] telegram returned', res.status, await res.text());
    }
  } catch (err) {
    console.error('[alert] telegram fetch failed', err);
  }
}
