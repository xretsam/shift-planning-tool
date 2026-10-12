import type { QueryClient } from '@tanstack/react-query';
import type { AuthenticationClient, AuthenticationSnapshot } from '../authentication/AuthenticationClient';
import { advanceCacheSession } from './cacheSession.ts';

function sessionKey(snapshot: AuthenticationSnapshot) {
  return snapshot.authenticated ? `${snapshot.mode}:${snapshot.identity?.subject ?? ''}` : null;
}

/** Clear caches before notifying React, including mutations from the previous account. */
export function observeAuthenticationSession(
  client: AuthenticationClient,
  queries: QueryClient,
  listener: (snapshot: AuthenticationSnapshot, expired: boolean) => void,
  isSigningOut: () => boolean,
) {
  let previous = client.getSnapshot();
  const update = (snapshot: AuthenticationSnapshot) => {
    const expired = previous.authenticated && !snapshot.authenticated && !isSigningOut();
    if (sessionKey(previous) !== sessionKey(snapshot)) {
      advanceCacheSession(queries);
      void queries.cancelQueries();
      queries.clear();
    }
    previous = snapshot;
    listener(snapshot, expired);
  };
  const unsubscribe = client.subscribe(update);
  update(client.getSnapshot());
  return unsubscribe;
}
