# Frontend UI Foundation

The frontend uses React, TypeScript, and Vite. It provides an application shell,
an overview, and placeholder screens for the initial project scope. An administrator
data workspace reads and updates backend records; dedicated business screens remain
under development.

## Local Development

Start a seeded backend from the repository root. For stub authentication:

```sh
docker compose -f compose.dev.yml -f compose.dev-stub.yml up -d --build backend
```

For Keycloak, select `SPRING_PROFILES_ACTIVE=dev` in the root `.env`, keep development
data and identity seeding enabled, then run:

```sh
docker compose -f compose.dev.yml up -d --build backend
```

The stub override selects `dev-stub-idp`, starts only the backend and its PostgreSQL
dependency, and uses a separate database volume. This avoids mixing stub subjects
with Keycloak identity bindings. The seeded administrator is `admin@spt.local`.
Keycloak development accounts use the password configured in
`KEYCLOAK_DEV_USER_PASSWORD` in the root `.env`.

From `frontend/`, install dependencies with `npm ci`, then start the matching mode:

```sh
npm run dev:stub
# Or, with the local Keycloak service running:
npm run dev:keycloak
```

Vite normally starts at `http://localhost:5173`. The existing local mode files
configure the API and identity provider. Stub mode initializes a local development
identity; the backend still supplies the application account, roles, and records.
Refreshing starts a new stub session.

In development, requests use the relative `/api` path and Vite proxies them to
`VITE_API_PROXY_TARGET`, or `VITE_API_URL` when no proxy target is set. Both default
local modes target `http://localhost:8080`, avoiding browser CORS requirements.

Production builds require Keycloak authentication variables and an API URL, or an
empty API URL with a same-origin `/api` reverse proxy. An API on another origin
requires backend CORS configuration. Stub authentication is blocked in production.

```sh
npm run build
npm run lint
npm test
```

The regression tests use Node's built-in test runner and TypeScript type stripping;
run them with Node 22 or newer.

## Code Organization

- `app/layout/AppLayout.tsx` connects authentication, navigation, routing, and
  session actions. Shared layout components receive data and callbacks as props.
- `app/router/navigation.ts` defines navigation groups. Add a route to `router.tsx`
  and its URL to `paths.ts` when adding a feature screen.
- `pages/` composes complete screens. Planned sections use a shared placeholder
  until their feature is implemented.
- `shared/components/layout/` contains the header, sidebar, page header, and feature
  placeholder.
- `shared/components/ui/` contains buttons, badges, cards, alerts, empty states,
  form fields, dialogs, data tables, pagination, and icons.
- `shared/styles/tokens.css` defines colors, typography, radii, and shadows.
  `components.css` styles the shared controls; `layout.css` styles the shell and
  overview. `index.css` imports them and applies global defaults.

Add domain-specific API calls, query hooks, components, and schemas under
`features/<feature>/` as business functionality is implemented. Shared components
must not depend on application authentication or business modules.

## Building a Feature Page

Use `PageHeader` for the screen title, description, and actions. Use `Card` for
content sections and `EmptyState` for an empty result. For example:

```tsx
<PageHeader title="Departments" description="Manage your teams."
  actions={<Button onClick={openCreateDialog}>Add department</Button>} />
<Card>{/* Feature content */}</Card>
```

`Button` supports primary, secondary, ghost, and danger variants, two sizes, and
a loading state. It defaults to `type="button"`; use `type="submit"` in forms.

`TextField`, `SelectField`, and `TextareaField` accept native control props and a
label, hint, and error. They generate IDs and associate labels and feedback with
the control. Refs can be passed through native props for form-library registration.

`Dialog` takes `open`, `onClose`, `title`, optional `description`, content, and
optional footer actions. It uses the native modal dialog for focus containment,
Escape handling, and restoring focus to its trigger. Keep the trigger mounted
while the dialog is open.

`DataTable` takes a caption, columns with `key`, `header`, and `cell(row)`, rows,
and a stable `rowKey`. It supports loading and empty messages. `Pagination` uses
zero-based page numbers to match the backend and calls `onPageChange`.

TanStack Query is connected through `AppProviders`. Use feature query and mutation
hooks for backend data, and invalidate affected queries after writes. Explicit
sign-out cancels and clears cached queries.

## Access and Accessibility

The admin data link and route require an active backend account with the
`SYSTEM_ADMIN` role. Other sections remain planned screens; their eventual
permission and department filtering still needs to be implemented.

The shell includes a skip link, focus management on route changes, visible keyboard
focus, and a modal navigation drawer on narrow screens. Status badges use text
alongside color. Preserve these behaviors when adding feature components.

## Admin Data Workspace

Open `/admin/data` as the seeded administrator. The workspace supports:

- Resource selection, pagination, URL-based filters, refresh, record details, and
  an expandable read-only JSON response.
- Validated edit forms for departments, employees, contracts, shift types, shifts,
  and custom roles. PATCH updates contain changed fields; role updates use the
  backend's full PUT contract.
- Confirmed account activation/deactivation, shift publication/cancellation,
  assignment cancellation, and marking notifications as read.
- Read-only built-in roles and audit entries, field validation, backend conflict
  messages, and query refresh after changes.

Notifications require a recipient ID and default to the current backend user.
Record creation, deletion, and assigning employees to shifts or roles are left for
the dedicated feature workflows. Contract and employee changes can invalidate
future assignments; the form explains this effect. Shift timing fields are locked
when publication state or assignment history prevents changing them.

These edit forms are intended for authorized administrators in production as well
as development. Editing goes through existing backend APIs and their authorization
and business rules. The JSON response is for inspection and has no raw-write mode.
The application does not bypass server validation or edit database tables directly.

## Identity Provider Boundaries

The admin workspace reads roles from `/api/users/me`; it does not inspect Keycloak
claims or treat stub mode as administrator access. Account loading and API queries
use the provider-neutral `AuthenticationClient` and `RequestAuthenticator` contracts.

To add an identity provider, implement `AuthenticationClient` (or extend
`BaseAuthenticationClient`), register its mode and environment settings in
`createAuthenticationClient`, `AuthenticationMode`, and `vite-env.d.ts`, and provide
the matching backend authentication and identity-resolution integration. The admin
workspace can keep using the same application-account and API interfaces.

See [the frontend plan](../FRONTEND_PLAN.md) for remaining work and
[possible extensions](../FUTURE_EXTENSIONS.md) for features outside the initial scope.
