'use client';

import useSWR from 'swr';

type Bet = {
  id: number;
  txSignature: string;
  userPubkey: string;
  amountLamports: string;
  result: string | null;
  payoutStatus: string;
  createdAt: string;
};

const fetcher = (url: string): Promise<{ bets: Bet[] }> =>
  fetch(url).then((r) => {
    if (!r.ok) throw new Error(`HTTP ${r.status}`);
    return r.json();
  });

export function BetsList() {
  const { data, error, isLoading } = useSWR<{ bets: Bet[] }>('/api/bets/recent', fetcher, {
    refreshInterval: 1000,
    refreshWhenHidden: false,
    revalidateOnFocus: true,
  });

  if (isLoading) return <p style={{ opacity: 0.6 }}>Loading…</p>;
  if (error) return <p style={{ color: '#ff6b6b' }}>Error: {String(error)}</p>;
  if (!data || data.bets.length === 0) return <p style={{ opacity: 0.6 }}>No bets yet.</p>;

  return (
    <ul style={{ listStyle: 'none', padding: 0 }}>
      {data.bets.map((b) => (
        <li
          key={b.id}
          style={{
            padding: '0.5rem 0',
            borderBottom: '1px solid #222',
            fontFamily: 'ui-monospace, monospace',
            fontSize: '0.9rem',
          }}
        >
          {b.txSignature.slice(0, 8)}… {b.amountLamports} lamports — {b.result ?? 'pending'}
        </li>
      ))}
    </ul>
  );
}
