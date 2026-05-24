import { NextResponse } from 'next/server';
import { sql } from 'drizzle-orm';
import { env } from '@/lib/env';
import { db } from '@/lib/db';

export const dynamic = 'force-dynamic';
export const runtime = 'nodejs';

export async function GET() {
  const e = env();
  let dbStatus: 'reachable' | 'unreachable' = 'reachable';
  try {
    await db().execute(sql`select 1`);
  } catch {
    dbStatus = 'unreachable';
  }

  return NextResponse.json({
    ok: dbStatus === 'reachable',
    network: e.NEXT_PUBLIC_SOLANA_NETWORK,
    commit: e.VERCEL_GIT_COMMIT_SHA ?? 'local',
    db: dbStatus,
  });
}
