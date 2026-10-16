# Frontend Implementation Plan

The initial frontend will provide a management workspace for manual shift planning
and an employee workspace for viewing assignments and contracts. This plan covers
the existing backend capabilities and the integration work needed to make them
usable through the React application.

All unchecked items below are planned work. Existing infrastructure is described
separately from completed user workflows. Automatic scheduling, leave requests,
shift swaps, attendance, and payroll are outside this scope; see
[FUTURE_EXTENSIONS.md](FUTURE_EXTENSIONS.md).

## Existing Frontend Foundation

The application uses React, TypeScript, and Vite. It already contains:

- Authentication clients for Keycloak and the development stub, an authentication
  context, token refresh logic, and login and callback pages.
- Protected routing, a responsive application shell, working navigation, a live overview,
  feature screens, and a fallback 404 page.
- A generic API client with authentication headers, GET/POST/PATCH/PUT/DELETE helpers,
  structured backend errors, and an API context.
- Generated OpenAPI TypeScript definitions.
- A configured TanStack Query client connected to the application providers.
- React Hook Form and Zod forms with validation for supported write workflows.
- Shared buttons, form fields, cards, badges, alerts, dialogs, tables, pagination,
  page headers, and empty states, with active global styling and design tokens.

All initial feature sections have working routes. `/` opens the live workspace
overview. The admin data workspace loads and updates backend records and is
restricted to active accounts with the backend `SYSTEM_ADMIN` role. Navigation
and direct routes check backend permissions. Department, employee, contract,
shift-type, shift-planning, assignment, employee-workspace, notification, role, and
audit workflows are implemented. See [frontend/README.md](frontend/README.md) for
component usage and organization.

## Access and Navigation

The backend seeds system administrator, department head, and employee roles, and
supports custom roles. Navigation and actions should reflect effective permissions,
department scope, record ownership, and record state. The backend remains responsible
for enforcing authorization.

Stub development builds now have a seeded-account selector for reviewing each role.
It is also available on login and account-error screens. Switching clears the prior
session's caches and open feature state, returns to the overview, and remembers the
selected subject in the current tab. It is hidden in Keycloak mode and production.

- [x] Build a responsive application layout with working navigation, current-user
  information, and logout.
- [x] Register routes for the planned screens.
- [x] Register department, employee, contract, shift-type, and shift detail views. Add remaining detail
  routes with their corresponding features.
- [x] Provide a management entry point and a personal schedule entry point according
  to the user's access.
- [x] Hide or disable unavailable navigation and admin actions, and handle denied
  access to direct URLs. Apply the same checks as dedicated workflows are added.
- [x] Preserve the requested internal destination through authentication.

## Overview

API: existing shifts, assignments, and personal notifications endpoints.

- [x] Replace preview and planned-workflow presentation with the finished workspace.
- [x] Show the next personal assignment and upcoming active assignments, including
  ongoing overnight work, within a seven-day UTC window.
- [x] Show planning counts, drafts awaiting publication, future open shifts, and
  unfilled places where the actor can view complete staffing.
- [x] Show recent personal notifications with read status and unread counts limited
  to the displayed items.
- [x] Keep permission-aware navigation in the shared sidebar and mobile drawer;
  employee and contract links do not depend on department-view access.
- [x] Handle independent loading, empty, error, retry, refresh, and account-switch
  states, with accessible controls and responsive cards.

Implemented at `/`, with business/query/presentation code in `features/overview/`.
The page starts with live data. Welcome banners, navigation cards, setup steps,
and the duplicate next-assignment card have been removed; the first upcoming
assignment is marked next or in progress. The shell omits slogans and repeated
page-category labels. Useful timing, scope, and action constraints remain visible.
Personal queries force the current account's ID. Scheduling requests include the
previous UTC date to retain ongoing overnight shifts, then load every page through
the sixth following date. Finished work, cancelled/declined assignments, cancelled
shifts, and started drafts are excluded from summaries. Next-assignment and planning
links open existing detail screens; recent notification links open the inbox.

Planning is restricted to accounts with `SHIFT_VIEW` and `SHIFT_EDIT` or
`SHIFT_ASSIGN`, within their view scope. Staffing uses every page of active
assignments only when the actor has complete assignment-view scope. Unfilled places
cover future published shifts, excluding drafts and ongoing shifts. Incomplete or
failed staffing loads show no numeric capacity estimate. Missing required department
information receives an explanation without sending a failing scoped request.

Summaries refresh every minute in the foreground, on focus, manually, and through
existing resource invalidation after writes. Query keys include account identity,
permissions, and resource dependencies; account switches abort and clear old work.
Tests cover pagination beyond the first hundred records, UTC rollover and overnight
boundaries, ownership, effective permissions, limited staffing, supported requests,
cache invalidation. Browser checks cover live seeded data,
custom permissions, failures/retry, account switching, and mobile layout.

## Account and Session

- [x] Verify login, callback navigation, logout, and session refresh against Keycloak.
- [x] Keep the development stub usable for local development.
- [x] Load the application user from `GET /api/users/me` after authentication.
- [x] Show profile information, department, and assigned roles.
- [x] Allow changing preferred language through `PATCH /api/users/me/language`.
  Persisting this preference is separate from deciding supported UI translations.
- [x] Handle expired sessions, failed authentication, inactive users, and identities
  that have no provisioned application account.
- [x] Clear user-specific cached data when the session changes or ends.

Implemented at `/profile`, with a workspace guard that waits for an active backend
account. Personal and employment details are read-only; administrators maintain
them through the existing management APIs. The language dropdown saves available languages to the backend. All frontend text
uses translation keys, with complete English and German catalogs. The profile
dropdown saves `en` or `de`; German regional preferences resolve to `de`. Saving
updates the UI immediately and reloading restores the backend preference. English
remains the fallback for unsupported preferences. Catalog keys and interpolation
parameters match, plural forms cover both languages, and scheduling stays in UTC.

Session transitions cancel pending queries and clear query and mutation caches.
Keycloak refresh preserves caches for the same identity; a failed refresh or a
rejected credential returns to sign-in and preserves the requested internal URL.
Backend account failures provide retry and sign-out actions without opening feature
screens. The development stub remains available only in development builds.

## Admin Data Workspace

The admin workspace provides backend record inspection and maintenance while the
dedicated business pages are being developed. It uses application roles returned
by the backend and works with the same identity-provider adapter boundary as the
rest of the frontend.

- [x] Restrict the navigation entry and direct route to active `SYSTEM_ADMIN` users.
- [x] List all nine resources with pagination, supported filters, refresh, and details.
- [x] Edit departments, employees, contracts, shift types, shifts, and custom roles
  through validated forms and existing backend update endpoints.
- [x] Support confirmed account activation/deactivation, shift publication/cancellation,
  assignment cancellation, and notification read status.
- [x] Keep built-in roles and audit entries read-only and show backend validation and
  conflict errors within the dialog.
- [x] Run a seeded stub backend with an isolated database volume and a development
  API proxy; verify backend administrator resolution through Keycloak as well.

Creation, deletion, role assignment, and scheduling workflows remain part of the
dedicated feature screens below. Production administrators can use these edit forms;
raw JSON writing and direct database modification are not exposed.

## Departments

API: `/api/departments`.

- [x] Display a paginated list with name search.
- [x] Create and rename departments.
- [x] Delete departments with confirmation and display backend dependency errors,
  including departments that still contain employees.
- [x] Make department selection available in employee forms and filters.
- [x] Open a department details page from the list and show its attached employees.

Implemented at `/departments`. Search, page number, and page size are shareable URL
parameters. Reading requires `DEPARTMENT_VIEW`; create, rename, and delete controls
also require `DEPARTMENT_EDIT`. Forms validate trimmed names, display duplicate and
field errors, and keep failed deletion dialogs open with the backend's explanation.
Writes refresh affected resources, existing admin department lookups, and the
current account's department name. Removing the last item on a page returns to the
last remaining page. Department details at `/departments/:departmentId` show a
paginated directory fixed to that department, with links to employee details.
Member lists require the actor's employee-view scope. The department selector
fetches all permitted pages and is shared by employee forms; future planning forms
can use the same department API.

## Employees

API: `/api/users` and `/api/users/{userId}/roles/{roleId}`.

- [x] Display a paginated employee directory with supported filters: name, email,
  personnel ID, department, role, active status, and preferred language.
- [x] Create and edit employee details, including names, email, personnel ID,
  job title, department, and preferred language.
- [x] Activate and deactivate employees with appropriate confirmation.
- [x] Provide an employee detail screen containing profile information, contracts,
  assignments, and roles.
- [x] Assign and remove roles within the acting user's permitted role levels.
- [x] Restrict department changes and editable fields according to backend policies.
- [x] Explain that changes to employee status or department can affect future
  assignments, and refresh affected planning data after saving.

Implemented at `/users` and `/users/:userId`. The directory preserves all supported
filters and pagination in the URL. Employee details include roles, contract history,
active-contract checks, and paginated assignment history when the actor can view
that employee's assignments. Forms send only changed, permitted profile fields;
status and role removals use confirmed actions. Creation uses the backend's
identity-provider-neutral provisioning workflow, including stub mode.

## Contracts

API: `/api/contracts`, including `/api/contracts/active`.

- [x] Display paginated contracts with employee, status, and contract-type filters.
- [x] Show contract history and the active contract for an employee and selected date.
- [x] Create, edit, and delete contracts.
- [x] Support full-time, part-time, temporary, and intern contracts; weekly days and
  hours; validity dates; and draft, active, expired, and terminated statuses.
- [x] Validate date ranges and show errors for overlapping active contracts.
- [x] Refresh affected assignments after contract changes, since eligibility changes
  can automatically cancel future assignments.

Implemented at `/contracts` and `/contracts/:contractId`, with employee-specific
history on employee details. Contract editing resolves the employee's department
because ContractResponse does not contain it. Global contract management uses
`USER_EDIT_ALL` or system-administrator scope; it differs from the employee-update
scope. Active-contract lookup defaults to today's UTC date, accepts a selected
date, and treats an absent active contract as an empty result. Date-only values
stay unchanged in requests. Contract and assignment filters on employee details
use independent URL parameters.

## Shift Types

API: `/api/shift-types`.

- [x] Display paginated department-specific shift types with name and active filters.
- [x] Create and edit name, description, color, start time, and duration.
- [x] Activate, deactivate, and delete types where permitted.
- [x] Offer active types from the selected department when creating shifts.
- [x] Display backend dependency errors when a type cannot be deleted.

Implemented at `/shift-types` and `/shift-types/:shiftTypeId`, with URL filters,
pagination, UTC timing previews, and separate confirmed lifecycle actions. Reading
requires `SHIFT_VIEW`; editing requires `SHIFT_EDIT`. Global view and edit scopes
use `SHIFT_VIEW_ALL` and `SHIFT_EDIT_ALL` respectively, or system-administrator
scope. A type's department is fixed after creation. Existing shifts retain their
saved timing and appearance; new shifts use the updated settings. The backend now
returns a validation explanation instead of a generic server error when deletion
is blocked by existing shifts. The Shift Planning creation form offers active types
in the selected department; the admin shift editor also limits replacement choices
to active types in the same department.

## Shift Planning

API: `/api/shifts`, including publish and cancel operations.

- [x] Provide a calendar and a list view with date-range, department, shift-type,
  and status filters.
- [x] Show shift timing, notes, required workers, and draft, open, filled, or
  cancelled status. Handle shifts that end on the following day.
- [x] Create draft shifts and edit fields permitted by the backend.
- [x] Publish drafts, cancel future shifts, and delete eligible drafts.
- [x] Show assigned staffing and remaining capacity using assignment data.
- [x] Explain invalid actions before submission where the necessary data is known,
  and display backend errors if the state has changed.
- [x] Fetch all necessary pages for a calendar range so shifts are not omitted.

Shift type changes are limited to drafts without assignment history. Date changes
are blocked once assignment history exists, staffing cannot be reduced below the
active assignment count, and started shifts cannot be edited. Deletion is limited
to future drafts without assignment history.

Implemented at `/shifts` and `/shifts/:shiftId`, with calendar, paginated list,
and assignment views. View, month, filters, and paging are held in the URL. The
Monday-first calendar loads all pages for its visible six-week range, intersected
with explicit date filters. Scheduling uses UTC, including overnight end dates.
Staffing details load all assignment history pages before enabling timing changes
or draft deletion. When the backend returns only the current employee's assignments,
the page labels that partial scope and withholds total capacity. Read and write
department permissions are checked separately. Lifecycle actions are confirmed
and rechecked before submission; the backend still decides whether a write succeeds.

## Assignment Management

API: `/api/shift-assignments`.

- [x] Show assignments within shift details, including employee, assigning user,
  and assigned, declined, or cancelled status.
- [x] Assign employees to future open shifts and cancel assignments where permitted.
- [x] Provide a filtered, paginated assignment view by shift, employee, department,
  date range, and status.
- [x] Display eligibility and conflict errors for inactive employees, department
  mismatch, missing active contracts, duplicate assignments, overlaps, and capacity.
- [x] Refresh shifts and assignments together after changes; the backend recalculates
  open or filled status from active staffing.

Assignment eligibility requires an active employee in the shift's department with
an active contract covering the shift date. Backend validation must decide whether
an assignment succeeds even when the interface has already checked eligibility.

Implemented in shift details and the Assignments view in Shift Planning. The
selector offers active employees from the shift's department without any existing
assignment history on that shift. Accounts without employee-directory permission
can enter an employee ID; backend eligibility checks still apply. Contract and
overlap failures are displayed with translated explanations. Cancellation preserves
history and prevents assigning that employee to the same shift again. Mutations
refresh shifts, assignments, notifications, audit, and the admin viewer.
Changing required workers now recalculates the backend's OPEN/FILLED status while
keeping draft and cancelled states unchanged.

Assignment management code is separated into `frontend/src/features/assignments/`.
The employee selector supports search and checks the active contract for the UTC
shift date, then every page of active assignments from the neighboring dates.
Known missing contracts and overlaps block submission; conflict details link to
the affected shifts. The checks accept touching endpoints and account for overnight
shifts. Accounts without employee-directory access retain ID entry with server
validation. Staffing includes a capacity meter and filters for assignment history.
Eligibility and conflict responses refresh shift, staffing, employee, and contract
queries, retain the error explanation, and offer a manual eligibility refresh.

## Employee Workspace

- [x] Provide a personal schedule as a calendar and a paginated list.
- [x] Show assignment details, shift timing, department, and assignment status.
- [x] Allow employees to decline their own active assignments before the shift starts.
- [x] Provide read-only access to personal contract history and active contract details.
- [x] Link to profile preferences and notifications.

Implemented at `/my-schedule`, `/my-schedule/assignments/:assignmentId`,
`/my-contracts`, and `/my-contracts/:contractId`. Personal list and calendar queries
always use the current account's ID, regardless of URL parameters or global grants.
Details check ownership before showing records or loading related shift data. The
calendar loads every page for its visible UTC range and includes overnight timing.
Status/date filters and paging are shareable in the URL. Personal contracts have
status/type filters, a date-specific active-contract lookup, and no editing controls,
including for managers and administrators. Schedule access requires `SHIFT_VIEW`;
personal contract access independently requires `USER_VIEW`.

Decline uses the backend's PATCH operation for owned, active, future assignments.
Confirmation reloads the assignment and checks ownership, status, and UTC start
time before enabling submission. A decline refreshes personal and management
assignment queries, shift staffing/status, notifications, and audit data. Conflicts
retain their explanation and refresh changed records. Profile and notifications
links are available from all personal screens.

## Roles and Permissions

API: `/api/roles` and user role-assignment operations.

- [x] List roles with descriptions, permissions, management levels, and assignment
  thresholds.
- [x] Create, edit, and delete custom roles within the acting user's authority.
- [x] Show built-in system-managed roles as protected from editing and deletion.
- [x] Prevent unsupported permission grants and role-level changes in forms, while
  handling backend authorization errors.

Implemented at `/roles` and `/roles/:roleId`. Roles are loaded from the backend's
array endpoint, sorted by name, and paginated locally with URL page/size state.
Detail pages show every permission, both authority levels, description, and
built-in/custom status. Forms use only permissions the actor holds and validate
integer levels, authority limits, and assignment thresholds. Editing/deletion also
require authority over the existing role's grants. Built-in roles remain protected.
Updates use a complete PUT payload; deletion is confirmed and rechecks the current
role before writing. Session changes during that lookup prevent the write. Role
changes refresh role choices, employee/planning data, and the current account's
permissions. Employee details retain assignment/removal controls.

The backend now normalizes duplicate names before checking them and returns
`DUPLICATE_ENTITY`. Deletion of an assigned role returns a validation explanation
instead of a foreign-key server error; remove employee role assignments first.

## Notifications

API: `/api/notifications` with the current application user's ID.

- [x] Display paginated personal notifications with title, message, timestamp, and
  read status.
- [x] Mark individual notifications as read.
- [x] Open the related shift or assignment when access permits.
- [x] Refresh notifications after relevant actions or through periodic refetching.
  Live delivery and a dedicated unread-count endpoint are not part of the current API.

Implemented at `/notifications`, with a header shortcut, newest-first paging,
read/unread badges, read timestamps, and unread counts explicitly limited to the
current page. The query always uses the current account's ID, including for globally
privileged accounts. The inbox refreshes every minute while active, when focus returns,
after relevant mutations, or manually. Marking read uses a bodyless POST and refreshes
notification and admin-viewer caches through the existing session guards.

Related records load on demand. Assignment links use the personal detail route only
after ownership is checked; other accessible assignments link to the shift. Missing
records, lost access, and request failures receive distinct feedback. Notification
timestamps lack offsets in the API, so they are displayed as server wall time without
browser timezone conversion. Backend titles/messages are displayed as provided.

The backend notification writer now uses a separate transaction because its event
listeners run after the assignment transaction commits. Regression tests verify
committed-event delivery, rollback suppression, recipient ownership, and idempotent
mark-as-read behavior. No database migration or live-delivery service is required.

## Audit History

API: `/api/audit-logs`.

- [x] Provide a paginated activity log for users with `AUDIT_LOG_VIEW` permission.
- [x] Show action, entity, entity ID, actor, message, and timestamp.
- [x] Provide an individual log-entry view and links to related records where possible.

Implemented at `/audit-history` and `/audit-history/:auditLogId`, gated by
`AUDIT_LOG_VIEW`. The list uses newest-first server pagination and URL page/size
state; the API does not support event filters. Entries show action, entity/type/ID,
message, actor ID when supplied, and server-wall-time timestamps. Logs are read-only.
Related entity and actor lookups are explicit and independently permission checked.
Deleted entities and lost access receive explanations without hiding the audit.
Own assignments open personal details; other permitted assignments open the shift.

The audit writer now uses `REQUIRES_NEW` to persist events after business transactions
commit. Integration tests reproduce the previous lost entries and cover committed
and rolled-back events, recorded actors, pagination, and audit permission checks.
Existing backend events sometimes omit the actor; the UI says “Not recorded”.
Audit coverage remains the backend's user, contract, shift, and assignment events;
role changes are not audited by the current API.

Validation passed for frontend build, lint (two existing Fast Refresh warnings),
all 14 frontend test files, targeted role/audit/notification backend tests, and
browser checks for forms, paging, access, related records, failures, and mobile layout.
The full backend test run still fails on older assignment unit-test mocks (the same
11 failures and 7 errors reproduce on commit `eb15bdc`) and an application-context
test requiring a Keycloak service on port 8081.

## Shared Implementation Work

- [x] Connect TanStack Query to the application provider tree.
- [x] Add shared resource query and mutation hooks with permission checks, session
  isolation, and dependency-aware cache invalidation. Domain hooks remain with each feature.
- [x] Extend API helpers for PUT, PATCH, DELETE, pagination, and filters.
- [x] Preserve HTTP status, backend error codes, and field validation errors so the
  interface can distinguish form errors, conflicts, and access failures.
- [x] Build reusable form controls, tables, dialogs, pagination, and status indicators.
- [x] Add loading, empty, error, retry, and mutation-pending states.
- [x] Use React Hook Form and Zod for forms, and generated API types for payloads
  and responses. Regenerate API definitions when backend contracts change.
- [x] Keep shareable filters, pagination, and calendar dates in URL parameters.
- [x] Support keyboard navigation, accessible labels, and usable layouts on smaller
  screens.
- [x] Add meaningful tests for authorization behavior and critical planning workflows.

Keep application setup in `app/`, route composition in `pages/`, business code in
`features/`, and reusable infrastructure in `shared/`. Feature-specific API calls,
query hooks, components, and form schemas should live with their feature.

## Backend Integration Dependencies

- [x] Expose effective permissions and role-assignment thresholds in user responses,
  including `/api/users/me`. The frontend uses the backend's permission union and
  `maxAssignableRoleLevel`, independently of identity-provider role claims. Shared
  access helpers now guard feature navigation, direct routes, and admin actions.
- [x] Enforce department scope in contract listing. The database query combines
  the actor's scope with requested filters before pagination and counting. Users
  without global view access see contracts in their department; users without a
  department can see only their own. Individual contract access follows the existing
  ownership/department policy.
- [x] Define UTC scheduling semantics. Shift dates and shift-type start times are
  UTC wall values; shift and assignment responses include offset-bearing start/end
  instants and `timeZone: "UTC"`. Scheduling checks, seed dates, and the default
  active-contract date use the scheduling clock. The frontend formats these instants
  explicitly in UTC and keeps date-only form values unchanged.
- [x] Verify browser API access through backend CORS configuration or a development
  proxy, and configure authentication and API settings for production builds.

Production deployment uses `compose.prod.yml`, a compiled frontend served by Caddy,
same-origin HTTPS API/authentication routing, an independent `prod` backend profile,
and an optimized Keycloak image with a production realm. Development data and stub
authentication are excluded. The production profile rejects development settings,
uses Flyway/schema validation and database-backed readiness, and requires an exact
identity binding for first-administrator initialization. Public browser settings
contain no provisioning credentials. See [PRODUCTION.md](PRODUCTION.md) for required
deployment values, administrator bootstrap, SMTP invitations, and verification.

Production images were checked locally with isolated databases and a local SMTP
inbox. Checks cover HTTPS routing, direct navigation, caching, API authentication,
stub rejection, issuer/proxy headers, administrator/head/employee login and access,
invitation completion, planning and decline workflows, notifications, saved languages,
automatic token refresh, revoked-session handling, both databases' readiness failure/recovery,
and persistent records/identity bindings after service recreation. Frontend build,
all 15 frontend test files, lint (two existing warnings), seven production startup/security
tests, and nine frontend/backend integration tests pass. Target deployment operators
still supply their domain, secrets, and real SMTP settings and verify certificate
issuance and mail delivery in that environment. This does not resolve the separate
pre-existing full backend test-suite failures documented above.

## Development Order

1. Complete layout, routing, session and profile loading, access controls, API error
   handling, and shared components. Resolve integration dependencies as needed.
2. Implement departments, employees, contracts, and shift types.
3. Implement shift planning, shift lifecycle actions, and assignment management.
4. Complete the employee workspace, notifications, custom role management, and audit
   history. Basic employee role assignment belongs with employee management.
5. Verify complete workflows against the backend using administrator, department-head,
   and employee accounts, including failures and direct navigation.

## Completion Criteria

The initial frontend is complete when authorized users can maintain reference data,
create and publish shifts, assign eligible employees, and handle cancellations or
declines through the interface. Employees must be able to view their schedules,
contracts, and notifications. Role administration and audit history must work for
authorized users, and changes must refresh affected views without stale staffing
or assignment state.

Build and lint checks should pass, critical integration workflows should be tested,
and runtime configuration should support both local development and the intended
deployment environment.
