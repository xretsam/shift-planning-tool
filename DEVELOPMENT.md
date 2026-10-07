# Development guide

## Profiles

- `dev`: local PostgreSQL, sample data and a real Keycloak container.
- `dev-stub-idp`: the same local PostgreSQL and sample data, but authentication uses `X-Dev-*` request headers instead of an external IdP.

Copy the example configuration from the repository root:

```bash
cp .env.example .env
```

The default `.env.example` selects `dev`.

## Start the containerized backend, PostgreSQL and Keycloak

Run this command from the repository root:

```bash
docker compose -f compose.dev.yml up -d --build
```

Follow Keycloak startup:

```bash
docker compose -f compose.dev.yml logs -f keycloak
```

Keycloak is available at `http://localhost:8081` and its Admin Console uses the
bootstrap credentials from `KEYCLOAK_BOOTSTRAP_ADMIN_USERNAME` and
`KEYCLOAK_BOOTSTRAP_ADMIN_PASSWORD`.

The compose file imports `infra/keycloak/import/shift-planning-realm.json` on
the first startup. It creates:

- realm `shift-planning`;
- confidential service-account client `spt-backend` for the Admin API;
- public browser client `spt-frontend` using Authorization Code + PKCE;
- development-only direct-grant client `spt-cli` for obtaining tokens with curl.

Startup import is skipped when the realm already exists. To recreate the whole
local environment, including both PostgreSQL volumes:

```bash
docker compose -f compose.dev.yml down -v
```

## Start the backend locally

To run Java on the host instead, start only the infrastructure from the repository root:

```bash
docker compose -f compose.dev.yml up -d postgres keycloak
```

The backend reads the root `.env`. Stop the backend container first if it is already
running (`docker compose -f compose.dev.yml stop backend`) to free port 8080.

```bash
cd backend
./mvnw spring-boot:run
```

Initialization order in the `dev` profile:

1. default roles and the Administration department;
2. local system administrator;
3. sample departments, shift types, users, contracts, shifts and assignments;
4. corresponding Keycloak accounts.

All seeded Keycloak accounts use `KEYCLOAK_DEV_USER_PASSWORD`. With
`KEYCLOAK_DEV_USER_PASSWORD_TEMPORARY=true`, Keycloak forces a password change
at first login. With the default `false`, the password can be reused directly
for local API testing.

Seeded users:

- `admin@spt.local`
- `operations.head@spt.local`
- `alice.operations@spt.local`
- `bob.operations@spt.local`
- `logistics.head@spt.local`
- `carol.logistics@spt.local`

## Obtain a local access token

The `spt-cli` client enables Direct Access Grants only for local development:

```bash
ACCESS_TOKEN="$(curl --fail --silent \
  --request POST \
  'http://localhost:8081/realms/shift-planning/protocol/openid-connect/token' \
  --header 'Content-Type: application/x-www-form-urlencoded' \
  --data-urlencode 'client_id=spt-cli' \
  --data-urlencode 'grant_type=password' \
  --data-urlencode 'username=admin@spt.local' \
  --data-urlencode 'password=change_me' \
  | jq --raw-output '.access_token')"
```

Then call the backend:

```bash
curl --fail --silent \
  http://localhost:8080/api/users \
  --header "Authorization: Bearer ${ACCESS_TOKEN}"
```

The browser frontend must use the `spt-frontend` client and Authorization Code
flow with PKCE; it should not use the password grant.

## Email invitation versus local password

The provider-neutral provisioning command supports three onboarding modes:

- `EMAIL_INVITATION`: send Keycloak actions `VERIFY_EMAIL` and `UPDATE_PASSWORD`;
- `INITIAL_PASSWORD`: create a temporary or permanent initial password without email;
- `NONE`: create an account whose credentials are managed elsewhere.

The default application mode is `EMAIL_INVITATION`. The `dev` profile overrides
it to `INITIAL_PASSWORD`, because local `@spt.local` addresses have no mailbox.

## Stub profile

Set this in `.env`:

```properties
SPRING_PROFILES_ACTIVE=dev-stub-idp
```

For a host-run backend, only PostgreSQL is required:

```bash
docker compose -f compose.dev.yml up -d postgres
```

To run the seeded stub backend in a container, use the override. It selects the
stub profile, enables sample data, and removes the Keycloak dependency:

```bash
docker compose -f compose.dev.yml -f compose.dev-stub.yml up -d --build backend
```

The override uses a separate PostgreSQL volume for stub mode, so subjects bound
through stub headers do not conflict with Keycloak identity bindings. Switching
back to the regular compose file preserves the data for each mode. The override
uses Docker Compose V2's `!override` support.

Start the matching frontend from `frontend/` with `npm run dev:stub` or
`npm run dev:keycloak`. The development frontend proxies `/api` to the local backend.
Log in as `admin@spt.local` to open the admin data workspace at
`http://localhost:5173/admin/data`. Other application roles do not see that link and
cannot open the route. See [frontend/README.md](frontend/README.md) for editing
capabilities and identity-provider boundaries.

Example request:

```bash
curl http://localhost:8080/api/users \
  -H 'X-Dev-Subject: dev-admin' \
  -H 'X-Dev-Email: admin@spt.local' \
  -H 'X-Dev-Username: admin'
```
