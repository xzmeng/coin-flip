import { sql } from 'drizzle-orm';
import {
  bigint,
  index,
  jsonb,
  pgTable,
  serial,
  text,
  timestamp,
  uniqueIndex,
} from 'drizzle-orm/pg-core';

export const seeds = pgTable(
  'seeds',
  {
    id: serial('id').primaryKey(),
    validFrom: timestamp('valid_from', { withTimezone: true }).notNull(),
    validTo: timestamp('valid_to', { withTimezone: true }).notNull(),
    serverSeedHash: text('server_seed_hash').notNull(),
    serverSeed: text('server_seed'),
    createdAt: timestamp('created_at', { withTimezone: true })
      .notNull()
      .default(sql`now()`),
  },
  (t) => [uniqueIndex('seeds_valid_from_idx').on(t.validFrom)],
);

export const bets = pgTable(
  'bets',
  {
    id: serial('id').primaryKey(),
    txSignature: text('tx_signature').notNull(),
    userPubkey: text('user_pubkey').notNull(),
    amountLamports: bigint('amount_lamports', { mode: 'bigint' }).notNull(),
    seedId: serial('seed_id').notNull(),
    result: text('result'),
    payoutSignature: text('payout_signature'),
    payoutStatus: text('payout_status').notNull().default('pending'),
    createdAt: timestamp('created_at', { withTimezone: true })
      .notNull()
      .default(sql`now()`),
    updatedAt: timestamp('updated_at', { withTimezone: true })
      .notNull()
      .default(sql`now()`),
  },
  (t) => [
    uniqueIndex('bets_tx_signature_idx').on(t.txSignature),
    index('bets_created_at_idx').on(t.createdAt),
  ],
);

export const webhookEvents = pgTable(
  'webhook_events',
  {
    id: serial('id').primaryKey(),
    hookdeckEventId: text('hookdeck_event_id').notNull(),
    payload: jsonb('payload').notNull(),
    processedAt: timestamp('processed_at', { withTimezone: true }),
    createdAt: timestamp('created_at', { withTimezone: true })
      .notNull()
      .default(sql`now()`),
  },
  (t) => [uniqueIndex('webhook_events_hookdeck_event_id_idx').on(t.hookdeckEventId)],
);

export type Bet = typeof bets.$inferSelect;
export type WebhookEvent = typeof webhookEvents.$inferSelect;
export type Seed = typeof seeds.$inferSelect;
