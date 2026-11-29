# System Architecture

This document describes the architecture currently present in the repository. Deployment values and request flows are based on the application and Compose configuration; where the implementation differs from an intended flow, the difference is called out.

## System context

The application is a browser-based file-sharing service. The React client calls an Express API through Nginx. The API stores metadata and account data in PostgreSQL and stores uploaded file contents in a persistent Docker volume.

```mermaid
flowchart LR
    Browser[Browser]
    Edge[Nginx reverse proxy\nTLS listener :443]
    UI[React / Vite frontend\n:5173]
    API[Express backend\n:8081]
    DB[(PostgreSQL)]
    Files[(uploaded_files volume)]
    Google[Google OAuth]
    Mail[SMTP email provider]

    Browser -->|HTTPS, host port 5400| Edge
    Edge -->|HTTP| UI
    Edge -->|HTTP /api and /health| API
    API --> DB
    API --> Files
    API <--> Google
    API --> Mail
```

**Transport detail:** Nginx accepts HTTPS using the certificate configured at `/etc/nginx/certs/server.crt`. The current proxy directives use `http://` for both the frontend and backend upstreams. The Express server uses `app.listen`, so the Nginx-to-backend hop is HTTP in the current configuration.

## Runtime components

| Component | Responsibility | Repository location |
|---|---|---|
| Frontend | React and TypeScript user interface, routes, forms, and API calls | `src/`, root `package.json` |
| Backend API | Express routes, authentication, authorization, uploads, sharing, and API-key access | `src/backend/authentication/` |
| PostgreSQL | Users, file metadata, shares, OAuth identities, API keys, and email-verification tokens | Sequelize models and migrations under `src/backend/authentication/` |
| File volume | Uploaded file contents, stored separately from database metadata | `/app/authentication/uploads` in the backend container; Compose volume `uploaded_files` |
| Nginx | HTTPS entry point and reverse proxy routing | `nginx/conf/nginx.conf` |
| Monitoring | Prometheus, Grafana, cAdvisor, and Node Exporter | `docker-compose.yml`, `monitoring/`, `docs/monitoring.md` |
| Status service | Separate status page/API container | `status/` |

The frontend is built from the repository root and served through the `frontend` Compose service on port 5173. Nginx publishes container port 443 as host port 5400. The backend listens on port 8081 by default and is reachable on the Compose network. PostgreSQL is published on host port 5432 in the current Compose file.

## Request routing

The Express app mounts these route groups:

| Prefix | Purpose |
|---|---|
| `/health` | Liveness and database-readiness endpoints |
| `/api/auth` | Account authentication, profile, file, sharing, and TOTP operations |
| `/api/v1` | API-key authenticated public file API |
| `/api` | Additional API routes |

Nginx forwards `/api/` and `/health/` to the backend and other paths to the frontend. The public API contract is documented separately in [`public-api.md`](public-api.md).

## Backend organization

The backend follows an Express layered structure:

- `routes/` maps HTTP methods and paths to middleware and controllers.
- `middlewares/` handles JWT/API-key authentication, rate limits, upload parsing, and request validation.
- `controllers/` implements endpoint behavior and response shaping.
- `services/` contains reusable operations such as file access, OAuth verification, TOTP, and notifications.
- `models/` defines Sequelize models; `migrations/` evolves the PostgreSQL schema.
- `server.js` runs database migrations before starting the HTTP listener.

## Authentication and access flows

### Password authentication

1. The browser posts credentials to `/api/auth/login`.
2. The backend validates the account and password and checks email verification.
3. For an account without TOTP, the backend issues an HttpOnly JWT cookie.
4. For a TOTP-enabled account, the backend creates a short-lived MFA challenge and sets it in an HttpOnly cookie. The TOTP endpoint accepts the challenge from that cookie, validates the one-time challenge ID, verifies the code, and then issues the JWT cookie.

The current frontend login handler checks for a `challenge` field in the JSON response before navigating to the TOTP page, while the password-login controller returns `TOTP_ENABLED` and sets the challenge only as a cookie. The TOTP page also expects challenge state for non-Google flows. This frontend/backend handoff is a known implementation mismatch; the flow should not be read as fully working from the backend behavior alone.

### Google OAuth

The backend creates an OAuth state value, stores it in a short-lived HttpOnly cookie, and redirects to Google. The callback checks the returned state before processing the identity. Linked accounts are authenticated; unlinked existing email accounts are not automatically linked. If TOTP is enabled, a challenge cookie is set and the browser is redirected to the TOTP page.

### API keys

The `/api/v1` routes authenticate with an API key. The API-key middleware resolves the key to its owner; file queries are scoped to that owner. API key hashes are stored in the database, and the raw key is provided to the user at creation time. See [`public-api.md`](public-api.md) for endpoint details.

### File and share authorization

File metadata and operations are owner-scoped in the file controllers. Shared-file access is handled through the shared-file access service and share routes; shares carry a recipient, permission, and expiry. The share listing endpoints and download authorization are implemented separately from API-key access.

## File upload and storage lifecycle

1. An authenticated user or API-key owner submits one multipart file using the `file` field.
2. Multer writes it to the backend upload directory under a generated storage name. The original filename is retained as display metadata.
3. The backend enforces the size and MIME-type allowlist, verifies detected file signatures for non-text content, and validates UTF-8 for plain text.
4. The backend stores metadata and the owner in PostgreSQL; the file bytes remain on disk in the uploads volume.
5. Download handlers authorize access before streaming the stored content.

The backend limit is 512 MiB. The Nginx request body limit is configured as `512M` as well. Database backups alone do not contain uploaded bytes; the upload volume must also be included in backup and restore procedures. See [`../DISASTER_RECOVERY.md`](../DISASTER_RECOVERY.md).

## Data model

The main tables are defined by Sequelize migrations. The relationships below describe the foreign keys and ownership model; some Sequelize model associations are not declared in code.

```mermaid
erDiagram
    Users ||--o{ Files : owns
    Users ||--o{ Shared : receives
    Files ||--o{ Shared : shared_as
    Users ||--o{ Api_keys : owns
    Users ||--o{ Oauth_accounts : links
    Users ||--o{ Email_verification_tokens : verifies

    Users {
        integer id PK
        string username
        string email UK
        string password
        string picture_url
        boolean email_verified
        boolean totp_enabled
        string totp_secret_encrypted
        boolean email_notification
        string mfa_challenge_jti
        datetime createdAt
    }
    Files {
        integer id PK
        integer owner_id FK
        string filename
        string mime_type
        string storage_path
        integer size_bytes
        datetime createdAt
    }
    Shared {
        integer id PK
        integer file_id FK
        integer recipient_user_id FK
        string permission
        datetime expires_at
        datetime createdAt
    }
    Api_keys {
        integer id PK
        integer user_id FK
        string name
        string key_hash UK
        datetime last_used_at
        datetime revoked_at
        datetime createdAt
    }
    Oauth_accounts {
        integer id PK
        integer user_id FK
        string provider
        string provider_user_id
        string[] granted_scopes
        datetime createdAt
    }
    Email_verification_tokens {
        integer id PK
        integer user_id FK
        string token_hash UK
        datetime expires_at
        datetime createdAt
    }
```

`Files.owner_id` and `Shared.file_id`/`recipient_user_id` connect files and shares. A share does not change file ownership. API keys and OAuth identities belong to a local user. Email verification tokens belong to the account being verified.

## Deployment and operations

Docker Compose places the application services on the `secure_network` bridge network. PostgreSQL data and uploaded files are persisted separately. The backend startup sequence applies pending migrations, then starts Express. `/health/live` reports process liveness; `/health/ready` checks database connectivity. Prometheus and Grafana configuration is described in [`monitoring.md`](monitoring.md).

The HTTPS certificate is generated by the Nginx image for the configured localhost deployment. The HTTP listener currently redirects to host port 5401, while Compose publishes HTTPS as host port 5400 and does not publish port 80; account for this when changing deployment ports or publishing HTTP.

## Configuration and secrets

Runtime configuration is supplied through environment variables and Compose. Use `.env.example` as the variable reference, create a local `.env` for development, and keep real credentials out of Git. Important settings include PostgreSQL credentials, JWT and MFA secrets, TOTP encryption key, Google OAuth credentials, SMTP credentials, and `APP_BASE_URL`.

Do not copy secret values into this document. Rotate credentials if they have been committed or exposed; removing a file in a later commit does not remove values from Git history.

## Related documentation

- [`public-api.md`](public-api.md) — API-key endpoint contract and examples.
- [`monitoring.md`](monitoring.md) — metrics, dashboards, and monitoring services.
- [`DISASTER_RECOVERY.md`](DISASTER_RECOVERY.md) — recovery and backup procedures.
- [`privacy-policy.md`](privacy-policy.md) and [`terms-of-service.md`](terms-of-service.md) — user-facing policy documents.
