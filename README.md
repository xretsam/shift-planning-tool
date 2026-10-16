# Shift Planning Tool

A full-stack application for manual workforce planning. Managers maintain departments,
employees, contracts, and shifts; employees view their schedules and respond to
assignments. Built as a personal project to demonstrate application architecture,
authentication, authorization, and integration between a React frontend and a Java backend.

## Features

- Department, employee, and employment-contract management.
- Department-specific shift types, calendar/list planning, and draft/publish/cancel workflows.
- Employee assignment with contract, overlap, department, and staffing-capacity checks.
- Personal schedules, contract history, and assignment declines.
- Notifications, a planning overview, and audit history.
- Custom roles, effective permissions, and department-scoped access.
- English and German interfaces with saved language preferences and UTC scheduling.
- Keycloak login and a development-only account selector for exploring the demo.

## Run locally

Requirements:

- Docker with Docker Compose **2.24.4+**.
- **Node.js 22.12+** and npm.
- Git and a shell such as Bash, Zsh, or WSL.
- Available ports **5173**, **8080**, and **5432**; Keycloak mode also uses **8081**.

Java is built inside Docker. Java 21 is needed only to run the backend or its tests
on the host.

Clone the project and create the local configuration:

```sh
git clone https://github.com/xretsam/shift-planning-tool.git
cd shift-planning-tool
cp -n .env.example .env
```

Run one authentication mode at a time. Stop its frontend and containers before switching.

### Quick demo with development identities

This mode runs the backend with sample data and PostgreSQL. The stub supplies
identities; application data, permissions, and business rules come from the backend.

In the first terminal, from the repository root:

```sh
docker compose -f compose.dev.yml -f compose.dev-stub.yml up -d --build --wait backend
```

In a second terminal:

```sh
cd frontend
cp -n .env.stub.example .env.stub.local
npm ci --legacy-peer-deps
npm run dev:stub -- --host localhost --port 5173 --strictPort
```

Open **http://localhost:5173** and select **Continue with development account**.
The initial account is System Administrator. Use the **Development account** selector
to switch between administrators, department heads, and employees.
Allow backend initialization to finish before signing in on the first run; the
backend logs show its progress.

`--legacy-peer-deps` is needed because the OpenAPI generator declares a TypeScript 5
peer dependency while this project uses TypeScript 6. Keep existing `.env` and
`.env.*.local` files when repeating setup.

### Run with Keycloak login

Use this mode to review the real login, session refresh, and logout flow. Stop any
running frontend and development containers first using the commands below. In the
root `.env`, keep `SPRING_PROFILES_ACTIVE=dev` and the initialization switches enabled.

From the repository root:

```sh
docker compose -f compose.dev.yml up -d --build --wait backend
```

Then start the frontend:

```sh
cd frontend
cp -n .env.keycloak.example .env.keycloak.local
npm ci --legacy-peer-deps
npm run dev:keycloak -- --host localhost --port 5173 --strictPort
```

Open **http://localhost:5173** and sign in with a demo account. The default password
is **`change_me`**, configured by `KEYCLOAK_DEV_USER_PASSWORD` in `.env`.
Use `localhost:5173`: the imported Keycloak client registers that exact origin.
The development account selector is available only in stub mode; use sign-out/sign-in
when changing accounts in Keycloak mode.

| Account | Role | Department |
| --- | --- | --- |
| `admin@spt.local` | System administrator | Administration |
| `operations.head@spt.local` | Department head | Operations |
| `alice.operations@spt.local` | Employee | Operations |
| `bob.operations@spt.local` | Employee | Operations |
| `logistics.head@spt.local` | Department head | Logistics |
| `carol.logistics@spt.local` | Employee | Logistics |

Both modes have independent application database volumes. Switching modes preserves
their data and keeps the different identity bindings separate. The default credentials
and seeded accounts are for local development.

### Explore the application

1. As administrator, open Departments, Employees, and Contracts to inspect the seeded
   organization. Open an employee to see their roles, contracts, and assignments.
2. Open Shift planning, create a draft, publish it, and assign an eligible employee.
   Staffing updates after assignments and cancellations.
3. Switch to that employee to view My schedule, decline a future assignment, and
   read notifications. Switch to a department head to review department-scoped access.
4. Use My profile to change the interface language. Administrators can also inspect
   backend records, manage custom roles, and browse audit history.

### Stop, restart, and inspect

Stop the frontend with **Ctrl+C** in its terminal. Stop the development containers:

```sh
docker compose -f compose.dev.yml -f compose.dev-stub.yml down
```

This preserves the databases for both modes. Restart with the matching startup
command. To inspect service status and backend logs:

```sh
docker compose -f compose.dev.yml -f compose.dev-stub.yml ps --all
docker compose -f compose.dev.yml -f compose.dev-stub.yml logs -f backend
```

## Stack and structure

| Area | Technologies |
| --- | --- |
| Frontend | React 19, TypeScript, Vite, TanStack Query, React Hook Form, Zod, i18next |
| Backend | Java 21, Spring Boot 4, Spring Security, Spring Data JPA, Maven |
| Persistence | PostgreSQL 17, Flyway migrations |
| Identity | Keycloak, OpenID Connect, Authorization Code with PKCE |
| Deployment | Docker Compose, Caddy HTTPS/reverse proxy |
| Testing | Node test runner, JUnit, Mockito, PostgreSQL Testcontainers |

```text
backend/       REST API, business rules, authorization, migrations, and tests
frontend/      React application, shared UI, localization, and frontend tests
infra/         Development and production Keycloak configurations
scripts/       Deployment verification
```

The frontend separates application setup, route pages, feature code, and shared
infrastructure. Backend code is grouped by domain. Identity-provider adapters resolve
identities; application roles and permissions are maintained by the backend. Queries
are isolated by session and access scope, and mutations refresh affected views.
Notifications and audit entries are recorded from business events after commit.

## Development and verification

From `frontend/`:

```sh
npm test
npm run lint
npm run build
```

From `backend/`, with Java 21 and Docker available:

```sh
./mvnw clean verify
```

See [the development guide](DEVELOPMENT.md#testing) for integration tests and the
current test-suite status.

When a development backend is running:

- REST API: **http://localhost:8080/api**
- Swagger UI: **http://localhost:8080/swagger-ui.html**
- Keycloak, when enabled: **http://localhost:8081**

The backend port serves the API. Use port **5173** to review the application UI.

## Further documentation

- [Development guide](DEVELOPMENT.md): profiles, environment settings, API access, and troubleshooting.
- [Frontend guide](frontend/README.md): code organization, API integration, and localization.
- [Production deployment](PRODUCTION.md): HTTPS deployment, administrator bootstrap, and verification.
