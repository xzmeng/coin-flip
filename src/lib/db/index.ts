import { neon } from '@neondatabase/serverless';
import { drizzle, type NeonHttpDatabase } from 'drizzle-orm/neon-http';
import { env } from '@/lib/env';
import * as schema from '@/lib/db/schema';

let cached: NeonHttpDatabase<typeof schema> | null = null;

export function db(): NeonHttpDatabase<typeof schema> {
  if (cached) return cached;
  const sql = neon(env().DATABASE_URL);
  cached = drizzle(sql, { schema });
  return cached;
}

export { schema };
