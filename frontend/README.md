# Frontend UI Foundation

The frontend uses React, TypeScript, and Vite. It provides an application shell,
a live overview, account preferences, department, employee, contract, shift-type,
and shift-planning management, an employee workspace, notifications, custom roles,
and audit history.
An administrator data workspace also reads and updates backend records.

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

In `npm run dev:stub`, a **Development account** selector appears below the header
and on the login and account-error screens. Choose a seeded administrator,
department head, or employee, then click **Switch account**. Switching opens the
overview with the selected account's backend permissions. It cancels pending reads,
clears query/mutation caches, and discards open forms from the previous account.
The choice is remembered in `sessionStorage` for the current tab, including reloads
and sign-out/sign-in. Other tabs can review different accounts independently.

The selector is available only in Vite development builds with stub authentication.
Keycloak and production builds do not expose it. External IdPs continue to use their
normal login/logout flow; the generic authentication interface only carries an
optional development capability implemented by the stub adapter.

The configured `VITE_STUB_SUBJECT`, `VITE_STUB_EMAIL`, and `VITE_STUB_USERNAME`
remain the default account, and its subject overrides the matching seeded choice.
Seeded selector subjects are `dev-admin`, `dev-operations-head`, `dev-alice`,
`dev-bob`, `dev-logistics-head`, and `dev-carol`. The backend binds each local user
to its subject on first login. If an account was previously bound with another
subject, configure that existing subject and email in `.env.stub.local` and restart
Vite. An unavailable account shows the account-error screen with the selector still
available so you can switch back. Browser storage being unavailable does not
prevent switching; it only prevents remembering the choice.

From `frontend/`, copy the mode templates once if the local files do not exist,
install dependencies, then start the matching mode:

```sh
cp -n .env.stub.example .env.stub.local
cp -n .env.keycloak.example .env.keycloak.local
npm ci --legacy-peer-deps
npm run dev:stub
# Or, with the local Keycloak service running:
npm run dev:keycloak
```

Vite normally starts at `http://localhost:5173`. The local mode files
configure the API and identity provider. Stub mode initializes a local development
identity; the backend still supplies the application account, roles, and records.
Refreshing starts a new stub session.

In development, requests use the relative `/api` path and Vite proxies them to
`VITE_API_PROXY_TARGET`, or `VITE_API_URL` when no proxy target is set. Both default
local modes target `http://localhost:8080`, avoiding browser CORS requirements.

Production builds require Keycloak authentication variables and an API URL, or an
empty API URL with a same-origin `/api` reverse proxy. An API on another origin
requires backend CORS configuration. Stub authentication is blocked in production.

The production Docker image supplies these public build settings and serves the
compiled app through Caddy, with same-origin `/api` and `/auth` proxies, HTTPS,
SPA fallback, and asset caching. No Vite server is required. See
[PRODUCTION.md](../PRODUCTION.md) for the separate production Compose stack,
administrator bootstrap, and repeatable deployment checks.

```sh
npm run build
npm run lint
npm test
```

The dependency install currently needs `--legacy-peer-deps` because the existing
OpenAPI generator declares a TypeScript 5 peer while this project uses TypeScript 6.
The compiler version is unchanged.

The regression tests use Node's built-in test runner and TypeScript type stripping;
run them with Node 22 or newer.

## Code Organization

- `app/layout/AppLayout.tsx` connects authentication, navigation, routing, and
  session actions. Shared layout components receive data and callbacks as props.
- `app/router/navigation.ts` defines navigation groups. Add a route to `router.tsx`
  and its URL to `paths.ts` when adding a feature screen.
- `pages/` composes complete screens for the initial application features.
- `shared/components/layout/` contains the header, sidebar, and page header.
- `shared/components/ui/` contains buttons, badges, cards, alerts, empty states,
  form fields, dialogs, data tables, pagination, and icons.
- `shared/styles/tokens.css` defines colors, typography, radii, and shadows.
  `components.css` styles the shared controls; `layout.css` styles the shell and
  overview. `index.css` imports them and applies global defaults.

Add domain-specific API calls, query hooks, components, and schemas under
`features/<feature>/` as business functionality is implemented. Shared components
must not depend on application authentication or business modules.

## Overview

`/` starts with live planning and personal summaries. Upcoming assignments mark
the first item as next or in progress; recent notifications link to the inbox.
Managers also see a planning summary for their permitted departments: upcoming or
ongoing shifts, future drafts, future open shifts, and unfilled places. The seven-day
UTC window runs from today through the sixth following date; requests include
yesterday so ongoing overnight work remains visible. The next assignment is scoped
to this window. Completed work and cancelled/declined assignments are omitted.

Shifts and assignments load every page in the bounded range. Capacity is calculated
from active assignments for future published shifts and is withheld when access is
partial or its query fails. Drafts and ongoing shifts do not contribute to unfilled
places. Scheduling links open the existing shift or personal-assignment details.
Personal queries always force the logged-in user's ID, including for administrators.

The notification preview requests only the latest three records for the current
account, shows their read state, and links to the inbox. Its unread count explicitly
covers the displayed records; it is not a global unread count. Notification timestamps
use the shared server-wall-time formatter.

Each summary handles loading, empty results, errors, and retry independently. A page
refresh action updates enabled queries; foreground polling and focus refresh run
every minute. Existing resource cache invalidation updates the Overview after writes.
Keys include current identity and permission scope, and account switching clears old
summaries. A planning account missing required department information receives an
explanation instead of triggering a broken scoped API call.

Navigation stays in the shared sidebar and mobile drawer. The Overview omits
welcome banners, repeated navigation cards, and onboarding sections. Page headers
show titles and useful record or timing context. Action constraints, ownership
errors, read-only notices, and incomplete-staffing explanations remain where they
affect a decision. All visible text uses the English translation catalog.

Code lives in `features/overview/`; `pages/HomePage.tsx` composes the feature.
`tests/overview.test.ts` covers ownership, UTC/overnight boundaries, staffing access,
all-page loading, request filters, permissions, cancellation, and cache
invalidation. Browser checks also cover mobile layout, empty/error/retry states,
custom grants, and development-account switching.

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

`app/api/useResourceQueries.ts` provides `useResourceList`, `useResourceDetail`,
and `useResourceMutation` for dedicated features. Lists accept zero-based pagination
and typed backend filters; query keys include identity, account, and authorization
scope. Queries pass cancellation signals and avoid retrying permanent HTTP errors.
The roles endpoint is normalized to a page locally because it returns an array.
Assignment filters are sent as flat query parameters, matching Spring binding.

Mutation callers provide `canMutate(user, variables)` for the specific operation
and `mutationFn(api, variables, user)` to call its backend endpoint. The hook checks
the latest cached account before sending a write, refreshes dependent resources,
and ignores callbacks from sessions or permission scopes that have since changed.
The admin editor uses this hook. Keep domain rules and payload construction in
`features/<feature>/`; generic hooks cannot infer ownership or lifecycle rules.

`shared/api/pagination.ts` contains filter encoding, page validation (sizes 1–100),
record-ID validation, and cancellable `allPages` for future calendars and lookups.
The API client accepts request options on every method, supports body-free actions,
and returns `undefined` for HTTP 204 responses, including DELETE.

## Backend Integration Contract

`UserResponse`, including `GET /api/users/me` and the language-preference update
response, supplies `permissions` and `maxAssignableRoleLevel`. Permissions are the
union of the account's backend application roles; the limit is the highest
assignment threshold among those roles. These values do not depend on Keycloak or
stub identity claims. A role's `managementLevel` must not exceed that limit when
assigning or removing it, and `ROLE_ASSIGN` is also required.

Use `hasPermission` and `canAssignRole` from `app/session/authorization.ts` when
building feature navigation and actions. They require an active account and fail
closed when authorization data is absent. Permission checks do not invent grants
from role names or `SYSTEM_ADMIN`; scope overrides are separate backend policy.
Record ownership, department scope, state, and role editing/deletion constraints
still require their own checks. The backend decides whether each operation succeeds.

Contract listing applies access scope in the backend database query, including
pagination totals. Accounts with `USER_VIEW_ALL` or the system administrator scope
can view all departments; other accounts are restricted to their department.
An explicit `userId` filter narrows that scope and cannot widen it. Accounts without
a department are limited to their own contracts. `USER_VIEW` is still required.

Scheduling uses UTC. Shift `date`, shift type `startTime`, assignment `shiftDate`,
and assignment `shiftStartTime` are UTC date/wall-time values. Submit date and time
form strings unchanged; do not round-trip date-only strings through JavaScript
`Date`. Shift `startDateTime`/`endDateTime` and assignment
`shiftStartDateTime`/`shiftEndDateTime` include an explicit UTC offset (`Z`). Their
responses and shift types also include `timeZone: "UTC"`. Use the supplied instants
for comparisons and overnight shifts, and `formatSchedulingDateTime` from
`shared/i18n/scheduling.ts` for display in the scheduling timezone. The admin viewer
uses this formatter; it preserves offset-free legacy values as raw text.

The backend's default date for `/api/contracts/active` also uses its UTC clock.
Historical `createdAt`/`readAt` fields retain their existing offset-free wire format;
they are not scheduling instants and the generic viewer continues to show them raw.

Regenerate API types from the updated running backend with `npm run api:generate`.
Alternatively, with Docker available, the backend integration test exports its real
OpenAPI schema without changing the running app:

```sh
# From backend/:
./mvnw -Dtest=FrontendIntegrationTest test
# From frontend/:
npx openapi-typescript ../backend/target/openapi.json -o src/shared/api/generated/schema.ts
```

## Access and Accessibility

The admin data link and route require an active backend account with the
`SYSTEM_ADMIN` role. `app/router/featureAccess.ts` and `FeatureRoute` share the
policy for sidebar entries, overview links, and direct URLs. Feature screens require
their corresponding backend view permission; the roles entry accepts any role
management permission. Notifications and profile are available to active accounts.
Managers get a shift-planning overview action; other users with `SHIFT_VIEW` get a
personal-schedule action. Read-only shift access remains available with `SHIFT_VIEW`.
Role administration and audit history are available at `/roles` and `/audit-history`.
Shift planning is implemented at `/shifts`; personal schedule and contracts are
available at `/my-schedule` and `/my-contracts`.

Admin resource choices require the resource's read permission. Edit and lifecycle
controls also check operation permissions, known department scope, ownership,
UTC shift start time, record state, and role limits. Forms lock restricted self-edit
fields and prevent unsupported role grants. Department-scoped contract editing is
withheld in this generic viewer because the contract response has no department ID;
its dedicated feature must resolve the employee's department before offering edits.
The backend still enforces every request, including changed data or permissions.

Missing authorization fields produce a retryable integration notice. Rebuild the
backend after the authorization-contract update before using permission-gated screens.

The shell includes a skip link, focus management on route changes, visible keyboard
focus, and a modal navigation drawer on narrow screens. Status badges use text
alongside color. Preserve these behaviors when adding feature components.

## Internationalization

All application-owned visible text is in `src/shared/i18n/locales/en.json` and
`src/shared/i18n/locales/de.json`:
navigation, pages, forms, validation, dialogs, accessibility labels, and errors.
The catalogs use identical flat dotted keys. `i18n.ts` initializes bundled English
and German resources synchronously, so authentication and startup screens also have
translations. English remains the initial and fallback language; an authenticated
account’s saved preference selects the UI language.
TypeScript checks translation keys through `i18next.d.ts`.

Use `useTranslation()` in React components and call `t('account.title')`. Outside
React, use `translate` from `shared/i18n/i18n.ts`. Static resource and navigation
configuration stores translation keys; translate them when rendering. Use full
messages with interpolation rather than joining translated sentence fragments.
Counts use i18next plural forms, and rich text uses `Trans`.

`app/i18n/AccountLanguageSync.tsx` applies the backend account preference and updates
`<html lang>`. English is the fallback. The profile dropdown and preference schema
share the registry in `shared/i18n/languages.ts`.

To add a language, create its catalog with the same keys, register its resources in
`i18n.ts`, add its code to `supportedLanguageCodes`, and add the language's display
name to the catalogs. Test unsupported preferences, plural forms, interpolation,
and layouts with longer translated text before enabling the language.

Backend enum values and request payloads retain their API values. Known field and
enum labels are translated for display. Unknown fields, custom role names, personal
names, notes, and stored notification content keep their original values. Backend
error codes map to translated messages; field errors without machine-readable
codes remain server-provided text. Keycloak's own login screens are localized
through identity-provider configuration.

The i18n tests cover English fallback, German regional preferences, matching keys
and interpolation parameters, plurals, schema and API errors, German date/number
formatting, unchanged API data, and a scan for untranslated JSX and accessibility
labels. Scheduling remains in UTC in both languages.

## Account and Session

`/profile` displays the backend account's name, email, personnel number, job title,
department, and assigned roles. The header account link also opens this page.
Language selection uses a dropdown of available translations and is saved through
`PATCH /api/users/me/language`. English (`en`) and German (`de`) are available.
Saving immediately updates navigation, pages, dialogs, dates, numbers, the document
title, and `<html lang>`; reloading restores the saved backend preference. Regional
preferences such as `de-DE`, `de-AT`, and `de_CH` use the German catalog. Unsupported
preferences fall back to English without an automatic backend update; users can
explicitly choose and save either supported language. Switching accounts applies
the new account’s preference through the existing provider-neutral session flow.

The workspace loads only after `/api/users/me` returns an active account. Inactive,
unprovisioned, or conflicting identities receive an explanation with retry and
sign-out actions. Service failures provide a retry action. Application startup and
failed callback handling also provide recovery without leaving a blank page.

Authentication changes cancel pending queries and clear both query and mutation
caches before displaying a different identity. Explicit logout clears caches before
leaving the application. Failed token refresh and backend HTTP 401 responses end
the session; permission errors do not. Login restores the requested internal URL,
including its query string and fragment, and rejects external destinations.

Keycloak refreshes tokens before authenticated requests and when access tokens
expire. A refresh for the same identity keeps the current account cache. Tests cover
these transitions, and live browser checks verified login, callback navigation,
refresh, rejected refresh, and logout against the local Keycloak backend.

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
Record creation, deletion, and role assignment use the dedicated department,
employee, contract, and shift-planning workflows. Shift details support assigning
employees and cancelling assignments. Contract and employee changes can invalidate
future assignments; the form explains this effect. Shift timing fields are locked
when publication state or assignment history prevents changing them.

These edit forms are intended for authorized administrators in production as well
as development. Editing goes through existing backend APIs and their authorization
and business rules. The JSON response is for inspection and has no raw-write mode.
The application does not bypass server validation or edit database tables directly.

## Departments

`/departments` lists departments with case-insensitive name search and pagination.
Search (`name`), zero-based `page`, and `size` are stored in the URL and survive
refresh and browser navigation. Results use a stable name/ID sort. Clearing the
search or changing the page size resets pagination; deletion adjusts an empty final
page to the last remaining page.

Accounts with `DEPARTMENT_VIEW` can browse. Accounts also holding `DEPARTMENT_EDIT`
can add, rename, and delete departments through focused dialogs. React Hook Form
and Zod validate a trimmed name of 1–100 characters. The interface shows duplicate
name errors and backend field validation, and prevents resubmitting an unchanged
name. Delete requires confirmation; assigned-employee dependency errors retain the
backend's specific explanation, and a failed dialog stays open.

API calls and generated request/response types live in `features/departments/api/`,
validation and URL state helpers in `model/`, and dialogs and search in `components/`.
`pages/departments/DepartmentsPage.tsx` composes them with the shared table and
pagination controls. Writes use the shared mutation hook to recheck current access,
invalidate related data and department choices, and refresh account information.
All frontend-owned text is in the English translation catalog. Department tests
cover validation, access, URL filters, HTTP writes, and error preservation.

Department names open `/departments/:departmentId`, showing department information
and a paginated employee directory constrained to that department. Users outside
the actor's permitted employee-view scope are not fetched. Employee names link to
their details. Department dropdowns fetch all pages so larger organizations are not
limited to the first page of choices.

## Employees and Contracts

`/users` supports filters for name, email, personnel ID, department, role, active
status, and preferred language. `/users/:userId` displays profile details, roles,
contract history, active-contract checks, and assignment history where permitted.
User creation calls the existing backend provisioning workflow; it keeps identity
provider details behind the authentication and backend APIs. Profile updates send
changed fields through PATCH, with separate status and role-assignment endpoints.
Activation, deactivation, and role removal require confirmation.

Employee management requires the corresponding backend operation permission.
Global employee scope uses `USER_VIEW_ALL` or `SYSTEM_ADMIN`; `USER_EDIT_ALL` does
not substitute for it. Non-administrators cannot change their own email, personnel
ID, department, or job title. Scoped managers cannot move employees to another
department. Role assignment/removal requires `ROLE_ASSIGN` and a role management
level within the actor's `maxAssignableRoleLevel`. Assignment lists are fetched
only when their backend listing policy can retain the selected employee filter.

`/contracts` supports employee, status, and contract-type filters. Individual
contracts open `/contracts/:contractId`; employee details include contract history.
Authorized users can create, edit, and delete working arrangements, including type,
weekly days/hours, validity dates, and status. Contract editing resolves the owner's
department before presenting actions, with `USER_EDIT_ALL` or `SYSTEM_ADMIN` for
global management. Contract owners remain fixed during updates. Date ranges are
validated locally; overlapping active-contract errors retain the backend's
explanation. Changes explain possible effects on future assignments and invalidate
related queries through the shared mutation hook.

Active-contract checks use `/api/contracts/active`, the selected date, and UTC for
the default day. A missing active contract is an empty state. Dates remain date-only
strings throughout the form and request. List filters and pagination survive refresh
and browser navigation; employee details use `contracts.*` and `assignments.*`
parameters so the two sections can be paged independently.

Business APIs, permissions, schemas, and components live under `features/employees/`
and `features/contracts/`; `pages/` composes them into routes. Shared filter forms,
query feedback, confirmations, and list-state helpers support future features.
The tests cover permissions, self-edit restrictions, role limits, minimal payloads,
date validation, filter state, and API errors. Browser checks exercised live seeded
read workflows and mocked writes without modifying existing employee records.

## Shift Types

`/shift-types` lists department-specific types with name, department, and active
filters, pagination, and a link to `/shift-types/:shiftTypeId`. Filters are shareable
URL parameters. Users with `SHIFT_VIEW` can browse their permitted scope; creating,
editing, activation, deactivation, and deletion also require `SHIFT_EDIT`.
Global view uses `SHIFT_VIEW_ALL`, while global editing uses `SHIFT_EDIT_ALL`, or
the backend's system-administrator scope. Department selectors use shift-type
permissions rather than employee permissions.

Forms validate trimmed names, optional description/color, UTC wall times supplied
as `HH:mm` or `HH:mm:ss`, and integer duration of 1–1440 minutes. They show a color
preview and the calculated UTC end time, including overnight or 24-hour types.
The department stays fixed after creation; updates contain only changed fields.
Activation/deactivation are separate confirmed actions and refresh active choices.
Existing shifts keep their saved settings when a type changes. The backend rejects
deletion of referenced types with a validation explanation; the dialog remains
open and recommends deactivation. No database migration is needed.

Code lives in `features/shift-types/`, with route composition in `pages/shift-types/`.
Shared resource mutations refresh type lists, active choices, shift data, assignments,
and the admin viewer. Shift creation offers active types from its selected
department. Frontend tests cover permissions,
validation, overnight timing, minimal requests, and invalidation. Backend tests
cover the dependency check and HTTP error/204 behavior using an isolated database.

## Shift Planning

`/shifts` has a month calendar, paginated list, and paginated assignment view.
Calendar/list filters cover department, type, status, and inclusive UTC date range.
Assignment filters cover shift ID, employee ID, department, status, and date range.
View, calendar month, filters, and paging are shareable URL parameters. The calendar
fetches every page in the visible six-week range, intersected with date filters.
On narrow screens, the calendar and tables scroll inside accessible regions.

`/shifts/:shiftId` shows saved type appearance, explicit UTC start/end dates,
required workers, notes, status, staffing, and assignment history. Creating a shift
offers active types in the selected department and saves a draft. Edits use minimal
PATCH bodies so unchanged type snapshots are preserved. The department stays fixed;
type changes require a draft without assignment history, date changes require no
assignment history, and required workers cannot drop below active assignments.
Started and cancelled shifts have their lifecycle controls disabled. Publication,
cancellation, eligible draft deletion, and assignment cancellation use confirmation
dialogs that recheck the current record. Shift cancellation cancels active assignments.

Base grants are `SHIFT_VIEW`, `SHIFT_EDIT`, and `SHIFT_ASSIGN`; their corresponding
`*_ALL` grants or `SYSTEM_ADMIN` permission extend department scope. Role names
alone do not grant actions. Creation uses the intersection of read and edit scope.
The backend lists only an ordinary employee's own assignments; those are labelled
as partial staffing, with no total-capacity claim. Timing changes and draft deletion
require complete assignment history. Editors without full staffing access can still
change notes and required workers, with backend staffing validation.

Assignment creation offers active employees in the same department and excludes
any employee already present in assignment history, including cancelled/declined
records. Without `USER_VIEW`, an authorized assignment manager can enter an employee
ID. The backend checks active contracts, overlapping shifts, department, history,
start time, and capacity; failures use existing translated API error messages.
Increasing required workers on a filled shift now reopens it, and reducing capacity
to the active count fills it. Shift and assignment changes invalidate both resources
plus notifications, audit, and the admin viewer. Authentication remains provider-neutral.

Code lives in `features/shift-planning/`, `features/assignments/`, and `pages/shifts/`. Regression tests cover
UTC calendar arithmetic, complete paging, permission intersections, lifecycle/history
limits, minimal payloads, API routes, errors, and cache invalidation. Backend tests
cover status recalculation through HTTP with an isolated PostgreSQL database.

## Assignment Management

Shift details provide searchable employee selection, staffing capacity, filtered
assignment history, and confirmed assignment cancellation. The Assignments tab at
`/shifts?view=assignments` provides the cross-shift paginated view. Staffing uses
all history pages and counts only `ASSIGNED` rows toward capacity. Declined and
cancelled records stay visible and prevent reassignment to the same shift.

After selecting an employee, the form loads their active contract for the shift's
UTC date and every page of their active assignments on the previous, current, and
following dates. It checks inclusive contract dates and strict interval overlap:
touching endpoints are allowed, and overnight shifts can conflict on adjacent dates.
Known failures disable submission; overlapping records link to the affected shifts.
Loading, unavailable, or malformed timing data cannot be mistaken for eligibility.
Manual employee ID entry remains available to assignment managers without `USER_VIEW`;
the backend performs all eligibility checks for those requests.

The backend validates the final request even after successful preflight checks.
Eligibility, capacity, lifecycle, and already-processed errors include recovery
guidance and refresh shift, staffing, employee, and contract caches within the
current session. Errors remain visible if the refreshed shift is no longer open.
Cancellation confirmations include the employee, shift, and UTC start time, and
reload the current assignment before enabling the action. Mutation callbacks respect
the existing session and permission cache guards for both stub and external IdPs.

The dedicated assignment model, API, recovery helpers, and components live in
`features/assignments/`. Tests cover contract boundaries, UTC overlap semantics,
retained history, missing read access, payload validation, conflict messages, and
scoped recovery invalidation.

## Employee Workspace

`/my-schedule` provides a personal month calendar and paginated assignment list,
with assignment-status and inclusive UTC date filters. The calendar fetches every
page of the visible six-week range, intersected with explicit filters. Calendar
entries and list rows open `/my-schedule/assignments/:assignmentId`, showing UTC
start/end dates (including overnight shifts), department, duration, status, assigning
user, and the shift note when the account can read that department's shift.

Employees can decline their own `ASSIGNED` assignments strictly before the start
instant. Confirmation reloads the record and rechecks ownership, status, and timing;
the backend performs the final validation. Decline uses a bodyless PATCH and refreshes
personal schedule, management staffing, shift status, notification, audit, and admin
viewer caches. Declined records remain in history and cannot be declined again or
reassigned to the same shift. Changed-state errors retain recovery guidance and
refresh the record, while session/permission changes suppress old callbacks.

`/my-contracts` independently requires `USER_VIEW` and displays the current employee's
paginated contract history with status/type filters and a date-specific active-contract
lookup. `/my-contracts/:contractId` is always read-only, including for accounts with
management permissions. These pages do not request employee-directory options or
provide create, edit, or delete controls. A missing active contract is an ordinary
empty state; request failures remain retryable. Personal schedule access requires
`SHIFT_VIEW`.

All personal queries force the current account ID. Changing employee IDs in the URL
cannot broaden scope, even for an administrator. Detail pages check ownership before
rendering records or requesting related resources. Links to profile preferences,
notifications, personal schedule, and personal contracts respect read access.

Code lives in `features/employee-workspace/` and `pages/employee-workspace/` and shares
the existing authentication, resource-query, confirmation, and UTC formatting helpers.
Tests cover strict ownership, current-account filters, decline lifecycle rules, UTC
offsets/overnight timing, complete calendar paging, API requests, and cache invalidation.

## Notifications

`/notifications` shows the current account's inbox, with newest-first paging,
titles, messages, event types, timestamps, read/unread badges, and individual
mark-as-read actions. A header bell opens the inbox from any feature. Recipient IDs
in the URL cannot change the personal scope, including for administrators. Read
updates use a bodyless POST and invalidate notifications plus the admin viewer.
Mutation callbacks use the existing account/session cache guards.

The inbox refreshes every minute while active, when browser focus returns, after
relevant assignment/shift changes, or manually. The backend has no read-state filter,
mark-all operation, unread-count endpoint, or push delivery. The displayed unread
count is explicitly for the current page. The page does not invent unsupported
query parameters or fetch the entire inbox to obtain a global count.

Related shifts and assignments load only when requested. Access is checked before
offering a link, and missing, forbidden, and failed lookups have distinct feedback.
Owned assignments open personal details; other accessible assignments open their
shift. Accounts without `SHIFT_VIEW` can still read and mark their notifications,
but cannot load related scheduling records. Opening a related item does not
automatically change read status.

Notification titles/messages remain backend data. Their `createdAt` and `readAt`
are offset-free `LocalDateTime` fields, so the UI formats the supplied wall values
and labels them as server time without converting through the browser timezone.
Explicitly offset timestamps, if supplied, are displayed in UTC.

The backend's event listeners run after assignment transactions commit. The
notification writer now uses `REQUIRES_NEW` so those writes are actually persisted.
The database regression reproduces the previous missing-notification behavior and
checks committed delivery, rollback suppression, recipient access, and idempotent
read timestamps. No schema migration is required.

Code lives in `features/notifications/` and `pages/notifications/`. Frontend tests
cover personal scope, unsupported-filter exclusion, polling configuration, read
requests, target permissions/ownership, timestamp semantics, and cache invalidation.

## Custom Roles and Audit History

`/roles` and `/roles/:roleId` provide role lists, details, and custom-role creation,
editing, and confirmed deletion. Navigation accepts any role-view or role-management
grant. The backend role array is sorted and paginated locally; page and size stay in
the URL. Each role shows its description, permissions, management level, assignment
threshold, and built-in/custom status.

Forms require at least one known permission and non-negative integer levels within
the actor's `maxAssignableRoleLevel`. The assignment threshold cannot exceed the
management level. Unheld permissions cannot be selected. Existing-role editing and
deletion additionally require the actor to hold all existing grants. Built-in roles
are protected. Updates send full PUT bodies. Before updating/deleting, the frontend
reloads the role and checks authority and session continuity. Saving refreshes the
current account and related role, employee, and planning caches. Assignments are
managed on employee details; assigned roles must be unassigned before deletion.
The backend returns explicit duplicate-name and dependency errors.

`/audit-history` and `/audit-history/:auditLogId` require `AUDIT_LOG_VIEW`. Audit
entries are read-only and paginated newest first by creation time and ID. They show
action, entity, entity ID, message, actor ID when supplied, and server-time timestamps.
The backend has no audit filters. Related records and actors load on demand through
their own permission-checked endpoints. Deleted or forbidden records have separate
feedback. Assignment ownership determines whether the link opens personal details
or the parent shift. Some existing events omit actor IDs, shown as “Not recorded”.
The backend currently audits user, contract, shift, and assignment events; role CRUD
has no audit events. Audit writing uses a separate transaction to persist after-commit
events, with PostgreSQL tests for commit/rollback, paging, actors, and permissions.

Code lives in `features/roles/`, `features/audit/`, and matching `pages/` folders.
Tests cover grant/level boundaries, built-in protection, full PUT payloads, fresh-role
and session checks, cache invalidation, audit access, target scope, and timestamps.
Both features use the existing authentication adapters without IdP-specific code.

## Identity Provider Boundaries

The admin workspace reads roles from `/api/users/me`; it does not inspect Keycloak
claims or treat stub mode as administrator access. Account loading and API queries
use the provider-neutral `AuthenticationClient` and `RequestAuthenticator` contracts.

To add an identity provider, implement `AuthenticationClient` (or extend
`BaseAuthenticationClient`), register its mode and environment settings in
`createAuthenticationClient`, `AuthenticationMode`, and `vite-env.d.ts`, and provide
the matching backend authentication and identity-resolution integration. The admin
workspace can keep using the same application-account and API interfaces.

An adapter must publish authentication changes when a session ends. Implement
`RequestAuthenticator.handleUnauthorized` to discard credentials rejected by the
backend; `BaseAuthenticationClient` provides the default session invalidation hook.
Adapters that keep provider tokens should override `expireSession` to clear them.
The Keycloak adapter also ignores late 401 responses for a token that has already
been replaced, so they cannot end a newer session.

See [the frontend plan](../FRONTEND_PLAN.md) for remaining work and
[possible extensions](../FUTURE_EXTENSIONS.md) for features outside the initial scope.
