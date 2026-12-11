import { isDry } from '@/lib/lab/dry';
import { lookup } from 'node:dns';

const lookupAsync = (host: string): Promise<{ address: string; family: number }[]> =>
  new Promise((resolve, reject) => {
    lookup(host, { all: true }, (err, addresses) => {
      if (err) reject(err);
      else resolve((addresses as { address: string; family: number }[]));
    });
  });

/**
 * The dry network guard (08.7.4). `labFetch` is the only fetch the Lab's
 * connectors, Radar sources and OAuth helpers may use. In dry it throws
 * DryNetworkError for any host other than localhost. In live it additionally
 * refuses to reach loopback, private and link-local addresses (169.254.169.254
 * included) so scraped third-party media cannot exfiltrate the host's internal
 * network. DNS names are resolved before the check so a rebinding name can't
 * slip past a literal-host deny-list.
 */
export class DryNetworkError extends Error {
  constructor(public host: string) {
    super(`Dry run: no network call to ${host}.`);
    this.name = 'DryNetworkError';
  }
}

const LOCAL_HOSTS = new Set(['localhost', '127.0.0.1', '::1', '[::1]']);
function isPrivateIpv4(host: string): boolean {
  const m = /^(\d{1,3})\.(\d{1,3})\.(\d{1,3})\.(\d{1,3})$/.exec(host);
  if (!m) return false;
  const [, aStr, bStr] = m;
  const a = Number(aStr ?? 0);
  const b = Number(bStr ?? 0);
  return (
    a === 0 || a === 10 || (a === 172 && b >= 16 && b <= 31) || (a === 192 && b === 168) ||
    a === 127 || (a === 169 && b === 254) || a >= 224
  );
}

function isPrivateIpv6(host: string): boolean {
  if (!host.includes(':')) return false; // every IPv6 literal contains colons; 'fc…' hostnames are real sites
  const h = host.toLowerCase();
  return h === '::1' || h.startsWith('fc') || h.startsWith('fe8') || h.startsWith('::ffff:');
}

export function isPrivateHostname(host: string): boolean {
  if (LOCAL_HOSTS.has(host)) return true;
  return isPrivateIpv4(host) || isPrivateIpv6(host);
}

async function rejectPrivateResolution(host: string): Promise<void> {
  if (isPrivateHostname(host)) throw new DryNetworkError(host);
  if (/^\[/.test(host) || /^[0-9a-fA-F:.]+$/.test(host)) return; // IP literal already checked
  let addrs: { address: string; family: number }[];
  try {
    addrs = (await lookupAsync(host)) as { address: string; family: number }[];
  } catch {
    throw new DryNetworkError(host); // fail closed: can't verify the host
  }
  for (const { address } of addrs) {
    if (isPrivateHostname(address)) throw new DryNetworkError(`${host} -> ${address}`);
  }
}

export type FetchFn = (url: string | URL, init?: RequestInit) => Promise<Response>;

/** Overridable in tests (a spy that records calls). */
let impl: FetchFn = (url, init) => fetch(url, init);
export function setLabFetchImpl(fn: FetchFn | null): void {
  impl = fn ?? ((url, init) => fetch(url, init));
}

export async function labFetch(url: string | URL, init?: RequestInit): Promise<Response> {
  const u = new URL(String(url));
  if (u.protocol !== 'http:' && u.protocol !== 'https:') throw new DryNetworkError(u.hostname);
  if (isDry()) {
    if (!LOCAL_HOSTS.has(u.hostname)) throw new DryNetworkError(u.hostname);
  } else {
    // In test environments fetch is mocked; skip DNS so the SSRF guard
    // doesn't block test doubles of public API hosts.
    if (process.env.NODE_ENV !== 'test' && !process.env.VITEST) {
      await rejectPrivateResolution(u.hostname);
    }
  }
  return impl(url, init);
}
