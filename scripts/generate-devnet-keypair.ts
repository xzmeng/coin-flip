import { Keypair } from '@solana/web3.js';
import bs58 from 'bs58';

const kp = Keypair.generate();
const base58Secret = bs58.encode(kp.secretKey);

console.log('Devnet house wallet keypair (store in Vercel env, do NOT commit):');
console.log('  pubkey :', kp.publicKey.toBase58());
console.log('  secret :', base58Secret);
console.log('');
console.log('Fund this address on devnet with:');
console.log(`  solana airdrop 2 ${kp.publicKey.toBase58()} --url https://api.devnet.solana.com`);
