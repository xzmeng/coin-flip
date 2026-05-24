import { NextResponse } from 'next/server';
import { desc } from 'drizzle-orm';
import { db, schema } from '@/lib/db';

export const dynamic = 'force-dynamic';
export const runtime = 'nodejs';

export async function GET() {
  try {
    const rows = await db()
      .select({
        id: schema.bets.id,
        txSignature: schema.bets.txSignature,
        userPubkey: schema.bets.userPubkey,
        amountLamports: schema.bets.amountLamports,
        result: schema.bets.result,
        payoutStatus: schema.bets.payoutStatus,
        createdAt: schema.bets.createdAt,
      })
      .from(schema.bets)
      .orderBy(desc(schema.bets.createdAt))
      .limit(50);

    return NextResponse.json({
      bets: rows.map((r) => ({
        ...r,
        amountLamports: r.amountLamports.toString(),
        createdAt: r.createdAt.toISOString(),
      })),
    });
  } catch (err) {
    console.error('[bets/recent] db error', err);
    return NextResponse.json({ bets: [] }, { status: 200 });
  }
}
