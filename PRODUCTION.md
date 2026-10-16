# Production deployment

The production Compose stack builds the frontend, backend, and Keycloak. Caddy
serves the compiled React app over HTTPS and forwards `/api/*` to the backend and
the application's `/auth/realms/*` and `/auth/resources/*` paths to Keycloak. Both
PostgreSQL databases, backend, Keycloak Admin API, and management endpoints stay
inside the Compose network. TLS terminates at Caddy; traffic inside this single-host
network uses HTTP. This configuration targets a single Docker host.

Production uses independent volumes and the `prod` backend profile. It does not
load the root development `.env` into containers. The frontend image excludes local
environment files, always uses Keycloak, and uses relative `/api` and `/auth` URLs.
Changing the public domain does not require rebuilding browser assets. Changing
the realm or frontend client ID does require a frontend rebuild.

## Configure and start

Requirements: Docker with Compose supporting `!override` (2.24.4+), a domain pointing
at the server, and inbound TCP ports 80 and 443. Caddy obtains and renews the public
certificate; preserve its `/data` volume. The Keycloak image runs `start --optimized`,
with a separate production realm import and no development CLI/password-grant client.

```sh
cp .env.production.example .env.production
chmod 600 .env.production
```

Edit `.env.production`:

- Set `APP_ORIGIN` to the exact HTTPS origin, such as `https://planning.example.com`,
  without a trailing slash or path. Leave `HTTPS_PORT=443` for a normal deployment.
- Set independent database passwords, a provisioning-client secret, and a Keycloak
  bootstrap-administrator password. For example, generate each with
  `openssl rand -hex 32`. Compose rejects missing required values.
- Set the SMTP host, sender, authentication credentials, and TLS settings for
  Keycloak's verification and password-invitation emails.
- Keep `APP_INIT_SYSTEM_ADMIN_ENABLED=false` for the first startup; bootstrap the
  application administrator using the steps below.

Do not commit `.env.production`; it is ignored. The provided Compose file passes
each service only its own settings. Never put a client secret in a `VITE_*` variable.

```sh
docker compose --env-file .env.production -f compose.prod.yml config --quiet
docker compose --env-file .env.production -f compose.prod.yml up -d --build --wait
docker compose --env-file .env.production -f compose.prod.yml ps
```

Open `APP_ORIGIN`. A new database contains system roles and the Administration
department, with no sample employees, shifts, contracts, or shared development
passwords. The backend validates the schema and applies Flyway migrations. Its
readiness check includes the database; frontend liveness is available at `/healthz`.
Keycloak enables health and metrics at build time so its readiness check includes
its database connection pool, as required by its
[health-check configuration](https://www.keycloak.org/observability/health).
Its management port is kept private.

The `prod` profile rejects development/stub/OpenAPI profiles, development seed flags,
an HTTP issuer, shared-password onboarding, and administrator initialization without
an explicit identity subject. Application services and databases have no published
ports. Avoid combining production and development Compose files.

## Create the first application administrator

The Keycloak bootstrap administrator manages the identity server; it is separate
from the application's `SYSTEM_ADMIN` user. Create the application identity in the
application realm, then bind that exact Keycloak user ID before enabling the backend
administrator initializer.

Enter the Keycloak container:

```sh
docker compose --env-file .env.production -f compose.prod.yml exec keycloak bash
```

Inside the container, authenticate the CLI against the private Admin API:

```sh
KC=/opt/keycloak/bin/kcadm.sh
CFG=/tmp/spt-bootstrap.config
$KC config credentials --config "$CFG" --server http://localhost:8080/auth \
  --realm master --user "$KC_BOOTSTRAP_ADMIN_USERNAME" \
  --password "$KC_BOOTSTRAP_ADMIN_PASSWORD"

# Replace the email and names with the actual administrator's details.
$KC create users --config "$CFG" -r "$KEYCLOAK_REALM" \
  -s username=administrator@example.com -s email=administrator@example.com \
  -s firstName=Application -s lastName=Administrator -s enabled=true -i
```

Copy the returned user ID. Send the administrator an invitation, using that ID:

```sh
$KC update users/RETURNED_USER_ID/execute-actions-email --config "$CFG" \
  -r "$KEYCLOAK_REALM" -b '["VERIFY_EMAIL","UPDATE_PASSWORD"]' -n
rm -f "$CFG"
exit
```

In `.env.production`, set `SYSTEM_ADMIN_EMAIL` to the same email, set
`SYSTEM_ADMIN_EXTERNAL_SUBJECT` to the returned ID, fill in the profile details,
and set `APP_INIT_SYSTEM_ADMIN_ENABLED=true`. Then run:

```sh
docker compose --env-file .env.production -f compose.prod.yml up -d --wait backend
```

Complete the email invitation and sign in at the application URL. Once verified,
set `APP_INIT_SYSTEM_ADMIN_ENABLED=false` and recreate the backend with the same
command. Initialization is recorded in the database and will not repeat on restart.
Changing bootstrap variables does not edit an already initialized administrator;
use the application's management screens for later changes.

The public proxy intentionally blocks `/auth/admin/*` and the master realm. For
later identity administration use `kcadm.sh` inside the container, with a permanent
Keycloak administrator that you manage separately from the temporary bootstrap user.

## Employee onboarding and realm changes

Creating an employee in the UI provisions the identity through the backend's
confidential service account and emails verification/password actions. Test actual
delivery and completion with your mail provider before admitting users. There is no
production shared initial password. App roles and permissions remain in the backend;
Keycloak realm roles do not grant application privileges.

Realm imports happen only when the realm does not already exist. Editing the realm
JSON or SMTP/client variables and restarting does **not** update an existing realm.
Apply those changes through Keycloak's private Admin API/CLI. Keep the realm's client
redirects, web origins, logout redirects, hostname, and backend issuer consistent
when moving domains. The production template uses environment placeholders as
described in [Keycloak's import documentation](https://www.keycloak.org/server/importExport).

## Verify deployment

With Node 22+, run the repeatable deployment checks:

```sh
node scripts/verify-production.mjs https://planning.example.com
```

They verify HTTP-to-HTTPS redirects, frontend/deep-route delivery, asset types and caching, API authentication,
rejection of stub headers, blocked private paths, and Keycloak's public issuer and
endpoints. A successful JavaScript build alone does not establish these properties.

Also exercise the following in the browser using production images in staging:

1. Log in from a deep link, reload it, refresh the session, log out, and check an
   expired/revoked session. Verify the browser contains no development account selector.
2. As an administrator, create a department and employees; complete their invitations;
   assign department-head/employee roles and create an active contract.
3. Create a shift type and future shift, publish it, assign an employee, and check
   staffing. As that employee, view the schedule/contract, decline, and read notifications.
4. Check department scope, direct-URL access denial, custom role changes, conflicts,
   cancellation, notifications, and persisted audit entries.
5. Save German/English preferences, reload, and check UTC dates and overnight shifts.
6. Recreate the services without deleting volumes and verify records and identity
   bindings persist. Confirm readiness becomes unhealthy if a required database fails.

Before upgrades, back up both PostgreSQL databases and preserve Caddy certificate
data. Test restoring backups separately. `down` preserves volumes; `down --volumes`
deletes them. The backend image build skips tests, so run the appropriate tests
before release. The pre-existing full-suite assignment/context failures are tracked
in `FRONTEND_PLAN.md` separately from deployment verification.

## Local verification with production images

`compose.prod-check.yml` provides an isolated HTTPS deployment at
`https://localhost:9443`, with a Mailpit inbox at `http://127.0.0.1:18025`. It uses the
production backend profile and realm, with no sample data. It does not touch the
development project's containers or volumes.

Copy `.env.production.example` to `.env.production.local`, set fresh passwords and
the client secret, and set `APP_ORIGIN=https://localhost:9443`, `SMTP_HOST=mailpit`,
and `SMTP_FROM=planning@example.test`. The override routes mail to Mailpit and
publishes only loopback addresses. Run:

```sh
docker compose --env-file .env.production.local -f compose.prod.yml -f compose.prod-check.yml up -d --build --wait
docker compose --env-file .env.production.local -f compose.prod.yml -f compose.prod-check.yml cp frontend:/data/caddy/pki/authorities/local/root.crt /tmp/spt-local-ca.crt
NODE_EXTRA_CA_CERTS=/tmp/spt-local-ca.crt node scripts/verify-production.mjs https://localhost:9443 shift-planning http://localhost:9080
```

Caddy uses its local CA for localhost. Trust the exported CA in a dedicated test
browser/profile to exercise login without certificate errors. Public domains use
publicly trusted certificates automatically. Use the same bootstrap steps with both
Compose files and `.env.production.local` to create the local administrator; invitation
emails appear in Mailpit. Stop this verification stack when finished:

```sh
docker compose --env-file .env.production.local -f compose.prod.yml -f compose.prod-check.yml down
```

The routing follows [Caddy's SPA/API pattern](https://caddyserver.com/docs/caddyfile/patterns#single-page-apps-spas).
Keycloak's fixed public hostname, `/auth` context, forwarded headers, and private
management traffic follow its [reverse-proxy configuration](https://www.keycloak.org/server/reverseproxy).
