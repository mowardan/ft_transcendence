*This project has been created as part of the 42 curriculum by mowardan, mfahmi, hounejja, zael-mou.*

# Secure File Sharing

## Description

**Secure File Sharing** is a containerized multi-user web application designed for uploading, managing, and securely sharing files with controlled access and expiration dates. Built as part of the `ft_transcendence` curriculum, it combines a responsive React + TypeScript single-page application with an Express + PostgreSQL backend, an Nginx/ModSecurity WAF reverse proxy over HTTPS, a Vault AppRole integration, and a public API.

### Key Features
* **User Authentication & Account Security:** Email/password registration and login, email verification, password reset flow, Google OAuth 2.0 integration, and TOTP-based Two-Factor Authentication (2FA).
* **File Management & Storage Quota:** Upload, list, rename, preview, download, and delete files, with a backend-enforced per-user quota of `512 MiB`.
* **Controlled File Sharing:** Share uploaded files with other registered users by email with view-only permissions, expiration timestamps, and separate *Shared with me* / *Shared by me* management views.
* **Public API & API Keys:** Generate and revoke user-scoped API keys in Settings and inspect the interactive `/api-docs` documentation page.
* **Internationalization & RTL Support:** English, French, and Arabic translations, including legal and public API pages, with RTL layout support for Arabic.
* **Compliance & Operations:** Privacy Policy and Terms of Service pages, containerized deployment with Docker Compose, and health/architecture documentation under [`docs/`](docs/).

## Instructions

### Prerequisites
* **Docker Engine** and the **Docker Compose plugin** (`docker compose`)
* **GNU Make**
* **OpenSSL** (needed when generating, inspecting, or renewing the local TLS certificates)
* **Node.js 20.19+ or 22.12+** and **npm** (only for frontend development/building outside Docker; required by the locked Vite version)

### Environment, certificates, and secrets setup

Complete these steps before the first full startup. The files in `certs/` and `runtime-secrets/` contain private material and must not be committed to Git.

1. **Create the root environment file.**

   ```bash
   cp .env.example .env
   ```

   Fill in the configuration required by the Compose services, using `.env.example` as the variable reference. Keep credentials out of source code; use the designated file-backed secrets and Vault seed file for the values consumed through those mechanisms.

2. **Prepare the TLS certificates under `./certs/`.** The running services expect these files:

   | File | Purpose |
   | :--- | :--- |
   | `server.crt`, `server.key` | Certificate and private key presented by Nginx to the browser/client. |
   | `backend.crt`, `backend.key` | Backend HTTPS certificate and private key; Nginx verifies this certificate when proxying to `backend`. |
   | `vault-server.crt`, `vault.key` | Vault server certificate and private key. |
   | `vault-ca.crt` | CA certificate used by services/clients to verify the Vault server certificate. |

   The certificate identities must match the names used by the services: the public Nginx certificate must cover the hostname used by the browser (for local use, `localhost`); the backend certificate must include `backend` in its Subject Alternative Name (SAN); and the Vault certificate must include `vault` in its SAN. The CA certificate must be the CA that issued `vault-server.crt`.

   The local certificate directory may also contain `vault-ca.key`, `vault-ca.srl`, `vault.csr`, and `vault.ext`. These are supporting CA/signing files used when issuing or renewing the Vault certificate; they are not the runtime certificate/key files listed above. **Protect `vault-ca.key` especially carefully:** it is the CA private key and should not be mounted into application containers or shared with the team unnecessarily.

   Restrict private-key permissions and keep private keys out of Git:

   ```bash
   chmod 600 certs/server.key certs/backend.key certs/vault.key
   # Protect the CA signing key too, when it exists locally:
   if [ -f certs/vault-ca.key ]; then chmod 600 certs/vault-ca.key; fi
   ```

   Ensure the browser/host trusts the issuer of `server.crt`; for a locally self-signed certificate or private CA, the appropriate certificate/CA may need to be added to the local trust store. Use certificates generated for this project/environment. Do not substitute a certificate with a mismatched hostname or disable TLS verification to work around a certificate error.

3. **Create the runtime-secrets directory and the file-backed passwords.**

   ```bash
   mkdir -p runtime-secrets
   chmod 700 runtime-secrets
   umask 077

   read -rsp "PostgreSQL password (must match POSTGRES_PASSWORD in .env): " DB_PASS
   printf '\n'
   printf '%s' "$DB_PASS" > runtime-secrets/db_pass
   unset DB_PASS

   read -rsp "Grafana password configured for the Grafana service: " GRAFANA_PASS
   printf '\n'
   printf '%s' "$GRAFANA_PASS" > runtime-secrets/grafana_password
   unset GRAFANA_PASS

   chmod 600 runtime-secrets/db_pass runtime-secrets/grafana_password
   ```

   `runtime-secrets/db_pass` must contain the same PostgreSQL password configured for the database service. `runtime-secrets/grafana_password` must contain the password expected by the Grafana service's Compose secret/configuration. The files must contain the password only, without an extra newline.

4. **Create the Vault seed file.**

   ```bash
   umask 077
   nano runtime-secrets/vault-seed.env
   chmod 600 runtime-secrets/vault-seed.env
   ```

   The provisioning script reads this file as shell-style environment assignments. Use the variable names expected by the script, quote values, and do not put spaces around `=`. The secret values configured for this project include:

   ```bash
   POSTGRES_PASSWORD='replace-with-the-same-database-password'
   JWT_SECRET_KEY='replace-with-a-strong-random-secret'
   PASSWORD_RESET_KEY='replace-with-a-strong-random-secret'
   SMTP_APP_PASSWORD='replace-with-your-SMTP-app-password'
   TOTP_ENCRYPTION_KEY='replace-with-a-strong-encryption-key'
   MFA_CHALLENGE_SECRET='replace-with-a-strong-random-secret'
   GOOGLE_CLIENT_SECRET='replace-with-your-Google-OAuth-client-secret'
   ```

   Replace every example value with the real value for the environment. The `POSTGRES_PASSWORD` value must match `runtime-secrets/db_pass` and the PostgreSQL service configuration. The Vault database entry must also provide every connection field required by the backend (`username`, `password`, `database`, `host`, `port`, and `dialect`); check that the provisioning script populates all of them. The host used by the backend in Compose is normally the PostgreSQL service name, not `localhost`.

5. **Understand the Vault initialization and recovery files before starting.**

   On a genuinely new Vault storage volume, the initialization step creates the Vault cluster and produces `runtime-secrets/vault-init.json`. In this project the initialization result contains the Shamir unseal shares and the initial administrative/root token. Protect this file (`chmod 600 runtime-secrets/vault-init.json`), store an offline recovery copy securely, and never commit it. The backend does **not** use the root token: it authenticates with its AppRole credentials, which the provisioning workflow creates under `runtime-secrets/` and supplies to the backend as Docker Compose secrets.

   **Vault's persistent storage is the source of truth for whether Vault is initialized—not the presence of `vault-init.json`.** The JSON file is a record of recovery material created during initialization; it does not initialize Vault by itself. You can inspect the state from the project directory with:

   ```bash
   docker compose exec vault sh -c 'VAULT_ADDR=https://127.0.0.1:8200 VAULT_SKIP_VERIFY=true vault status'
   ```

   This status command is an administrative check from inside the Vault container; it does not disable TLS verification for the backend application.

   - If `vault status` reports `Initialized: false` and there is no previous Vault data, this is a first-time initialization. The bootstrap workflow can initialize the new storage and create the recovery JSON file.
   - If `Initialized: true`, do not run `vault operator init` again. Reuse the existing Vault data. If Vault is unsealed, provisioning requires a valid administrative token. If it is sealed, the original unseal shares are required (the configured threshold for this project is 3 of 5).
   - If `vault-init.json` exists but `vault status` reports `Initialized: false`, **stop and investigate before running the bootstrap script**. This usually indicates that the JSON belongs to a different/older Vault storage volume, the Compose project is using a newly created volume, or the script is checking a different Vault endpoint. Confirm the Compose project, Vault service, `VAULT_ADDR`, and mounted `vault_data` volume. Do not delete the volume or initialize again just to make the status match; the existing JSON cannot make a different empty Vault storage use the old cluster's keys.
   - If Vault reports `Initialized: true` but the JSON file is missing, that does not mean Vault is uninitialized. If the server is sealed, recover the original unseal shares from the secure backup. If the server is unsealed, use an available valid administrative token to provision it. If the root token was lost but the original unseal shares remain available, Vault's `operator generate-root` quorum procedure can be used to generate a replacement administrative token. If the Vault is sealed and the required shares are unavailable, normal unsealing is not possible.

   Keep the unseal shares and administrative token separate from the backend AppRole credentials. Never place recovery shares or a root token in the frontend, backend image, Git repository, or ordinary application environment file.

### Build and run the full application (Docker)

The backend, frontend, Nginx/WAF, and Vault images are built through Docker Compose. To build the images without starting the services:

```bash
docker compose build
```

For the normal project startup, use the root [`Makefile`](Makefile). Its `up` target runs the Vault bootstrap/provisioning workflow and builds/starts the Compose application stack:

```bash
make up      # Bootstrap/provision Vault, build images, and start the application
make ps      # Check running container status and health
make logs    # Follow container logs
make down    # Stop and remove containers while preserving named volumes
make re      # Runs fclean then up; deletes Compose volumes and persisted project data
make fclean  # Remove project containers, local images, networks, and volumes
make backup-schedule    # Install a daily 02:00 full-backup job in the current user's crontab
make backup-unschedule  # Remove this project's scheduled backup job
```

The scheduled job runs `scripts/full_backup.sh` daily at 02:00 using the current user's Docker Compose context. It keeps the seven newest archives and writes its output to `~/.ft_transcendence_backup.log`. The schedule requires the host's cron service, Docker, and the monitoring data directories used by the full-backup script to be available. Backups contain sensitive project data; protect the local backup directories and copy archives off-host for disaster recovery.

After startup, check that the required services are running and healthy before testing the application. The application is served over HTTPS through the Nginx reverse proxy at:

```text
https://localhost:5400
```

**Important data warning:** `make down` preserves named volumes, including the Vault storage. `make fclean` removes Compose volumes, including PostgreSQL, uploaded files, and Vault data. Use `make fclean` only when you intentionally want to erase the persisted project state. Removing the Vault volume creates a new, empty Vault storage; it is not a way to recover an existing Vault whose unseal material has been lost.

### Run Frontend Locally (Standalone Development)

```bash
cd src/frontend
npm install
npm run dev      # Start Vite dev server on port 5173
npm run lint     # Run ESLint checks
npm run build    # Type-check (tsc -b) and build production bundle
```

---

## Team Information

| 42 login | Assigned role(s) | Responsibilities |
| :--- | :--- | :--- |
| mowardan | Frontend Developer | Develops the React/TypeScript frontend and its user-facing application flows, pages, and components; connects the interface to backend APIs. |
| mfahmi | Product Owner (PO); Technical Lead / Architect; Backend Developer | Defines and prioritizes the product direction and backlog, validates completed features, and contributes to stakeholder communication; leads technical architecture and integration decisions while implementing backend, database, file-sharing, rate-limiting, Vault, and Nginx/ModSecurity WAF components. |
| hounejja | Project Manager / Scrum Master; Backend Developer | Coordinates team planning and progress, and implements backend authentication flows, Google OAuth 2.0, TOTP 2FA, and the REST public API. |
| zael-mou | DevOps / Infrastructure Engineer; Backend Contributor | Handles Docker Compose infrastructure, monitoring (Grafana/Prometheus), health checks, and contributes backend file-expiration enforcement and cleanup, alongside backup/disaster-recovery work. |

**Role assignment summary:** mfahmi is the Product Owner (PO) and Technical Lead; hounejja is the Project Manager (PM). All four team members are developers, with the implementation areas shown above: mowardan (frontend), mfahmi and hounejja (backend), and zael-mou (infrastructure and selected backend work).

### Role definitions and responsibilities

The activity distinguishes the following role responsibilities:

- **Product Owner (PO):** Defines the product vision, maintains and prioritizes the product backlog, makes feature-priority decisions, validates completed work, and communicates with stakeholders.
- **Project Manager (PM) / Scrum Master:** Facilitates coordination, organizes planning and team meetings, tracks progress and deadlines, supports the removal of blockers, maintains communication, and helps manage risks.
- **Technical Lead / Architect:** Oversees technical decisions and the system architecture, defines architectural direction, guides technology choices, promotes code quality and good engineering practices, and reviews critical technical changes.
- **Developers:** Implement assigned features and modules, participate in code reviews, test their implementations, and document their work.

The README identifies mfahmi as Product Owner, Technical Lead / Architect, and Developer, and hounejja as the project manager/Scrum master and backend developer.

## Project Management

| Topic | Team details |
| :--- | :--- |
| Work organization and task distribution | Backend development was shared between mfahmi and hounejja. mowardan focused on frontend development. zael-mou focused on DevOps/infrastructure, Grafana/monitoring, and health checks, and also contributed a backend file-expiration feature. Team members coordinated integration across these areas. |
| Meetings and coordination | The team held an initial meeting to align on the project. Follow-up meetings/check-ins took place approximately every two weeks, or earlier when a task needed verification, a contribution needed review, or a problem/blocker appeared. These meetings were used to check progress and validate work rather than waiting for a fixed two-week interval when an issue needed attention. |
| Project management tools | GitHub Issues was used to track tasks and work items. |
| Communication channels | Discord and WhatsApp were used for team communication and coordination. |

## Technical Stack

### Architecture Overview

The application uses a layered, containerized architecture. The browser reaches the application through the Nginx reverse proxy, where HTTPS is terminated and ModSecurity/OWASP CRS inspects incoming HTTP requests before Nginx routes them to the frontend or backend.

```mermaid
flowchart TD
    Client[Browser / API Client] -->|HTTPS| Proxy[Nginx + ModSecurity WAF]
    Proxy -->|Frontend routes| Frontend[React + TypeScript]
    Proxy -->|/api and health routes| Backend[Node.js + Express API]
    Backend -->|SQL queries| DB[(PostgreSQL)]
    Backend -->|AppRole login and KV v2 reads over TLS| Vault[HashiCorp Vault]
    Backend -->|File bytes| Files[(Persistent uploaded_files volume)]

    Prometheus[Prometheus] -->|Scrapes metrics| CAdvisor[cAdvisor]
    Prometheus -->|Scrapes metrics| NodeExporter[Node Exporter]
    Grafana[Grafana] -->|Queries metrics| Prometheus
```

#### Main architectural responsibilities

- **Frontend:** Provides the user interface and sends application requests to the backend through relative `/api/...` routes. It is not treated as a security boundary.
- **Nginx and WAF:** Provide the public entry point, HTTPS handling, request inspection through ModSecurity/OWASP CRS, and routing to the frontend and backend services.
- **Backend:** Implements authentication, authorization, rate limiting, file and sharing operations, API-key handling, and the application logic. It retrieves required runtime credentials from Vault through AppRole.
- **PostgreSQL:** Stores relational application records such as users, file metadata, shares, API keys, and verification tokens. mfahmi contributed to the backend database configuration and PostgreSQL/Sequelize integration.
- **File storage:** Stores uploaded file bytes in a persistent Docker volume; PostgreSQL stores the associated metadata and ownership information.
- **Vault:** Stores runtime application secrets in KV v2 and authenticates the backend through an AppRole with a restricted policy.
- **Monitoring:** Prometheus collects configured metrics from cAdvisor and Node Exporter; Grafana queries Prometheus to display dashboards.

#### High-level repository structure

```text
.
├── src/
│   ├── frontend/          # React + TypeScript application
│   ├── backend/           # Express API, models, migrations, controllers, and services
│   └── Dockerfile         # Backend container build
├── nginx/                 # Nginx and ModSecurity/WAF configuration
├── vault/
│   ├── config/            # Vault server configuration
│   └── policies/          # Vault policies used by provisioning
├── scripts/
│   └── init-vault.sh      # Vault initialization/provisioning workflow
├── monitoring/            # Prometheus and monitoring configuration
├── docs/                  # Project and operational documentation
├── certs/                 # Local TLS certificates and private keys (keep private)
├── runtime-secrets/       # Local generated/seed secrets (ignored by Git; keep private)
├── docker-compose.yml     # Container services, networks, volumes, and secrets
├── Makefile               # Common project commands
├── .env.example           # Example environment configuration
└── README.md
```

The tree is a high-level guide to the main areas rather than an exhaustive file listing. Local certificates, private keys, Vault recovery material, seed files, and generated runtime credentials must not be committed to Git.


### Frontend

The React + TypeScript SPA (`src/frontend/`) provides the UI for authentication and 2FA, profile and API key management, file operations and expiring shares, legal/API docs, and English/French/Arabic localization with RTL support.

### 1. Frontend Technical Stack

| Technology | Version / Role | Use in this project |
| :--- | :--- | :--- |
| **React** | `^19.2.8` | Component-based SPA architecture using hooks and Context API. |
| **TypeScript** | `~6.0.2` | Static typing across pages, components, services, and API response models (`src/frontend/src/types/`). |
| **Vite** | `^8.2.2` | Frontend build tool, dev server, and `@tailwindcss/vite` integration. |
| **React Router** | `^7.18.3` | Client-side routing, nested layouts (`Layout` with `Outlet`), and protected/public route handling. |
| **Tailwind CSS** | `^4.3.3` | Utility-first styling, responsive design, and `rtl:` variants for Arabic layout mirroring. |
| **i18next / react-i18next** | `^26.4.2` / `^17.0.13` | Multi-language support (`en`, `fr`, `ar`) with persisted language selection and RTL switching. |
| **Lucide React** | `^1.57.0` | Consistent UI iconography across navigation, file actions, and forms. |

### 2. Implemented Frontend Features

| Feature | Description | Responsible Team Member(s) |
| :--- | :--- | :--- |
| **Authentication & Account Flows** | Login, registration, email verification, forgot/reset password, Google OAuth callback handling, and TOTP 2FA verification/setup/disable modals. | **mowardan** (Frontend UI & API integration); *collaborative with backend auth by hounejja* |
| **Dashboard & Storage Analytics** | User overview displaying file count, storage used vs. `512 MiB` quota visualization, and shared-file summary. | **mowardan** (Individual) |
| **File Management** | Upload with client-side size/type validation and progress indicator, file listing, preview, download, rename, and deletion. | **mowardan** (Frontend); *collaborative with mfahmi and hounejja * |
| **Controlled File Sharing** | Share files by recipient email with expiration timestamps, and manage *Shared with me* / *Shared by me* views with revoke actions. | **mowardan** (collaborative with backend auth by mfahmi) |
| **Profile & Settings** | Profile editing, avatar upload/display, password update, email notification toggle, 2FA management, and one-time Public API Key generation/revocation modal. | **mowardan** (collaborative with backend auth by hounejja) |
| **Internationalization (i18n) & RTL** | Full UI translation in English, French, and Arabic (`en.ts`, `fr.ts`, `ar.ts`), language switcher, and automatic `dir="rtl"` layout mirroring. | **mowardan** (Individual) |
| **Public API Docs & Legal Pages** | Localized `/api-docs` interactive documentation page, Privacy Policy (`/privacy-policy`), and Terms of Service (`/terms-of-service`). | **mowardan** (Individual) |
| **Custom Design System** | Reusable UI primitives (`Button`, `Input`, `Modal`, `FileCard`, `FileUpload`, `ErrorMessage`, `Header`, `Sidebar`, `Layout`, `LanguageSwitcher`). | **mowardan** (Individual) |





### Backend

The backend is a Node.js and Express API in [`src/backend/`](src/backend/). It handles account authentication, email verification and password recovery, Google OAuth, TOTP two-factor authentication, profile settings, file operations, file sharing, API keys, and health checks. The frontend and API are served through Nginx; browser-to-Nginx traffic and Nginx-to-backend traffic use HTTPS in the Compose configuration.

#### Backend Technical Stack

| Technology | Use in this project | Why it fits |
| :--- | :--- | :--- |
| Node.js 20 | Backend runtime in [`src/Dockerfile`](src/Dockerfile) | Runs the JavaScript API and its asynchronous I/O. |
| Express 4 | HTTP API and middleware | Separates route groups, validation/auth middleware, and controllers. |
| PostgreSQL 18 | Persistent user, file metadata, share, and token data | Relational foreign keys and unique constraints fit the ownership and sharing relationships. |
| Sequelize 6 + Umzug | ORM models and startup migrations | Defines the data access layer and applies versioned schema migrations. |
| `bcryptjs`, JWT, Passport, `otplib` | Password hashing, cookie authentication, Google OAuth, and TOTP | Provides the account and second-factor flows used by the application. |
| Multer + `file-type` | Multipart upload handling and content-type verification | Enforces one-file uploads, size limits, MIME allowlists, and signature checks. |
| Nodemailer | Verification, recovery, sharing, and notification emails | Sends account and file-related email messages through the configured SMTP provider. |
| HashiCorp Vault | Backend uses AppRole to retrieve runtime secrets before loading the database and application | Keeps runtime credentials out of application source; the Vault seed and AppRole setup are required. |
| Nginx + ModSecurity CRS | HTTPS reverse proxy and WAF | Routes browser requests and filters incoming HTTP traffic. |

PostgreSQL is used for structured records with explicit ownership and relationships. Uploaded bytes are stored in the persistent `uploaded_files` Docker volume; file metadata and ownership are stored in PostgreSQL.

### Infrastructure, Monitoring, and Operations

The application is orchestrated with Docker Compose. Its infrastructure includes the Nginx reverse proxy and WAF, backend, frontend, PostgreSQL, Vault, monitoring services, and status page.

#### Monitoring Stack

The monitoring stack consists of:
- **Prometheus:** Collects metrics from configured targets.
- **cAdvisor:** Exposes container resource metrics.
- **Node Exporter:** Exposes host-level system metrics.
- **Grafana:** Uses Prometheus as a data source to visualize metrics through dashboards.

Prometheus is configured to scrape itself and the exporters. Grafana is integrated with Prometheus and uses persistent storage so its data can survive container recreation.

## Database Schema

The database schema is created by the Sequelize migrations in [`src/backend/migrations/`](src/backend/migrations/). The diagram below reflects the migration-defined tables and foreign keys. A crow's foot marks the many side; `o|` means zero or one, and `||` means exactly one.

```mermaid
erDiagram
    Users o|--o{ Files : owns
    Users o|--o{ Shared : receives
    Files o|--o{ Shared : shared_as
    Users ||--o{ Api_keys : owns
    Users ||--o{ Email_verification_tokens : has
    Users o|--o| Oauth_accounts : links

    Users {
        integer id PK
        string username
        string email UK
        string password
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

Each `File` can have zero or one owner according to the migration's nullable `owner_id`; each `Shared` row can have zero or one file and zero or one recipient because both foreign-key columns are nullable in that migration. A user can have zero or many files, shares, API keys, and email-verification tokens. The `Api_keys.user_id` and `Email_verification_tokens.user_id` foreign keys are non-unique, so both relationships are one-to-many. The migration makes `Oauth_accounts.user_id` unique, so a user can have at most one linked OAuth account. Deleting a user cascades to their files, shares where they are the recipient, OAuth accounts, email-verification tokens, and API keys; the `Shared.file_id` foreign key has no explicit cascade action.

`Users.email` is unique and limited to 60 characters. A unique `(owner_id, filename)` index prevents duplicate display names for one owner. API keys and email-verification tokens store SHA-256 hashes rather than the raw credentials. `Oauth_accounts.user_id` is unique, and `granted_scopes` is a PostgreSQL text array. The current migration and model allow multiple API keys per user. **Existing database note:** the running database still has the unique `Api_keys_user_id_key` index from the earlier one-key-per-user schema; editing an already-applied migration does not remove that index. A new migration must drop it before an existing database supports multiple keys per user. The Sequelize model definitions otherwise match the migration's nullable foreign keys, unique OAuth user link, and cascade behavior. The API normally creates files and shares with their owner and recipient IDs populated, even though the database permits those foreign-key values to be null.

## Features List

The table summarizes the application's implemented feature areas and the individual contributions documented in this README. Contributor names describe documented work and do not imply that one person was the sole contributor to a shared feature.

| Feature | Functionality | Documented contributor(s) |
| :--- | :--- | :--- |
| Authentication and account security | Registration, login, email verification, password recovery, Google OAuth 2.0, and TOTP-based 2FA. | hounejja: backend authentication flows, Google OAuth 2.0, and TOTP 2FA. mowardan: frontend authentication and account-flow implementation. |
| Public API and API keys | User-scoped API keys and file operations through `/api/v1`, with public API documentation. A newly generated raw key is shown once to the user. | hounejja: REST public API and owner-scoped API-key authentication. mfahmi: backend rate-limiting middleware/configuration. mowardan: frontend API-key settings, one-time key-display modal, and API documentation UI. |
| File management | Upload, list, preview, download, rename, and delete files, with content checks and per-user storage quota enforcement. | mfahmi: backend file controllers and related request handling. mowardan: frontend file-management UI and client-side integration. |
| Controlled file sharing | Share files with registered users using view-only permissions, expiration timestamps, and separate sent/received views. | mfahmi: shared-file handler and share-access flow. mowardan: frontend sharing interface and sent/received views. zael-mou: file-expiration enforcement and cleanup. |
| Rate limiting | Backend request limits for authentication, recovery, TOTP, uploads, and public API operations. | mfahmi: rate-limiting middleware/configuration contribution. |
| Database and persistence | PostgreSQL stores application records, while Sequelize models and migrations define the relational data layer. | mfahmi: contributed to PostgreSQL/Sequelize integration and backend database configuration. |
| Cybersecurity: WAF and secrets management | Nginx/ModSecurity with OWASP CRS inspects incoming HTTP requests; Vault stores backend/service secrets and provides AppRole-based access. | mfahmi: Nginx/ModSecurity configuration, Vault provisioning script, backend VaultClient and AppRole integration. |
| Monitoring and operational visibility | Prometheus, Grafana, cAdvisor, and Node Exporter provide container/host metrics and dashboards. | zael-mou: monitoring-stack integration, Grafana/Prometheus configuration, and persistence. |
| Health checks and service readiness | Liveness/readiness endpoints and Compose health checks express service readiness and dependencies. | zael-mou: backend health-check work, tests, and Compose integration. |
| File expiration and cleanup | Expired files are filtered from access/listing paths and handled by a cleanup service. | zael-mou: expiration enforcement and cleanup contributions. |
| Internationalization and RTL | English, French, and Arabic UI translations, with right-to-left layout support for Arabic. | mowardan: frontend language-switching, translation integration, and RTL presentation. |
| Notification system | Automated email notifications for file creation, updates, and deletion, delivered through SMTP using Nodemailer. | hounejja: backend notification system, SMTP integration, and email delivery using Nodemailer. |
| Legal and operational documentation | Privacy Policy, Terms of Service, public API documentation, and project/operations documents. | mowardan: frontend integration of the legal and public API documentation pages. Other documentation work was shared across the team. |

## Modules

This assessment uses the module definitions supplied for this project. It lists modules supported by the implementation, then separates incomplete candidates so they are not silently included in the score. Major modules are 2 points; Minor modules are 1 point.

### Modules supported by the implementation

| Subject module | Level | Points | Implementation and justification | Contributors |
| :--- | :--- | :--- | :--- | :--- |
| Frameworks for frontend and backend | Major | 2 | React provides the frontend framework; Express provides the backend framework. | mowardan: frontend implementation with React/TypeScript. mfahmi and hounejja: backend implementation with Express; mfahmi also contributed to the overall technical architecture. |
| Secured public API | Major | 2 | `/api/v1` provides five endpoints: list files, get one file, upload, rename with `PUT`, and delete. Requests use owner-scoped API keys; routes have rate limits; [`docs/public-api.md`](docs/public-api.md) documents the API, with an interactive localized guide at `/api-docs`. | hounejja: backend API endpoints and API-key authentication. mfahmi: backend rate-limiting middleware/configuration. mowardan: frontend API-key settings and API documentation interface. |
| IV.5 Cybersecurity — hardened WAF/ModSecurity and HashiCorp Vault | Major | 2 | Nginx provides the HTTPS reverse-proxy entry point with ModSecurity and OWASP CRS request inspection/blocking. Vault KV v2 stores backend runtime secrets; AppRole authentication, a restricted backend policy, TLS verification, and an isolated Docker network protect secret retrieval. This module addresses two separate risks: malicious HTTP requests reaching the application and exposure of sensitive service credentials in source/configuration. | mfahmi: WAF configuration, Vault provisioning, backend VaultClient/AppRole integration, and Docker/TLS integration. |
| ORM | Minor | 1 | Sequelize models and migrations define the PostgreSQL persistence layer and its relationships. | mfahmi: contributed to the PostgreSQL/Sequelize integration and backend database configuration; individual model/migration ownership is shared or not separately recorded. |
| Custom design system | Minor | 1 | The frontend has a project color palette and typography, Lucide icons, and at least 10 reusable components (including buttons, inputs, dialogs, file cards, and navigation). | mowardan: frontend design system and reusable UI implementation. |
| Complete notification system | Minor | 1 | Email notifications cover file upload, rename, and deletion; profile and avatar updates; password changes and resets; 2FA changes; and API-key creation and revocation. Sharing also emails the recipient when access is created or renewed. | Backend notification/email integration: backend team (mfahmi and hounejja, by area). mowardan: frontend notification-related settings and user interface. |
| Recipient-based expiring file sharing (custom module) | Minor | 1 | Users can share an owned file with a verified account, grant read-only access until a chosen expiration time, review active shares in “Shared by me” / “Shared with me,” and revoke access. Backend checks ownership, recipient identity, permission, and expiry; access is enforced before a recipient can read or download the file. This is a custom module because the subject lists file upload/management but not controlled sharing between accounts. It is Minor rather than Major because it implements one focused sharing workflow, with a single read permission and no collaborative editing, organization-level policy, or complex role hierarchy. | mfahmi: backend shared-file handler and share-access flow; mowardan: frontend sharing interface; zael-mou: expiration enforcement and cleanup. |
| Remote authentication with OAuth 2.0 | Minor | 1 | Passport-based Google OAuth sign-in and callback flow are implemented. | hounejja: backend Passport/OAuth flow. mowardan: frontend Google sign-in entry points and callback/account-flow handling. |
| Two-factor authentication | Minor | 1 | Users can enroll in, verify, and disable TOTP 2FA; login requires a second-factor challenge when enabled. | hounejja: backend TOTP and login-challenge flow. mowardan: frontend enrollment, QR setup, verification, and deactivation interfaces. |
| Multilingual support (i18n) | Minor | 1 | Implements an internationalization (i18n) system supporting English, French, and Arabic through complete language translations and a language switcher in the UI. User-facing interface text is managed through translation resources, allowing users to change the application language. Arabic additionally supports right-to-left (RTL) presentation, with appropriate adjustments to navigation, forms, menus, and other interface components. This module was selected to improve accessibility and usability for users with different language preferences. | mowardan: frontend i18n integration, English/French/Arabic translations, language-switching functionality, translation of user-facing interface text. |
| User activity analytics and insights dashboard | Minor | 1 | The dashboard summarizes the signed-in user's file count, storage used, and files shared with them, and visualizes storage consumption against the quota. | mowardan: frontend dashboard and data presentation; backend data endpoints are part of the backend team's work. |
| Right-to-left language support | Minor | 1 | Arabic sets the document direction to RTL, and layout, navigation, inputs, and menus include RTL-specific mirroring and adjustments. | mowardan: frontend RTL layout and presentation. |
| File upload and management system | Minor | 1 | Supports uploading and managing multiple file types, including images and documents. Client-side and server-side validation checks file types, formats, and sizes before accepting uploads. Files are stored securely with user-scoped access control and storage quota enforcement. Users can preview supported files, monitor upload progress through UI indicators, download, rename, and delete their files. This module was selected to provide the core file-management functionality of the platform while ensuring secure storage, controlled access, and a user-friendly upload experience. | mfahmi: backend file upload and management implementation, server-side validation, secure file handling, access control, and storage quota enforcement. mowardan: frontend file-management interface, client-side validation, file previews, upload progress indicators, and integration with backend file operations. |
| Health check, status page, and disaster recovery system | Minor | 1 | Provides health-check endpoints and service readiness monitoring to expose application and dependency status. Docker Compose health checks manage service readiness and startup dependencies. `make backup-schedule` installs a daily 02:00 host Cron job for the full-backup script; `make backup-unschedule` removes it. The backup and restore procedures are documented. | zael-mou: backend health-check endpoints and tests, service readiness integration, Docker Compose health checks, backup scripts and schedule, and disaster recovery procedures. |
| Monitoring with Prometheus and Grafana | Major | 2 | Compose starts Prometheus, Grafana, cAdvisor, and Node Exporter. Prometheus scrapes itself and both exporters; a Grafana dashboard JSON and monitoring documentation are present. The docs report alert testing and secured Grafana access, but some Grafana settings live in persistent host data rather than versioned provisioning files. | zael-mou: monitoring-stack integration, Grafana configuration, Prometheus integration, and persistence |

**Supported-module subtotal: 19 points** (4 Major modules = 8 points; 11 Minor modules = 11 points).

### IV.5 Cybersecurity — implementation details and justification

**Requirement:** Implement a hardened WAF/ModSecurity configuration and HashiCorp Vault for secrets management. This includes strict WAF configuration and the encrypted, isolated management of application secrets and credentials.

**Why this module was selected:** Secure File Sharing handles private user files, authentication flows, and public API requests. A WAF protects the application's HTTP entry point by inspecting requests before they reach the frontend or backend. Vault addresses a different risk: sensitive service credentials and application secrets should not be embedded in source code or distributed as ordinary configuration values. Combining request filtering with centralized, access-controlled secret storage creates defense in depth across both the request boundary and the backend's credential-handling path.

**How it was implemented:**
- **WAF / ModSecurity:** Nginx acts as the HTTPS reverse proxy and routes frontend and backend traffic. ModSecurity is integrated with the OWASP Core Rule Set (CRS) to inspect incoming HTTP requests and block requests that trigger configured rules. A CRS blocking test was observed returning HTTP 403 under anomaly-scoring rule `949110`. The Nginx configuration also controls upstream routing, request-body size, and TLS verification for the backend connection.
- **Vault secret storage:** HashiCorp Vault uses the KV v2 secrets engine for backend runtime secrets, including database credentials, Google OAuth credentials, JWT signing material, password-reset material, MFA secrets, and SMTP credentials. Vault encrypts stored secret data at rest; TLS protects communication with Vault, and the dedicated internal Docker network isolates backend-to-Vault traffic.
- **Authentication and least privilege:** The backend authenticates to Vault through AppRole. The Role ID and Secret ID are supplied as Docker Compose secrets; the backend VaultClient obtains a Vault token and reads the required KV v2 entries over TLS. A dedicated backend policy restricts access to the backend secret paths.
- **Provisioning:** The Vault setup script handles initialization/unseal checks and provisions the KV v2 engine, backend policy, AppRole, and application secrets. Docker Compose connects the backend and Vault through the dedicated Vault network and supplies the required CA trust material.

**Contributor:** mfahmi — technical architecture and implementation of the Nginx/ModSecurity WAF configuration, Vault provisioning script, backend VaultClient/AppRole integration, and related Docker Compose/TLS configuration.

**Scope clarification for API keys:** User-generated public API keys are currently stored as SHA-256 hashes in PostgreSQL, as described in the database and public API sections. Vault is used for backend/service credentials and application runtime secrets; this README does not claim that the per-user API-key hashes are stored in Vault.

**Validation status:** The team considers this Major module implemented. The implementation includes ModSecurity/CRS request blocking, Vault KV v2 provisioning, AppRole authentication with a restricted policy, verified TLS connections, and backend secret retrieval. These controls were integrated and exercised during development; the complete application should still receive a final end-to-end startup and security check before evaluation.


## Individual Contributions

### mowardan

**Role:** Frontend Developer.

- Developed the React and TypeScript frontend, including the 14 application pages: Dashboard, Files, Shared Files, Profile, Settings, Login, Register, Verify Email, Forgot Password, Reset Password, Two-Factor Verification, Public API Documentation, Privacy Policy, and Terms of Service.
- Built the reusable UI component library, including buttons, inputs, modals, file cards, file upload controls, navigation, language selection, and two-factor authentication dialogs.
- Implemented frontend API integration through `api.ts` (`apiRequest<T>()`), `authService.ts`, `fileService.ts`, and `userService.ts`, connecting the interface to the backend authentication, file, sharing, profile, and public API endpoints.
- Implemented client-side routing, React state/context, and internationalization using English, French, and Arabic dictionaries, including RTL layout handling.
- Delivered the user-facing authentication, file-management, controlled-sharing, dashboard, profile/settings, API-key, and legal/documentation experiences in coordination with the backend contributors.

#### Frontend challenges and solutions

- **Protecting generated API keys in the browser:** Changed the key-reveal experience to a one-time display modal in `Settings.tsx`; the raw API key is shown when generated and is not retained in browser storage.
- **Consistent API communication:** Added and used the shared `apiRequest<T>()` helper for compatible service requests to centralize cookie credentials, response parsing, and error handling. Some page-level requests still use `fetch` directly.
- **Consistent multilingual and RTL behavior:** Integrated the English, French, and Arabic translations with dynamic document language/direction updates and RTL-aware styling so navigation, forms, and dialogs adapt to Arabic.


### hounejja

**Role:** Project manager/Backend Developer.

#### Authentication

- Implemented the backend authentication flows, including registration, login, user-data retrieval, 2fa step (totp mechanism using Qr code and authenticator apps like google and microsoft), and Google OAuth 2.0 sign-in.
- **Challenge and solution:** During Google OAuth implementation, I identified a potential CSRF vulnerability in the authentication flow. An attacker could attempt to manipulate the OAuth callback and trick the application into accepting an unauthorized authentication response

#### REST Public API

- Implemented the REST public API for file operations, including listing, retrieving, uploading, renaming, and deleting files with API-key authentication.
- **Challenge and solution:** Preventing API keys from accessing another user's files. I stored only SHA-256 hashes of API keys and scoped file operations to the owner ID resolved from the validated key.

### Notification System

- Implemented an automated email notification system using Node.js and Nodemailer, integrating SMTPS to deliver notifications for file creation, updates, and deletion.
- **Challenge – Reliable Email Delivery:** Integrating SMTPS with Nodemailer and ensuring notifications are triggered by the correct file lifecycle events (creation, update, and deletion), while handling email delivery errors without affecting the main file-management operations.

### zael-mou

**Role:** Devops Engineer.

My work focused primarily on DevOps, infrastructure, monitoring, service reliability, and selected backend functionality. The following items describe my individual contributions; they do not imply that I was the only person involved in the overall project.

#### Infrastructure and monitoring

I worked on integrating and configuring the monitoring services in Docker Compose, connecting Grafana to Prometheus, and configuring Grafana persistence. I also worked with Docker networks, named volumes, service dependencies, health checks, and container mounts while integrating and troubleshooting the infrastructure.

#### Health Checks

The backend exposes liveness and database-readiness endpoints under `/health` (`/health/live` and `/health/ready`). PostgreSQL and backend health checks are also used in the Compose configuration to express service readiness and dependencies. I contributed to the backend health-check implementation, its tests, and its integration with Docker Compose.

---

#### 1. Docker Compose and Infrastructure

- Worked on the Docker Compose configuration and orchestration of application and monitoring services.
- Configured and investigated Docker networks and persistent named volumes.
- Worked with service dependencies and `depends_on` conditions based on service health.
- Investigated container mounts, permissions, and resource visibility needed by monitoring services.

#### 2. Monitoring and Grafana

- Integrated Prometheus, Grafana, cAdvisor, and Node Exporter into the monitoring stack.
- Configured Grafana as a service in Docker Compose and connected it to Prometheus as a data source.
- Configured persistent Grafana storage.
- Checked Prometheus targets and verified communication between the monitoring components.
- Studied and troubleshot the metrics pipeline, including the distinction between host-level and container-level metrics.

#### 3. Backend Health Checks

- Worked on backend liveness and readiness endpoints.
- Contributed to PostgreSQL and backend health-check configuration.
- Connected service health conditions to Docker Compose dependencies.
- Worked on backend health-check tests.

#### 4. File Expiration and Cleanup

- Worked on the backend logic that uses `expires_at` to determine whether a file is still accessible.
- Contributed to filtering expired files from file-listing and file-retrieval operations.
- Worked on enforcing expiration restrictions during file downloads through the file-access service.
- Worked on the expired-file cleanup service in `services/fileCleanupService.js`.

The repository contains the cleanup service, but this README does not claim that every cleanup path or scheduled execution has been fully validated.

#### 5. Backup and Disaster Recovery

- Worked on shell scripts and procedures for backing up PostgreSQL data and global objects.
- Worked on including persistent Grafana and Prometheus data, uploaded files, and relevant project configuration in backup archives.
- Worked on archive handling, backup validation, retention logic, and cron-based scheduling.
- Studied and worked through database restoration procedures.

**Current limitation:** The daily schedule must be installed for the current host user with `make backup-schedule`, and successful runs depend on Docker, the host Cron service, and the expected monitoring data directories being present. The schedule writes a local archive; an off-host copy and periodic restore validation are still needed for robust disaster recovery.

#### Challenges and How I Addressed Them

- **Understanding container metrics:** I studied cgroups, container resource information, and exporter metrics to understand how cAdvisor and Node Exporter expose different types of resource data to Prometheus.
- **Persistent data in Docker:** I investigated the difference between named volumes and bind mounts, and how persistent data is shared with containers.
- **Service readiness:** I worked with health checks and Compose dependency conditions to distinguish a running container from a service that is ready.
- **Backup reliability:** I worked through the handling of database dumps, named volumes, archive creation, retention, and restoration considerations.

---

### mfahmi

**Roles:** Product Owner (PO); Technical Lead / Architect; Developer.

As Product Owner, I define and prioritize the product direction, maintain the backlog, make feature-priority decisions, validate completed work against the requirements, and communicate product decisions to the team and relevant stakeholders. As Technical Lead / Architect, I contribute to the project's technical direction and the integration of its main layers. As a Developer, I also implement and troubleshoot backend, security, and infrastructure components. The contributions below describe my work on shared project components; they do not imply sole ownership of every overall feature.

#### Product ownership

- Define and communicate the product vision and the intended value of the Secure File Sharing application.
- Maintain and prioritize the product backlog, using the project requirements and feature dependencies to guide implementation order.
- Make product-scope and feature-priority decisions as the project evolves.
- Review and validate completed features against the agreed requirements and expected behavior.
- Communicate product decisions, priorities, and requirement clarifications to the team and relevant stakeholders.

#### Technical leadership and architecture

- Contributed to the architecture connecting the browser, Nginx/ModSecurity entry point, frontend, backend API, PostgreSQL database, file storage, and Vault secret-management service.
- Worked on technical integration decisions for HTTPS and certificate verification between services, backend authentication to Vault through AppRole, runtime secret delivery, and Docker Compose networking.
- Helped maintain separation between public request handling, backend business logic, persistent data, uploaded file storage, and secret management.
- Worked through configuration and integration issues across these layers and documented the setup and troubleshooting lessons.

#### Backend and database

- Contributed to the backend PostgreSQL/Sequelize integration and database configuration used by the Express application, including the database layer used by file metadata and sharing records.
- Worked on backend file controllers and the shared-file handler, including the server-side file and sharing request flow.
- Contributed to backend rate-limiting middleware/configuration to limit requests to protected endpoints.
- Worked on the backend `vaultClient` integration. It authenticates to Vault using AppRole, reads the Role ID and Secret ID from Docker Compose secrets, obtains a Vault token, and retrieves application secrets from the KV v2 engine over TLS with certificate verification.

#### Security and infrastructure

- Configured Nginx as the HTTPS reverse proxy for the frontend and backend, including upstream routing and the TLS connection from Nginx to the backend.
- Integrated and configured ModSecurity with the OWASP Core Rule Set (CRS) in the Nginx WAF, and worked on request filtering, body-size limits, and troubleshooting blocked requests.
- Developed and iterated on the Vault provisioning script for Vault initialization and setup tasks, including KV v2, the backend policy, AppRole configuration, and application secret provisioning.
- Worked on the Docker Compose integration for the security infrastructure, including Vault networking, TLS certificates/CA trust, and runtime secret mounts used by the backend.

#### Challenges and how I addressed them

- **Supporting different backend authentication paths:** Worked on the file-handling flow so it can resolve the acting user from either the session-authenticated request (`req.user`) or the API-authenticated request (`req.apiUserId`), rather than assuming every request uses the same authentication mechanism.
- **Securing service-to-service traffic:** Worked through certificate trust and hostname-verification issues between Nginx, the backend, and Vault, keeping TLS verification enabled rather than bypassing certificate validation.
- **Managing Vault lifecycle and application credentials:** Worked on separating Vault initialization/unseal recovery material from the AppRole credentials consumed by the backend, and on provisioning policies and KV secrets without treating application credentials as administrative credentials.
- **WAF troubleshooting:** Investigated how Nginx routing and ModSecurity request inspection interact, including how CRS rules can reject a request before it reaches the backend.

## Resources

### Documentation & Technical References
* [React Documentation](https://react.dev/) — UI components, hooks (`useState`, `useEffect`, `useRef`, `useContext`, `useCallback`, `useMemo`), and Context API.
* [TypeScript Handbook](https://www.typescriptlang.org/docs/) — Static typing and strict compiler configuration.
* [Vite Guide](https://vite.dev/guide/) — Frontend build tooling, dev server, and path aliasing.
* [React Router Documentation](https://reactrouter.com/) — Client-side routing, nested layouts (`Outlet`), and navigation hooks.
* [Tailwind CSS v4 Documentation](https://tailwindcss.com/docs) — `@theme` CSS tokens, responsive utilities, and `rtl:` variants.
* [i18next](https://www.i18next.com/) & [react-i18next](https://react.i18next.com/) — Multi-language translation setup (`en`, `fr`, `ar`).
* [Lucide React](https://lucide.dev/guide/packages/lucide-react) — UI iconography.
* [MDN Web Docs (Fetch, FormData, Blob, Web Storage, Accessibility)](https://developer.mozilla.org/) — Client-side HTTP requests, file downloads/previews, `localStorage`, and ARIA semantics.
* [Express](https://expressjs.com/), [Sequelize](https://sequelize.org/), & [PostgreSQL](https://www.postgresql.org/docs/) — Backend API, ORM migrations/models, and database layer.
* [Nginx Documentation](https://nginx.org/en/docs/) — HTTP server configuration, reverse proxying, TLS, and request routing.
* [ModSecurity Documentation](https://github.com/owasp-modsecurity/ModSecurity/wiki) and [OWASP Core Rule Set Documentation](https://coreruleset.org/docs/) — WAF request inspection and managed detection rules.
* [HashiCorp Vault AppRole Documentation](https://developer.hashicorp.com/vault/docs/auth/approle) — Machine authentication for the backend's secret retrieval workflow.
* [Docker Compose](https://docs.docker.com/compose/) — Container orchestration, service networks, volumes, health checks, and Compose secrets.
