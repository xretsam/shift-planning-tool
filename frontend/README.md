# Frontend

React and TypeScript application for shift planning and employee self-service.
For startup commands, demo accounts, and service controls, see the
[root README](../README.md#run-locally).

## Commands

Use Node.js 22.12+ and install with `npm ci --legacy-peer-deps`.

| Command | Purpose |
| --- | --- |
| `npm run dev:stub` | Development server with local account selection |
| `npm run dev:keycloak` | Development server with Keycloak login |
| `npm test` | Frontend regression tests using the Node test runner |
| `npm run lint` | Oxlint checks |
| `npm run build` | Type-check and compile production assets |
| `npm run api:generate` | Generate API types from the running development backend |

The OpenAPI generator currently declares a TypeScript 5 peer dependency; the project
uses TypeScript 6, so installation requires `--legacy-peer-deps`.

## Code organization

```text
src/
  app/         Providers, routing, layout, authentication, sessions, and shared queries
  pages/       Route-level screen composition
  features/    Domain API operations, query hooks, models, forms, and presentation
  shared/
    api/       HTTP client, generated OpenAPI types, pagination, and resource helpers
    components/ Shared layout, forms, tables, dialogs, and feedback
    i18n/      Translation catalogs, validation, and date/number formatting
    styles/    Design tokens and shared styles
```

Keep domain behavior in its feature folder. `pages/` composes features into screens;
`app/` owns setup and cross-feature coordination. Reusable UI components receive
values and callbacks through props.

Add route URLs in `app/router/paths.ts`, register routes in `router.tsx`, and apply
access rules through `featureAccess.ts` and the route guards. Use the shared header,
form controls, dialogs, pagination, and query feedback to preserve keyboard behavior,
focus management, and loading/error states. Styles build on `shared/styles/tokens.css`.

## API and query conventions

Use `ApiClient` through `ApiClientProvider`. It adds authentication, preserves HTTP
status/error codes/field errors, supports body-free actions, and returns `undefined`
for HTTP 204 responses. Known backend codes map to translated feedback.

`app/api/useResourceQueries.ts` supplies resource list/detail/options queries and
mutations. Query keys include identity and authorization scope. Requests use abort
signals; session transitions cancel requests and clear user-specific caches.
Mutations recheck the current account, invalidate dependent resources, and discard
callbacks from an obsolete session. Feature hooks provide their own permission,
ownership, and lifecycle rules.

Filters and pagination belong in URL search parameters. Backend pages are zero-based
and limited to 100 records. Use `allPages` for calendars and complete lookup lists.
Roles are returned as an array and paginated locally. Assignment filters are flat
query parameters, matching Spring's request binding.

## Backend integration contract

`GET /api/users/me` returns application roles, effective `permissions`, and
`maxAssignableRoleLevel`. Use `hasPermission` and `canAssignRole` from
`app/session/authorization.ts`; identity-provider claims do not grant application
permissions. The backend enforces department scope, record ownership, role authority,
and lifecycle rules on every request. The generic admin viewer additionally requires
the backend `SYSTEM_ADMIN` role.

Scheduling uses UTC. Submit date-only and wall-time fields unchanged. Shift and
assignment start/end instants carry UTC offsets and `timeZone: "UTC"`; display them
with `formatSchedulingDateTime` from `shared/i18n/scheduling.ts`. Use
`shared/i18n/serverTime.ts` for offset-free audit/notification timestamps.
Capacity totals require complete assignment-view scope. Personal schedule, contracts,
and inbox requests always use the current user's ID.

Regenerate types after backend API changes:

```sh
npm run api:generate
```

Alternatively, the backend's `FrontendIntegrationTest` exports
`backend/target/openapi.json` using a disposable test database:

```sh
# From backend/:
./mvnw -Dtest=FrontendIntegrationTest test
# Then from frontend/:
npx openapi-typescript ../backend/target/openapi.json -o src/shared/api/generated/schema.ts
```

## Authentication

`AuthenticationClient` and `RequestAuthenticator` define the provider boundary.
Keycloak supplies browser login/logout, PKCE, and token refresh. The development stub
supplies seeded identities and an optional account-switching capability. Its selector
is available only in development builds with stub authentication.

Adding an identity provider requires an adapter, mode/environment registration in
`createAuthenticationClient`, and matching backend identity resolution/provisioning.
Adapters publish session transitions and clear rejected credentials. Backend account
loading and feature code continue to use the same interfaces. The Keycloak adapter
ignores late 401 responses for tokens that have already been replaced.

## Localization

Application text lives in `shared/i18n/locales/en.json` and `de.json`, using matching
flat dotted keys. English is the initial/fallback language; the backend profile
preference selects the authenticated user's language. The profile dropdown saves
`en` or `de`; regional German preferences resolve to `de`.

Use `useTranslation()` in components and `translate` from `shared/i18n/i18n.ts` outside
React. Store translation keys in static configuration and translate at render time.
Use complete messages, interpolation, and plural forms. Enum labels and known errors
are translated; employee names, notes, custom role names, and notification content
retain their stored values. Keycloak login-page localization is configured separately.

To add a language, create a matching catalog, register resources in `i18n.ts`, extend
`shared/i18n/languages.ts`, and add language display names to the catalogs. Tests check
key/interpolation parity, plural handling, validation, and untranslated JSX labels.
Scheduling remains in UTC in every language.

## Production

The production image builds the frontend and serves static assets through Caddy,
with HTTPS, SPA fallback, asset caching, and same-origin `/api` and `/auth` proxies.
It excludes local environment files and bundles only public identity settings.
Realm/client changes require rebuilding the frontend; domain changes use the relative
API/authentication URLs. See [PRODUCTION.md](../PRODUCTION.md) for deployment.
