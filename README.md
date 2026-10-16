# Shift Planning Tool

A web application for managing departments, employees, contracts, shifts, and workforce assignments.

The React frontend implements management and employee workflows against the backend API.

## Features

The backend currently supports:

* user and department management;
* employment contracts;
* shift types and shift planning;
* shift assignments;
* role- and permission-based authorization;
* authentication through Keycloak;
* a development authentication stub;
* automatic initialization of required and development data;
* database migrations with Flyway;
* OpenAPI documentation with Swagger UI.

## Technology Stack

### Backend

* Java 21
* Spring Boot 4
* Spring Web MVC
* Spring Data JPA
* Spring Security
* PostgreSQL
* Flyway
* Keycloak
* springdoc-openapi
* Maven

### Infrastructure

* Docker
* Docker Compose

### Frontend

The frontend uses React, TypeScript, and Vite, with management screens, a personal
workspace, a live overview, and English/German localization. See
[frontend/README.md](frontend/README.md) for usage and structure.

## Project Structure

```text
.
├── backend/               Spring Boot backend
├── frontend/              Frontend application
├── infra/                 Infrastructure configuration
├── compose.dev.yml        Local development services
├── compose.prod.yml       Production images, HTTPS hosting, and private services
├── PRODUCTION.md          Deployment, administrator bootstrap, and verification
├── DEVELOPMENT.md         Detailed development instructions
└── README.md
```

The exact structure may change as frontend development progresses.

## Requirements

For local development, install:

* Java 21 (only when running the backend outside Docker);
* Docker and Docker Compose;
* Git.

The Maven Wrapper included in the backend directory can be used instead of installing Maven globally.

## Getting Started

Clone the repository:

```bash
git clone https://github.com/xretsam/shift-planning-tool
cd shift-planning-tool
```

Create the local environment file:

```bash
cp .env.example .env
```

Review the values in `.env`, especially database and Keycloak settings.

Build and start the backend with PostgreSQL and Keycloak:

```bash
docker compose -f compose.dev.yml up -d --build
```

The backend image builds with Java 21 and runs as a non-root user. A local Java
installation is only needed when running the backend outside Docker.

To run Java locally, see [DEVELOPMENT.md](DEVELOPMENT.md).

The application should become available at:

```text
http://localhost:8080
```

For complete setup instructions, development profiles, Keycloak configuration, test users, and troubleshooting, see [DEVELOPMENT.md](DEVELOPMENT.md).

## Application Profiles

The main development profiles are:

* `dev` — local development with Keycloak;
* `dev-stub-idp` — local development with a stub identity provider.

Example:

```bash
cd backend
SPRING_PROFILES_ACTIVE=dev ./mvnw spring-boot:run
```

The profiles activate smaller configuration profiles for local infrastructure, development data, identity-provider integration, and OpenAPI documentation.

## API Documentation

When the OpenAPI profile is enabled, Swagger UI is available at:

```text
http://localhost:8080/swagger-ui.html
```

The generated OpenAPI specification is available at:

```text
http://localhost:8080/v3/api-docs/spt-api
```

Protected endpoints require a valid Bearer access token.

User responses include effective application `permissions` and
`maxAssignableRoleLevel` for frontend access controls. Contract lists enforce
department access in the database query before pagination. Scheduling dates and
start times use UTC; shift and assignment start/end timestamps include explicit
UTC offsets. See [frontend/README.md](frontend/README.md#backend-integration-contract)
for request, response, and formatting conventions.

## Authentication

The backend supports two authentication modes.

### Keycloak

The `dev` profile authenticates requests using JWT access tokens issued by the local Keycloak instance.

### Development Stub

The `dev-stub-idp` profile provides a simplified authentication mechanism for local development without Keycloak.

The stub identity provider must not be enabled in production environments.

## Database Initialization

The application initializes required system data through ordered, idempotent initialization tasks.

Depending on the active profiles, initialization may include:

* system roles and permissions;
* default departments and shift types;
* the initial system administrator;
* development users, contracts, shifts, and assignments;
* corresponding Keycloak identity accounts.

Flyway is responsible for database schema migrations.

## Production

Use the separate production stack and environment template. It serves the compiled
frontend over HTTPS, routes API/authentication requests on the same origin, and keeps
databases and identity administration private. See [PRODUCTION.md](PRODUCTION.md)
for required values, first-administrator setup, and deployment checks.

## Documentation

* [DEVELOPMENT.md](DEVELOPMENT.md) — detailed local setup and development workflow.
* [PRODUCTION.md](PRODUCTION.md) — production deployment and local verification of production images.
* [FRONTEND_PLAN.md](FRONTEND_PLAN.md) — planned frontend features and implementation order for the initial scope.
* [frontend/README.md](frontend/README.md) — frontend UI foundation, shared components, and local development.
* [FUTURE_EXTENSIONS.md](FUTURE_EXTENSIONS.md) — possible extensions outside the initial project scope.
* Swagger UI — interactive REST API documentation when the backend is running.
