# Notes for future Claude sessions

This repo's main user-facing doc is `README.md`. This file is for things you
should know that aren't worth putting in the README.

## State

Bootstrap PR landed. Files exist, CI is wired, but business logic is empty
shells. Anything to do with bets / payouts / seeds is intentionally a TODO.

## Conventions

- Server-only modules read env via `env()` from `src/lib/env.ts`. Never read
  `process.env.*` directly outside that file (it skips validation).
- `db()` from `src/lib/db` is lazy + cached — call it inside handlers, not at
  module top level.
- API routes use `runtime = 'nodejs'` (Neon HTTP driver works fine on edge too,
  but node is the safe default until we measure cold starts).
- Tests live in `test/`, mirror `src/` paths informally. Set required env in
  `test/setup.ts`; per-test overrides go through `resetEnvCacheForTests()`.

## Branch & deploy

- Dev branch: `claude/great-planck-avHwg` (this session's branch)
- `main` → devnet preview. `production` → mainnet.
- Vercel's production branch is set to `production` (not main).

## Don't do

- Don't promote to production without `main` being green.
- Don't add `--no-verify` or skip CI without asking.
- Don't widen webhook handler to actually settle bets — that's a separate PR.
