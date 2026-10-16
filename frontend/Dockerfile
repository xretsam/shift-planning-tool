FROM node:22-alpine AS build
WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci --legacy-peer-deps
COPY . .
# Only public browser settings enter this image. Local .env files are excluded.
ARG KEYCLOAK_REALM=shift-planning
ARG KEYCLOAK_FRONTEND_CLIENT_ID=spt-frontend
ENV VITE_AUTH_MODE=keycloak \
    VITE_API_URL="" \
    VITE_KEYCLOAK_URL=/auth \
    VITE_KEYCLOAK_REALM=${KEYCLOAK_REALM} \
    VITE_KEYCLOAK_CLIENT_ID=${KEYCLOAK_FRONTEND_CLIENT_ID}
RUN npm run build

FROM caddy:2-alpine
COPY deploy/Caddyfile /etc/caddy/Caddyfile
COPY --from=build /app/dist /srv
HEALTHCHECK --interval=15s --timeout=3s --start-period=10s --retries=3 \
    CMD wget -q --spider http://127.0.0.1:8080/healthz || exit 1
