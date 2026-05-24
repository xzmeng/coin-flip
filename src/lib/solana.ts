import { env } from '@/lib/env';

export function getRpcUrl(): string {
  return env().SOLANA_RPC_URL;
}

export function getNetwork(): 'devnet' | 'mainnet-beta' {
  return env().NEXT_PUBLIC_SOLANA_NETWORK;
}
