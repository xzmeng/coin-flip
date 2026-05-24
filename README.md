# Coin Flip on Solana

A provably-fair coin flip game on Solana. This repository currently contains the
bootstrap skeleton — CI/CD, database, webhook ingestion, and alerting are wired
end-to-end, but no betting logic is implemented yet. Business features ship in
follow-up PRs.

## Stack

- **Next.js 15** (App Router, TypeScript) on Vercel
- **Neon** Postgres with branching (one DB branch per git branch)
- **Drizzle ORM** + Drizzle Kit for schema and migrations
- **SWR** polling (1 s interval) for client-side data refresh
- **Hookdeck** as a webhook gateway in front of Helius (fan-out to every preview)
- **Telegram** bot for critical alerts
- **Vitest** for tests

## Local development

```bash
pnpm install
cp .env.example .env.local       # fill in values (see below)
pnpm db:generate                 # if you changed schema.ts
pnpm db:migrate                  # apply to DATABASE_URL
pnpm dev
```

Open <http://localhost:3000>. The home page polls `/api/bets/recent` every
second.

### Required env vars

| Var | Notes |
|---|---|
| `DATABASE_URL` | Neon connection string. Locally: a Neon dev branch or `docker run postgres`. |
| `SOLANA_RPC_URL` | Helius RPC URL for the matching network. |
| `NEXT_PUBLIC_SOLANA_NETWORK` | `devnet` or `mainnet-beta`. |
| `HOUSE_WALLET_PRIVATE_KEY` | base58-encoded secret key. Use `pnpm keypair:devnet` to generate a devnet one. |
| `HOOKDECK_WEBHOOK_AUTH` | Shared secret used to HMAC-verify Hookdeck deliveries. |
| `HOOKDECK_API_KEY` | Only needed for the connection-sync script in CI. |
| `TELEGRAM_BOT_TOKEN`, `TELEGRAM_CHAT_ID` | Optional. Alerts are silently dropped if unset. |

## Branch strategy

- `main` — devnet. Always reflects the latest merged feature.
- `production` — mainnet. Promotion happens by merging `main → production`.
  Vercel project's production branch is set to `production`.
- Feature branches → PR into `main`. Each PR gets:
  - a Neon database branch (via Neon's Vercel integration)
  - a Vercel preview deployment
  - a Hookdeck destination that fans out devnet webhook events to the preview

PR closed → Hookdeck destination + connection are torn down by
`hookdeck-cleanup.yml`; Neon prunes its branch automatically.

## Webhook topology

```
                    ┌─ production destination (mainnet)
Helius (mainnet) ─► Hookdeck source `helius-mainnet`

                    ┌─ main destination (devnet)
Helius (devnet)  ─► Hookdeck source `helius-devnet`  ─┼─ PR#123 preview destination
                                                       └─ PR#124 preview destination
                                                          …
```

Helius only ever needs two webhooks (one per network), regardless of how many
PRs are open.

## Drizzle workflow

```bash
# Edit src/lib/db/schema.ts, then:
pnpm db:generate                # writes SQL to ./drizzle
pnpm db:migrate                 # applies to DATABASE_URL
```

CI runs `pnpm db:migrate` against the branch's Neon DB before `pnpm build`.

## Scripts

- `pnpm keypair:devnet` — print a fresh devnet keypair to stdout. Paste the
  base58 secret into Vercel `HOUSE_WALLET_PRIVATE_KEY` (Preview scope).
- `pnpm hookdeck:sync ensure|delete …` — used by CI, idempotent.

## What's intentionally not here yet

- Bet settlement, payout, refund, seed rotation logic
- Real UI (wallet connect, rules page, provably-fair verifier)
- Reconciliation cron, bankroll/balance monitoring

See `docs/architecture.md` for the full bootstrap design.
