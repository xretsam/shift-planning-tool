# Development guide

For a complete first run, demo accounts, and stop/restart commands, start with the
[root README](README.md#run-locally). This guide covers configuration and backend work.

## Profiles and data

| Profile | Purpose |
| --- | --- |
| `dev` | Local database settings, sample data, Keycloak, and OpenAPI |
| `dev-stub-idp` | Local database settings, sample data, stub identities, and OpenAPI |
| `prod` | Production database settings, Keycloak, startup validation, and health probes |

The entry profiles activate smaller profiles for infrastructure, sample data, and
identity-provider integration. Production setup is described in [PRODUCTION.md](PRODUCTION.md).

Create `.env` from `.env.example`. The backend reads that file when started from
the repository root or `backend/`. Docker Compose supplies container-specific
addresses separately. Keep local settings and credentials out of Git.

The default `dev` profile initializes, in order:

1. System roles and the Administration department.
2. The local system administrator.
3. Sample departments, employees, contracts, shift types, shifts, and assignments.
4. Keycloak accounts for the sample users and administrator.

Initialization is recorded in the application database and does not rerun on each
restart. Changing a seed password or sample configuration after the first run does
not modify existing records or Keycloak accounts. Manage them through the UI or
Keycloak; reset a local database only when its data can be discarded.

Both authentication modes use the same development Compose project and ports but
separate application database volumes. Stop the current containers before switching
modes. Keep the frontend mode consistent with the backend profile.

## Environment settings

| Settings | Purpose |
| --- | --- |
| `SPRING_PROFILES_ACTIVE` | Backend entry profile; defaults to `dev` in the example |
| `DB_*`, `SERVER_PORT` | Host-run database connection and published development ports |
| `KEYCLOAK_ISSUER_URI`, `KEYCLOAK_URL`, `KEYCLOAK_REALM` | Identity-server addresses and realm |
| `KEYCLOAK_ADMIN_CLIENT_*` | Backend provisioning service account |
| `KEYCLOAK_DEV_USER_PASSWORD` | Initial password for seeded development identities |
| `KEYCLOAK_BOOTSTRAP_ADMIN_*` | Keycloak Admin Console credentials, separate from application accounts |
| `APP_INIT_*` | Default data, administrator, sample data, and development identity initialization |
| `SYSTEM_ADMIN_*` | Initial application administrator details |

Frontend templates live in `frontend/.env.stub.example` and
`frontend/.env.keycloak.example`; copy them to their corresponding `.local` files.
Vite chooses them through `npm run dev:stub` or `npm run dev:keycloak`.
Development requests use `/api`, proxied to `VITE_API_PROXY_TARGET`, then
`VITE_API_URL`, with `http://localhost:8080` as the default target.

## Run the backend on the host

Install Java 21. Use the committed Maven Wrapper; a separate Maven installation is
not required. Stop a running backend container to free port 8080.

For Keycloak mode, keep `SPRING_PROFILES_ACTIVE=dev` in `.env` and start infrastructure:

```sh
# From the repository root:
docker compose -f compose.dev.yml stop backend
docker compose -f compose.dev.yml up -d --wait postgres keycloak
cd backend
./mvnw spring-boot:run
```

For stub mode, stop the previous mode, set `SPRING_PROFILES_ACTIVE=dev-stub-idp`
in `.env`, and use the stub database override:

```sh
# From the repository root:
docker compose -f compose.dev.yml -f compose.dev-stub.yml up -d --wait postgres
cd backend
./mvnw spring-boot:run
```

The frontend startup commands remain the same as in the root README.

## Keycloak configuration

The development realm is imported from
`infra/keycloak/import/shift-planning-realm.json` when it does not already exist.
It contains:

- `spt-frontend`: public browser client, Authorization Code with PKCE.
- `spt-backend`: confidential service account for user provisioning.
- `spt-cli`: development-only password-grant client for local API inspection.

The frontend's registered origin is `http://localhost:5173`; use that hostname and
port for Keycloak mode. Startup import skips an existing realm, so realm/client
changes must be applied through the Admin Console or CLI.

The default local provisioning mode is `INITIAL_PASSWORD`, with the initial password
from `KEYCLOAK_DEV_USER_PASSWORD`. Production uses email invitations with
`VERIFY_EMAIL` and `UPDATE_PASSWORD`. Application roles are maintained by the backend;
Keycloak login does not itself grant administrative application permissions.

## Inspect the API

Swagger UI is available at `http://localhost:8080/swagger-ui.html` in development.
The generated schema is at `http://localhost:8080/v3/api-docs/spt-api`.

For a running stub backend:

```sh
curl --fail --silent http://localhost:8080/api/users/me \
  -H 'X-Dev-Subject: dev-admin' \
  -H 'X-Dev-Email: admin@spt.local' \
  -H 'X-Dev-Username: admin@spt.local'
```

For Keycloak, obtain a local access token using `curl` and `jq`. Substitute the
configured development password if it differs from the example:

```sh
ACCESS_TOKEN="$(curl --fail --silent \
  --request POST \
  'http://localhost:8081/realms/shift-planning/protocol/openid-connect/token' \
  --header 'Content-Type: application/x-www-form-urlencoded' \
  --data-urlencode 'client_id=spt-cli' \
  --data-urlencode 'grant_type=password' \
  --data-urlencode 'username=admin@spt.local' \
  --data-urlencode 'password=change_me' \
  | jq --raw-output '.access_token')"

curl --fail --silent http://localhost:8080/api/users/me \
  --header "Authorization: Bearer ${ACCESS_TOKEN}"
```

The browser uses PKCE through `spt-frontend`. The `spt-cli` client is excluded from
the production realm. See the [frontend integration contract](frontend/README.md#backend-integration-contract)
for permission responses, pagination, generated API types, and UTC scheduling.

## Testing

Frontend checks, from `frontend/`:

```sh
npm ci --legacy-peer-deps
npm test
npm run lint
npm run build
```

Backend checks, from `backend/`, with Java 21 and Docker available:

```sh
./mvnw clean verify
```

`test` runs the Surefire suite, including HTTP integration tests named `*Test`.
`verify` also runs `*IT` tests through Failsafe, including persisted assignment,
capacity, overlap, cancellation, and decline workflows. Reports are written to
`backend/target/surefire-reports` and `backend/target/failsafe-reports`.

Database tests use disposable PostgreSQL Testcontainers. Spring context tests
explicitly select stub authentication, disable seeding, and ignore developer `.env`
files. They do not require a running application or Keycloak instance and do not
use development database volumes. Clock-sensitive assignment tests use a fixed UTC clock.

For a focused integration run:

```sh
./mvnw -Dtest=FrontendIntegrationTest,AuditIntegrationTest,NotificationIntegrationTest test
```

Lint currently reports two Fast Refresh warnings in the context/provider modules;
there are no lint errors. See [PRODUCTION.md](PRODUCTION.md#verify-deployment) for
checks against the actual production images, HTTPS routing, and Keycloak sessions.

## Troubleshooting

- **Port already in use:** stop the other process or development mode. The frontend
  commands use `--strictPort` so Vite does not silently select a different callback origin.
- **No account after login:** confirm that initialization completed, the frontend and
  backend modes match, and the identity's email/subject match the application account.
- **Invalid Keycloak redirect:** use `http://localhost:5173`, or update the client's
  redirect, web-origin, and logout settings together.
- **API unavailable:** inspect `docker compose -f compose.dev.yml -f compose.dev-stub.yml ps --all`
  and `logs -f backend`. The first image build downloads dependencies and can take time.
- **Sample assignments are in the past:** seed initialization runs once. Create future
  shifts through the UI when returning to an older local database.
- **Changes to import/seed settings have no effect:** existing realm imports and
  completed initialization tasks are preserved. Change existing records explicitly.
