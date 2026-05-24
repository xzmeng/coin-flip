import { NextResponse } from 'next/server';
import { env } from '@/lib/env';
import { db, schema } from '@/lib/db';
import { alert } from '@/lib/alert';
import { verifyHookdeckSignature } from '@/lib/hookdeck';

export const dynamic = 'force-dynamic';
export const runtime = 'nodejs';

export async function POST(req: Request) {
  const rawBody = await req.text();
  const signature = req.headers.get('x-hookdeck-signature');
  const eventId =
    req.headers.get('x-hookdeck-event-id') ?? req.headers.get('hookdeck-event-id');

  const secret = env().HOOKDECK_WEBHOOK_AUTH;
  if (!verifyHookdeckSignature(rawBody, signature, secret)) {
    await alert('error', 'webhook signature verification failed');
    return NextResponse.json({ error: 'invalid signature' }, { status: 401 });
  }

  if (!eventId) {
    await alert('error', 'webhook missing event id');
    return NextResponse.json({ error: 'missing event id' }, { status: 400 });
  }

  let payload: unknown;
  try {
    payload = JSON.parse(rawBody);
  } catch {
    return NextResponse.json({ error: 'invalid json' }, { status: 400 });
  }

  try {
    await db()
      .insert(schema.webhookEvents)
      .values({ hookdeckEventId: eventId, payload })
      .onConflictDoNothing({ target: schema.webhookEvents.hookdeckEventId });
  } catch (err) {
    console.error('[webhook/helius] db insert failed', err);
    await alert('error', `webhook db insert failed: ${(err as Error).message}`);
    return NextResponse.json({ error: 'db error' }, { status: 500 });
  }

  return NextResponse.json({ ok: true });
}
