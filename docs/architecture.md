# Architecture

## High level

```mermaid
flowchart LR
  user[User wallet] -->|SOL transfer| solana[Solana]
  solana -->|tx confirmed| helius[Helius]
  helius -->|webhook| hookdeck[Hookdeck]
  hookdeck -->|fan-out| prod[Vercel: production / mainnet]
  hookdeck -->|fan-out| main[Vercel: main / devnet]
  hookdeck -->|fan-out| prN[Vercel: PR preview N]
  prod -.->|DB| neonProd[(Neon: production branch)]
  main -.->|DB| neonMain[(Neon: main branch)]
  prN  -.->|DB| neonPR[(Neon: PR branch)]
  browser[Browser] -->|GET /api/bets/recent every 1s| prod
  browser -->|GET /api/bets/recent every 1s| main
  prod & main & prN -->|alert on failure| tg[Telegram bot]
```

## Why these pieces

- **Hookdeck** in front of Helius lets us subscribe an arbitrary number of
  preview deployments without touching Helius (which caps free webhooks).
  Hookdeck also gives us retries, replay, and an event log we wouldn't get from
  a direct connection.
- **Neon** branching mirrors git branches one-for-one through its Vercel
  integration, so each PR has an isolated DB without manual provisioning.
- **SWR polling** (1 s) replaces realtime subscriptions. Trade-off: slightly
  staler UI vs. zero websocket infrastructure. At MVP scale this is cheaper and
  simpler; we can introduce edge caching with `s-maxage=1` once request volume
  warrants it.

## Webhook request lifecycle

1. User sends SOL to house wallet.
2. Helius detects the inbound transaction and POSTs the parsed event to its
   configured webhook URL — which is the Hookdeck source for that network.
3. Hookdeck signs the payload with `HOOKDECK_WEBHOOK_AUTH` and delivers it to
   every active destination (production for mainnet; main + all open PR
   previews for devnet).
4. Each receiver hits `POST /api/webhook/helius`, verifies the HMAC, and writes
   to `webhook_events` keyed by Hookdeck's event id (idempotent).
5. Settlement logic — when implemented — will read pending events out of this
   table, compute the result, and broadcast a payout transaction.

## Environment matrix

| Scope | Network | DB | House wallet | Payout broadcast |
|---|---|---|---|---|
| Production (mainnet) | `mainnet-beta` | Neon `production` branch | real wallet | yes |
| Main (devnet) | `devnet` | Neon `main` branch | shared devnet wallet | yes (devnet) |
| PR preview | `devnet` | Neon PR branch | shared devnet wallet | **dry-run** (added in business PR) |

The dry-run flag for PR previews doesn't exist yet — when payout logic lands,
it must be gated on a `PAYOUT_ENABLED` env that defaults to false in preview.
