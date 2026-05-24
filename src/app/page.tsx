import { env } from '@/lib/env';
import { BetsList } from '@/components/bets-list';

export const dynamic = 'force-dynamic';

export default function Page() {
  const network = env().NEXT_PUBLIC_SOLANA_NETWORK;
  const commit = env().VERCEL_GIT_COMMIT_SHA?.slice(0, 7) ?? 'local';
  return (
    <main style={{ maxWidth: 720, margin: '0 auto' }}>
      <header style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline' }}>
        <h1 style={{ margin: 0 }}>Coin Flip — {network}</h1>
        <code style={{ opacity: 0.6 }}>{commit}</code>
      </header>
      <p style={{ opacity: 0.7 }}>
        Bootstrap skeleton. Business logic ships in follow-up PRs.
      </p>
      <BetsList />
    </main>
  );
}
