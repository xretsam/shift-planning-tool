import { test } from 'node:test';
import assert from 'node:assert/strict';
import type Keycloak from 'keycloak-js';
import { QueryClient } from '@tanstack/react-query';
import { StubAuthenticationClient } from '../src/app/authentication/stub/StubAuthenticationClient.ts';
import { KeycloakAuthenticationClient } from '../src/app/authentication/keycloak/KeycloakAuthenticationClient.ts';
import { AuthenticationRequiredError, type AuthenticationSnapshot, type AuthenticationListener } from '../src/app/authentication/AuthenticationClient.ts';
import { observeAuthenticationSession } from '../src/app/session/observeAuthenticationSession.ts';
import { accountAccessIssue } from '../src/app/session/accountAccess.ts';
import { ApiClient, ApiError } from '../src/shared/api/ApiClient.ts';
import { preferredLanguageSchema } from '../src/features/account/model/profile.ts';
import { normalizeInternalPath } from '../src/app/authentication/authenticationNavigation.ts';

function fakeKeycloak() {
  return {
    authenticated: true, token: 'old-token', tokenParsed: { sub: 'account-a', email: 'a@example.com' },
    init: async (_options: unknown) => true,
    updateToken: async (_validity: number) => false,
    login: async (_options: unknown) => {}, logout: async (_options: unknown) => {},
    clearToken() { this.authenticated = false; this.token = ''; this.onAuthLogout?.(); },
    onAuthLogout: undefined as (() => void) | undefined,
    onTokenExpired: undefined as (() => void) | undefined,
    onAuthRefreshSuccess: undefined as (() => void) | undefined,
  };
}

test('stub logout ends authorization and explicit login restores its identity', async () => {
  const client = new StubAuthenticationClient({ subject: 'dev-admin', email: 'admin@spt.local' });
  await client.initialize();
  const headers = new Headers();
  await client.authorizeRequest(headers);
  assert.equal(headers.get('X-Dev-Subject'), 'dev-admin');
  await client.logout();
  assert.equal(client.getSnapshot().identity, null);
  await assert.rejects(client.authorizeRequest(new Headers()), AuthenticationRequiredError);
  await client.login();
  assert.equal(client.getSnapshot().identity?.email, 'admin@spt.local');
});

test('rejected authenticated requests end the session; permission errors and public requests do not', async () => {
  const original = globalThis.fetch;
  const client = new StubAuthenticationClient({ subject: 'dev-admin', email: 'admin@spt.local' });
  const api = new ApiClient('', client);
  try {
    await client.initialize();
    globalThis.fetch = async () => new Response('{}', { status: 403 });
    await assert.rejects(api.get('/api/users/me'), ApiError);
    assert.equal(client.getSnapshot().authenticated, true);
    globalThis.fetch = async () => new Response('{}', { status: 401 });
    await assert.rejects(api.get('/public', { authenticated: false }), ApiError);
    assert.equal(client.getSnapshot().authenticated, true);
    await assert.rejects(api.get('/api/users/me'), ApiError);
    assert.equal(client.getSnapshot().authenticated, false);
  } finally { globalThis.fetch = original; }
});

test('account transitions cancel pending queries and clear query and mutation data before rendering', async () => {
  const queries = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  let snapshot: AuthenticationSnapshot = { mode: 'stub', authenticated: true, identity: { subject: 'a' } };
  let listener: AuthenticationListener = () => {};
  const client = {
    getSnapshot: () => snapshot,
    subscribe: (next: AuthenticationListener) => { listener = next; return () => { listener = () => {}; }; },
    initialize: async () => {}, authorizeRequest: async () => {}, login: async () => {}, logout: async () => {},
  };
  const notices: boolean[] = [];
  let signingOut = false;
  const stop = observeAuthenticationSession(client, queries, (_next, expired) => {
    if (expired) notices.push(expired);
  }, () => signingOut);
  queries.setQueryData(['private-records'], ['account-a']);
  queries.getMutationCache().build(queries, { mutationKey: ['private-edit'] });
  let signal: AbortSignal | undefined;
  const pending = queries.fetchQuery({ queryKey: ['pending'], queryFn: context => {
    signal = context.signal;
    return new Promise(() => {});
  } }).catch(() => {});
  snapshot = { ...snapshot, identity: { subject: 'b' } };
  listener(snapshot);
  assert.equal(signal?.aborted, true);
  assert.equal(queries.getQueryCache().getAll().length, 0);
  assert.equal(queries.getMutationCache().getAll().length, 0);
  await pending;
  queries.setQueryData(['private-records'], ['account-b']);
  // Token refresh for the same application identity preserves its cache.
  listener({ ...snapshot });
  assert.deepEqual(queries.getQueryData(['private-records']), ['account-b']);
  snapshot = { ...snapshot, authenticated: false, identity: null };
  listener(snapshot);
  assert.deepEqual(notices, [true]);
  snapshot = { ...snapshot, authenticated: true, identity: { subject: 'b' } };
  listener(snapshot);
  signingOut = true;
  listener({ ...snapshot, authenticated: false, identity: null });
  assert.deepEqual(notices, [true]);
  stop(); queries.clear();
});

test('Keycloak refresh supplies a new access token and keeps the application identity', async () => {
  const keycloak = fakeKeycloak();
  const client = new KeycloakAuthenticationClient({ url: 'http://idp', realm: 'test', clientId: 'web' }, keycloak as unknown as Keycloak);
  await client.initialize();
  keycloak.updateToken = async validity => {
    assert.equal(validity, 30);
    keycloak.token = 'refreshed-token';
    keycloak.onAuthRefreshSuccess?.();
    return true;
  };
  const headers = new Headers();
  await client.authorizeRequest(headers);
  assert.equal(headers.get('Authorization'), 'Bearer refreshed-token');
  assert.equal(client.getSnapshot().identity?.subject, 'account-a');
  client.handleUnauthorized(new Headers({ Authorization: 'Bearer old-token' }));
  assert.equal(client.getSnapshot().authenticated, true);
  client.handleUnauthorized(headers);
  assert.equal(client.getSnapshot().authenticated, false);
});

test('Keycloak refresh failure clears identity and credentials on both requests and token expiry', async () => {
  for (const trigger of ['request', 'expiry']) {
    const keycloak = fakeKeycloak();
    const client = new KeycloakAuthenticationClient({ url: 'http://idp', realm: 'test', clientId: 'web' }, keycloak as unknown as Keycloak);
    await client.initialize();
    keycloak.updateToken = async () => { throw new Error('Refresh revoked'); };
    if (trigger === 'request') await assert.rejects(client.authorizeRequest(new Headers()), AuthenticationRequiredError);
    else { keycloak.onTokenExpired?.(); await new Promise(resolve => setTimeout(resolve, 0)); }
    assert.equal(client.getSnapshot().authenticated, false);
    assert.equal(client.getSnapshot().identity, null);
    assert.equal(keycloak.token, '');
  }
});

test('account failures distinguish provisioning, inactivity, identity conflicts and service outages', () => {
  assert.equal(accountAccessIssue(new ApiError('private backend message', 400, 'USER_NOT_PROVISIONED')).title, 'Your account isn’t set up yet');
  assert.equal(accountAccessIssue(new ApiError('', 400, 'USER_INACTIVE')).title, 'Your account is inactive');
  assert.equal(accountAccessIssue(null, false).title, 'Your account is inactive');
  assert.equal(accountAccessIssue(new ApiError('', 409, 'EXTERNAL_IDENTITY_CONFLICT')).title, 'Your sign-in needs attention');
  assert.equal(accountAccessIssue(new ApiError('', 503)).title, 'We couldn’t load your account');
  assert.equal(accountAccessIssue(new AuthenticationRequiredError()).title, 'Your session has ended');
});

test('language preference accepts only available UI languages', () => {
  assert.equal(preferredLanguageSchema.parse(' en '), 'en');
  assert.equal(preferredLanguageSchema.parse(' de '), 'de');
  assert.equal(preferredLanguageSchema.safeParse('ru').success, false);
  assert.equal(preferredLanguageSchema.safeParse('en-US').success, false);
  assert.equal(preferredLanguageSchema.safeParse('de-DE').success, false);
  assert.equal(preferredLanguageSchema.safeParse('  ').success, false);
});

test('login destinations preserve internal query strings and reject external destinations and auth loops', () => {
  assert.equal(normalizeInternalPath('/profile?tab=preferences#language'), '/profile?tab=preferences#language');
  for (const destination of ['https://example.com', '//example.com', '/\\example.com', '/login', '/authentication/callback?code=secret', '/\nexample.com']) {
    assert.equal(normalizeInternalPath(destination), '/', destination);
  }
});
