# System Architecture

This document describes the architecture currently present in the repository. Deployment values and request flows are based on the application and Compose configuration; where the implementation differs from an intended flow, the difference is called out.

## System context

The application is a browser-based file-sharing service. The React client calls an Express API through Nginx. The API stores metadata and account data in PostgreSQL. Uploaded bytes are intended to use a persistent Docker volume, but the current Compose mount path does not match the backend's upload path, so uploaded files are not persisted by that volume as configured.

```mermaid
flowchart LR
    Browser[Browser]
    Edge[Nginx reverse proxy\nTLS listener :8443]
    UI[React / Vite frontend\n:5173]
    API[Express backend\n:8081]
    DB[(PostgreSQL)]
    Files[Backend writes to /app/uploads]
    UploadVolume[(Compose uploaded_files volume\nmounted at /app/authentication/uploads)]
    Vault[HashiCorp Vault]
    Prometheus[Prometheus]
    Grafana[Grafana]
    Exporters[cAdvisor and Node Exporter]
    Status[Status page]
    Google[Google OAuth]
    Mail[SMTP email provider]

    Browser -->|HTTPS, host port 5400| Edge
    Browser -->|HTTP, host port 5402| Status
    Edge -->|HTTP| UI
    Edge -->|HTTPS /api| API
    Edge -->|HTTPS /health| API
    API --> DB
    API -->|writes file bytes| Files
    UploadVolume -. does not cover current upload path .-> Files
    API -->|AppRole and KV v2 over verified TLS| Vault
    API <--> Google
    API --> Mail
    Prometheus -->|scrapes| Exporters
    Grafana -->|queries| Prometheus
```

**Transport detail:** The Nginx image copies `nginx/conf/waf.conf.template` into the image's Nginx template directory. Nginx accepts client HTTPS using `/etc/nginx/certs/server.crt` and proxies frontend requests to Vite over HTTP. Both `/api/` and `/health/` use HTTPS to reach the backend. Nginx verifies the backend certificate using the mounted certificate and the expected name `backend`. The backend listens on port 8081 using HTTPS. `nginx/conf/nginx.conf` is not the configuration copied by the current Nginx Dockerfile.

## Runtime components

| Component | Responsibility | Repository location |
|---|---|---|
| Frontend | React and TypeScript user interface, routes, forms, and API calls | `src/`, root `package.json` |
| Backend API | Express routes, authentication, authorization, uploads, sharing, and API-key access | `src/backend/` |
| PostgreSQL | Users, file metadata, shares, OAuth identities, API keys, and email-verification tokens | Sequelize models and migrations under `src/backend/` |
| Upload path | Multer writes uploaded bytes here; current Compose volume is mounted elsewhere | `/app/uploads` in the backend container; controller path from `src/backend/controllers/fileController.js` |
| Declared upload volume | Intended to persist uploaded bytes, but its current target does not cover the upload path | Compose volume `uploaded_files` is mounted at `/app/authentication/uploads` |
| Vault | Stores backend runtime secrets and authenticates the backend through AppRole | `vault/`, `scripts/init-vault.sh`, and `docker-compose.yml` |
| Nginx | HTTPS entry point, WAF, and reverse proxy routing | `nginx/conf/waf.conf.template`, copied by `nginx/Dockerfile` |
| Monitoring | Prometheus scrapes cAdvisor and Node Exporter; Grafana queries Prometheus | `docker-compose.yml`, `monitoring/`, `docs/monitoring.md` |
| Status service | Separate status page/API container exposed on host port 5402 | `status/`, `docker-compose.yml` |

The frontend is built from `src/frontend/` and served by the `frontend` Compose service on port 5173. Nginx publishes container port 8443 as host port 5400 and its HTTP listener on container port 8080 as host port 5401. PostgreSQL is published on host port 5432. The status service is published on host port 5402. Prometheus and Grafana bind to host loopback ports 9090 and 3000. The backend and Vault have no published host ports; they are reached over Compose networks. Vault is on the internal `vault_network`; the backend joins both `secure_network` and `vault_network`.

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
- `server.js` runs database migrations before starting the HTTPS listener with the backend certificate and private key.

## Authentication and access flows

### Password authentication

1. The browser posts credentials to `/api/auth/login`.
2. The backend validates the account and password and checks email verification.
3. For an account without TOTP, the backend issues an HttpOnly JWT cookie.
4. For a TOTP-enabled account, the backend creates an MFA challenge that expires after five minutes and returns it in the login response. The frontend submits the challenge with the six-digit code; the backend validates the challenge ID and then issues the session JWT cookie.

For password login, the backend returns the short-lived challenge in JSON and the frontend passes it to the TOTP page, which submits it with the six-digit code. For Google login, the callback sets the challenge in an HttpOnly cookie and redirects to the TOTP page; the page submits the code without a body challenge, and the backend reads the cookie. The TOTP endpoint accepts either form of challenge.

The challenge expires after five minutes and is separate from the authenticated session JWT. The session JWT expiration is controlled by `JWT_EXPIRATION_TIME` for password login and Google OAuth; after TOTP verification it uses that setting or defaults to two hours. The password-login and post-TOTP JWT cookies have a five-hour cookie lifetime, while the Google OAuth cookie is a session cookie. The JWT's own expiration can end authentication before its cookie lifetime.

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
4. The backend stores metadata and the owner in PostgreSQL; the file bytes are written under `/app/uploads`. The declared `uploaded_files` volume is mounted at `/app/authentication/uploads`, so it currently does not persist these bytes.
5. Download handlers authorize access before streaming the stored content.

The backend limit is 512 MiB. The Nginx request body limit is configured as `512M` as well. The backend writes to `/app/uploads`, but Compose mounts `uploaded_files` at `/app/authentication/uploads`; therefore the configured volume does not currently persist the files written by the upload handler. Database backups alone do not contain uploaded bytes. Resolve the mount-path mismatch before relying on the volume for persistence or backups. See [`DISASTER_RECOVERY.md`](DISASTER_RECOVERY.md).

Optional file expiration is enforced in listing, retrieval, sharing, and download access paths. At startup the backend makes an initial cleanup attempt, then runs expired-file cleanup hourly; cleanup removes expired file bytes and associated database records when it can safely resolve the stored path.

## Data model

The main tables are defined by Sequelize migrations. The relationships below describe the foreign keys and ownership model:

```mermaid
erDiagram
    Users o|--o{ Files : owns
    Users o|--o{ Shared : receives
    Files o|--o{ Shared : shared_as
    Users ||--o{ Api_keys : owns
    Users o|--o| Oauth_accounts : links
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
        datetime expires_at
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

`Files.owner_id` and `Shared.file_id`/`recipient_user_id` are nullable foreign keys in the migrations; each file/share can therefore lack its related owner, file, or recipient at the database level, although normal application flows populate those values. Each API key and email-verification token must reference exactly one user, and a user may have many of either. `Oauth_accounts.user_id` is nullable and unique, so an OAuth row can be unlinked and a user can have at most one linked OAuth row. A share does not change file ownership.

## Deployment and operations

Docker Compose places application-facing services on the `secure_network` bridge network and isolates Vault on the internal `vault_network`; the backend joins both so it can serve requests and retrieve secrets. PostgreSQL, Vault, Grafana, and Prometheus data use separate named volumes. Although Compose declares an `uploaded_files` volume, its mount path currently does not match the backend upload path, so it does not persist uploaded bytes. The backend startup sequence retrieves secrets from Vault, connects to PostgreSQL, applies pending migrations, then starts Express over HTTPS. `/health/live` reports process liveness; `/health/ready` checks database connectivity. Prometheus and Grafana configuration is described in [`monitoring.md`](monitoring.md).

The Nginx HTTP listener on container port 8080 redirects to `https://$host:5401`, while Compose maps host port 5401 to that plain HTTP listener and maps the HTTPS listener to host port 5400. The redirect therefore sends clients to HTTPS on a port that is serving HTTP, so TLS negotiation fails. Use `https://localhost:5400` directly; correct the redirect target if HTTP access should redirect successfully.

## Configuration and secrets

Runtime configuration is supplied through environment variables and Compose. Use `.env.example` as the variable reference, create a local `.env` for development, and keep real credentials out of Git. Important settings include PostgreSQL credentials, JWT and MFA secrets, TOTP encryption key, Google OAuth credentials, SMTP credentials, and `APP_BASE_URL`.

Do not copy secret values into this document. Rotate credentials if they have been committed or exposed; removing a file in a later commit does not remove values from Git history.

## Related documentation

- [`public-api.md`](public-api.md) — API-key endpoint contract and examples.
- [`monitoring.md`](monitoring.md) — metrics, dashboards, and monitoring services.
- [`DISASTER_RECOVERY.md`](DISASTER_RECOVERY.md) — recovery and backup procedures.
- [`privacy-policy.md`](privacy-policy.md) and [`terms-of-service.md`](terms-of-service.md) — user-facing policy documents.
