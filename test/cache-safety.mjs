/**
 * Guards against one person's session or data reaching another through a cache (static checks of the source).
 * - server.ts: the cached (revalidate) lookups never forward a cookie, and lookup() refuses that combination.
 * - http.ts: the browser may store only the public directory; every other request is cache: 'no-store'.
 * - /api/revalidate takes the slug from the caller's own session, never from the request.
 */
import { readFileSync } from 'node:fs';
import assert from 'node:assert/strict';

const server = readFileSync('src/lib/api/server.ts', 'utf8');
const http = readFileSync('src/lib/api/http.ts', 'utf8');
const route = readFileSync('src/app/api/revalidate/route.ts', 'utf8');

assert.match(server, /if \(forwardSession && revalidate\) throw/, 'lookup must refuse a cached fetch that carries a cookie');
for (const [call] of server.matchAll(/(?:fetchLawyer|lookup<string\[\]>)\([^;]*PUBLIC_REVALIDATE_S[^;]*;/g)) {
  assert.match(call, /, false,/, `cached lookup must not forward the session: ${call}`);
}
const directory = server.slice(server.indexOf('async function directoryPage'), server.indexOf('export async function fetchDirectory'));
assert.ok(directory.includes('revalidate') && !/cookie/i.test(directory), 'directory fetch is cached and carries no cookie');

const policy = http.slice(http.indexOf('function cachePolicy'), http.indexOf('/**\n * One attempt'));
assert.match(policy, /'default' : 'no-store'/, 'only the public directory may use the default browser cache');
assert.match(policy, /\^\\\/lawyers\(\\\/\[\^\/\]\+\)\?\$/, 'public directory pattern must not match /lawyers/{id}/slots');
const pattern = /^\/lawyers(\/[^/]+)?$/;
for (const ok of ['/lawyers', '/lawyers/cities', '/lawyers/some-slug']) assert.ok(pattern.test(ok), ok);
for (const no of ['/auth/session', '/me/profile', '/lawyers/x/slots', '/lawyers/x/slot-days', '/bookings/1']) assert.ok(!pattern.test(no), no);

assert.ok(route.includes('fetchOwnSlug()') && /export async function POST\(\)/.test(route), 'revalidate takes no input: the slug comes from the session');
console.log('cache-safety: ok');
