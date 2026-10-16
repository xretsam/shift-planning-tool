// Node 22+. Uses normal TLS verification; for local Caddy certificates set
// NODE_EXTRA_CA_CERTS to the exported local CA certificate (see PRODUCTION.md).
import assert from 'node:assert/strict';

const origin = process.argv[2];
const realm = process.argv[3] || 'shift-planning';
if (!origin || new URL(origin).origin !== origin || !origin.startsWith('https://')) {
  throw new Error('Usage: node scripts/verify-production.mjs https://planning.example.com [realm] [http-origin]');
}
const httpOrigin = process.argv[4] || `http://${new URL(origin).hostname}`;
assert.equal(new URL(httpOrigin).origin, httpOrigin, 'HTTP origin must have no trailing slash/path');
assert.ok(httpOrigin.startsWith('http://'), 'HTTP redirect source');
const redirect = await fetch(`${httpOrigin}/profile`, { redirect: 'manual', signal: AbortSignal.timeout(15_000) });
assert.equal(redirect.status, 308, 'HTTP must redirect to HTTPS');
assert.equal(redirect.headers.get('location'), `${origin}/profile`, 'Redirect must preserve the public HTTPS port and route');

async function get(path, options = {}) {
  return fetch(`${origin}${path}`, { signal: AbortSignal.timeout(15_000), ...options });
}

const health = await get('/healthz');
assert.equal(health.status, 200, 'Frontend health');
for (const path of ['/', '/profile', '/shifts/123', '/my-schedule']) {
  const response = await get(path);
  assert.equal(response.status, 200, `SPA route ${path}`);
  assert.match(response.headers.get('content-type'), /text\/html/);
  assert.match(response.headers.get('cache-control'), /no-cache/, 'HTML must revalidate after deployments');
  assert.match(await response.text(), /id="root"/, 'The compiled app must be served for deep routes');
}
const html = await (await get('/')).text();
const asset = html.match(/src="(\/assets\/[^" ]+\.js)"/)?.[1];
assert.ok(asset, 'Production JavaScript entry');
const script = await get(asset);
assert.equal(script.status, 200);
assert.match(script.headers.get('content-type'), /javascript/);
assert.match(script.headers.get('cache-control'), /immutable/);
assert.equal((await get('/assets/missing-deployment-asset.js')).status, 404, 'Missing assets must not return SPA HTML');
for (const path of ['/api/users/me', '/api/departments', '/api/unknown-endpoint']) {
  assert.equal((await get(path)).status, 401, `Unauthenticated API access ${path}`);
}
const stub = await get('/api/users/me', { headers: { 'X-Dev-Subject': 'dev-admin', 'X-Dev-Email': 'admin@spt.local' } });
assert.equal(stub.status, 401, 'Stub headers must never authenticate in production');
assert.equal((await get('/api/users/me', { headers: { Authorization: 'Bearer invalid-token' } })).status, 401, 'Invalid bearer tokens must be rejected');
for (const path of ['/auth/admin/', '/auth/realms/master/.well-known/openid-configuration', '/auth/health/ready', '/auth/metrics', '/actuator/health', '/swagger-ui/index.html', '/v3/api-docs/spt-api']) {
  assert.equal((await get(path)).status, 404, `Private infrastructure path ${path}`);
}
const discovery = await get(`/auth/realms/${encodeURIComponent(realm)}/.well-known/openid-configuration`);
assert.equal(discovery.status, 200, 'Keycloak discovery');
const metadata = await discovery.json();
assert.equal(metadata.issuer, `${origin}/auth/realms/${realm}`);
assert.ok(metadata.authorization_endpoint.startsWith(`${metadata.issuer}/`));
assert.ok(metadata.token_endpoint.startsWith(`${metadata.issuer}/`));
const spoofed = await get(`/auth/realms/${encodeURIComponent(realm)}/.well-known/openid-configuration`, {
  headers: { 'X-Forwarded-Host': 'untrusted.example', 'X-Forwarded-Proto': 'http', 'X-Forwarded-Port': '80' },
});
assert.equal((await spoofed.json()).issuer, metadata.issuer, 'Client-supplied proxy headers must not change the issuer');
console.log('Production HTTPS/redirects, deep routes, assets/cache, API authentication, stub rejection, private paths, and Keycloak issuer verified.');
