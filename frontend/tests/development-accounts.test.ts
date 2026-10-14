import { test } from 'node:test';
import assert from 'node:assert/strict';
import { QueryClient } from '@tanstack/react-query';
import { StubAuthenticationClient } from '../src/app/authentication/stub/StubAuthenticationClient.ts';
import { AuthenticationRequiredError } from '../src/app/authentication/AuthenticationClient.ts';
import { developmentAccountChoices, developmentAccountLabel, developmentAccountStorageKey, type DevelopmentAccountStorage } from '../src/app/authentication/stub/developmentAccounts.ts';
import { observeAuthenticationSession } from '../src/app/session/observeAuthenticationSession.ts';
import { cacheSessionGeneration } from '../src/app/session/cacheSession.ts';
import { isCurrentMutation, currentAccountKey, type QueryScope } from '../src/app/api/resourceQueries.ts';
import { isTranslationKey } from '../src/shared/i18n/i18n.ts';

const configured = { subject: 'dev-admin', email: 'admin@spt.local', username: 'admin' };
function storage(): DevelopmentAccountStorage { const values = new Map<string, string>(); return { getItem: key => values.get(key) ?? null, setItem: (key, value) => { values.set(key, value); } }; }

test('seeded choices preserve configured identity and include managers and employees with translated labels', () => {
  const choices = developmentAccountChoices(configured);
  assert.equal(choices.length, 6); assert.equal(new Set(choices.map(account => account.subject)).size, 6);
  assert.deepEqual(choices[0], configured);
  assert(choices.some(account => account.email === 'operations.head@spt.local'));
  assert(choices.some(account => account.email === 'alice.operations@spt.local'));
  for (const choice of choices) assert.equal(isTranslationKey(developmentAccountLabel(choice)), true);
  const overrides = developmentAccountChoices({ subject: 'existing-alice-subject', email: 'alice.operations@spt.local' });
  assert.equal(overrides.filter(account => account.email === 'alice.operations@spt.local').length, 1);
  assert.equal(overrides[0].subject, 'existing-alice-subject');
  assert.equal(developmentAccountChoices({ subject: 'custom', email: 'custom@spt.local' }).length, 7);
});

test('selection changes authorization headers and logout/login retains the selected account', async () => {
  const client = new StubAuthenticationClient(configured, { accounts: developmentAccountChoices(configured) });
  await client.initialize(); client.developmentAccounts!.selectAccount('dev-alice');
  assert.equal(client.getSnapshot().identity?.email, 'alice.operations@spt.local');
  assert.equal(client.developmentAccounts!.selectedSubject, 'dev-alice');
  const headers = new Headers(); await client.authorizeRequest(headers);
  assert.equal(headers.get('X-Dev-Subject'), 'dev-alice'); assert.equal(headers.get('X-Dev-Email'), 'alice.operations@spt.local');
  await client.logout(); await assert.rejects(client.authorizeRequest(new Headers()), AuthenticationRequiredError);
  await client.login(); assert.equal(client.getSnapshot().identity?.subject, 'dev-alice');
  assert.throws(() => client.developmentAccounts!.selectAccount('not-an-account'), /developmentAccounts.unknownAccount/);
  assert.equal(client.getSnapshot().identity?.subject, 'dev-alice');
  assert.equal(new StubAuthenticationClient(configured).developmentAccounts, undefined);
});

test('per-tab storage restores a valid subject and falls back safely for invalid or blocked storage', async () => {
  const tab = storage(); const accounts = developmentAccountChoices(configured);
  const first = new StubAuthenticationClient(configured, { accounts, storage: tab }); await first.initialize();
  first.developmentAccounts!.selectAccount('dev-operations-head');
  assert.equal(tab.getItem(developmentAccountStorageKey), 'dev-operations-head');
  const reloaded = new StubAuthenticationClient(configured, { accounts, storage: tab }); await reloaded.initialize();
  assert.equal(reloaded.getSnapshot().identity?.subject, 'dev-operations-head');
  tab.setItem(developmentAccountStorageKey, 'removed-account');
  const fallback = new StubAuthenticationClient(configured, { accounts, storage: tab }); await fallback.initialize();
  assert.equal(fallback.getSnapshot().identity?.subject, 'dev-admin');
  const blocked = new StubAuthenticationClient(configured, { accounts, storage: { getItem: () => { throw new Error('Unavailable'); }, setItem: () => { throw new Error('Unavailable'); } } });
  await blocked.initialize(); blocked.developmentAccounts!.selectAccount('dev-bob');
  assert.equal(blocked.getSnapshot().identity?.subject, 'dev-bob');
});

test('switching cancels old queries, clears private caches and prevents stale mutation callbacks', async () => {
  const queries = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  const client = new StubAuthenticationClient(configured, { accounts: developmentAccountChoices(configured) }); await client.initialize();
  const stop = observeAuthenticationSession(client, queries, () => {}, () => false);
  const scope: QueryScope = { mode: 'stub', subject: 'dev-admin', user: { id: 1, active: true, permissions: ['SHIFT_VIEW', 'SYSTEM_ADMIN'], roles: ['SYSTEM_ADMIN'], maxAssignableRoleLevel: 100 } };
  queries.setQueryData(currentAccountKey(scope), scope.user); queries.setQueryData(['private-admin-data'], ['private']);
  queries.getMutationCache().build(queries, { mutationKey: ['previous-account-edit'] });
  const generation = cacheSessionGeneration(queries);
  let signal: AbortSignal | undefined;
  const pending = queries.fetchQuery({ queryKey: ['pending'], queryFn: context => { signal = context.signal; return new Promise(() => {}); } }).catch(() => {});
  client.developmentAccounts!.selectAccount('dev-alice');
  assert.equal(signal?.aborted, true); assert.equal(queries.getQueryCache().getAll().length, 0); assert.equal(queries.getMutationCache().getAll().length, 0);
  assert.equal(isCurrentMutation(queries, scope, generation), false);
  await pending; stop();
});

test('a late unauthorized response from the old account cannot expire the new session', async () => {
  const client = new StubAuthenticationClient(configured, { accounts: developmentAccountChoices(configured) }); await client.initialize();
  const oldHeaders = new Headers(); await client.authorizeRequest(oldHeaders);
  client.developmentAccounts!.selectAccount('dev-alice'); client.handleUnauthorized(oldHeaders);
  assert.equal(client.getSnapshot().authenticated, true);
  const currentHeaders = new Headers(); await client.authorizeRequest(currentHeaders); client.handleUnauthorized(currentHeaders);
  assert.equal(client.getSnapshot().authenticated, false);
});
