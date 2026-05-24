/* eslint-disable no-console */
/**
 * Syncs Hookdeck destinations + connections to match the lifecycle of a
 * Vercel deployment.
 *
 *   pnpm hookdeck:sync ensure --pr <num> --url https://...
 *   pnpm hookdeck:sync ensure --env production --url https://...
 *   pnpm hookdeck:sync delete --pr <num>
 *
 * Assumes Hookdeck sources `helius-devnet` and `helius-mainnet` already
 * exist (created manually in Phase 0). Connection naming convention:
 *   destination: coinflip-pr-<num>  | coinflip-production | coinflip-main
 *   connection : same name as destination
 */

const HOOKDECK_API = 'https://api.hookdeck.com/2024-09-01';

type Args = {
  cmd: 'ensure' | 'delete';
  pr?: string;
  env?: 'production' | 'main';
  url?: string;
};

function parseArgs(argv: string[]): Args {
  const [cmd, ...rest] = argv;
  if (cmd !== 'ensure' && cmd !== 'delete') {
    throw new Error(`unknown command: ${cmd ?? '(none)'}; expected ensure|delete`);
  }
  const out: Args = { cmd };
  for (let i = 0; i < rest.length; i++) {
    const flag = rest[i];
    const val = rest[i + 1];
    if (flag === '--pr' && val) {
      out.pr = val;
      i++;
    } else if (flag === '--env' && (val === 'production' || val === 'main')) {
      out.env = val;
      i++;
    } else if (flag === '--url' && val) {
      out.url = val;
      i++;
    }
  }
  return out;
}

function destinationName(a: Args): string {
  if (a.pr) return `coinflip-pr-${a.pr}`;
  if (a.env) return `coinflip-${a.env}`;
  throw new Error('one of --pr or --env required');
}

function sourceForArgs(a: Args): string {
  return a.env === 'production' ? 'helius-mainnet' : 'helius-devnet';
}

async function api<T>(
  method: string,
  path: string,
  token: string,
  body?: unknown,
): Promise<T> {
  const res = await fetch(`${HOOKDECK_API}${path}`, {
    method,
    headers: {
      authorization: `Bearer ${token}`,
      'content-type': 'application/json',
    },
    body: body ? JSON.stringify(body) : undefined,
  });
  if (!res.ok) {
    const text = await res.text();
    throw new Error(`hookdeck ${method} ${path} → ${res.status}: ${text}`);
  }
  if (res.status === 204) return undefined as T;
  return (await res.json()) as T;
}

type ListResponse<T> = { models: T[]; pagination?: { next?: string | null } };

async function findByName<T extends { id: string; name?: string }>(
  endpoint: string,
  token: string,
  name: string,
): Promise<T | null> {
  const res = await api<ListResponse<T>>('GET', `${endpoint}?name=${encodeURIComponent(name)}`, token);
  return res.models.find((m) => m.name === name) ?? null;
}

async function ensure(a: Args, token: string): Promise<void> {
  if (!a.url) throw new Error('--url required for ensure');
  const name = destinationName(a);
  const sourceName = sourceForArgs(a);

  const source = await findByName<{ id: string }>('/sources', token, sourceName);
  if (!source) throw new Error(`hookdeck source not found: ${sourceName}`);

  let destination = await findByName<{ id: string; url: string }>(
    '/destinations',
    token,
    name,
  );
  if (!destination) {
    destination = await api<{ id: string; url: string }>('POST', '/destinations', token, {
      name,
      url: a.url,
    });
    console.log(`created destination ${name} → ${a.url}`);
  } else if (destination.url !== a.url) {
    await api('PUT', `/destinations/${destination.id}`, token, { url: a.url });
    console.log(`updated destination ${name} url → ${a.url}`);
  } else {
    console.log(`destination ${name} already up to date`);
  }

  const conn = await findByName<{ id: string }>('/connections', token, name);
  if (!conn) {
    await api('POST', '/connections', token, {
      name,
      source_id: source.id,
      destination_id: destination.id,
    });
    console.log(`created connection ${name}`);
  } else {
    console.log(`connection ${name} already present`);
  }
}

async function remove(a: Args, token: string): Promise<void> {
  const name = destinationName(a);
  if (a.env === 'production') {
    throw new Error('refusing to delete production connection');
  }
  const conn = await findByName<{ id: string }>('/connections', token, name);
  if (conn) {
    await api('DELETE', `/connections/${conn.id}`, token);
    console.log(`deleted connection ${name}`);
  }
  const dest = await findByName<{ id: string }>('/destinations', token, name);
  if (dest) {
    await api('DELETE', `/destinations/${dest.id}`, token);
    console.log(`deleted destination ${name}`);
  }
}

async function main() {
  const token = process.env.HOOKDECK_API_KEY;
  if (!token) throw new Error('HOOKDECK_API_KEY env var required');
  const args = parseArgs(process.argv.slice(2));
  if (args.cmd === 'ensure') await ensure(args, token);
  else await remove(args, token);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
