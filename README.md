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

## Team Information

| 42 login | Assigned role(s) | Responsibilities |
| :--- | :--- | :--- |
| mowardan |  |  |
| mfahmi |  |  |
| hounejja |  |  |
| zael-mou |  |  |

## Project Management

| Topic | Team details |
| :--- | :--- |
| Work organization and task distribution |  |
| Meetings and coordination |  |
| Project management tools |  |
| Communication channels |  |

---

## Instructions

### Prerequisites
* **Docker** and **Docker Compose** (`docker compose`)
* **GNU Make**
* **Node.js 20.19+ or 22.12+** and **npm** (for running or linting the frontend locally outside Docker; required by the locked Vite version)

### Environment & Secrets Setup

1. Create a root `.env` file from [`.env.example`](.env.example):

   ```bash
   cp .env.example .env
   ```

2. Set the non-secret runtime configuration in `.env`. Backend credentials are provisioned through the Vault seed file described below; keep secret files and values out of Git.
3. Ensure the TLS certificates referenced by [`docker-compose.yml`](docker-compose.yml) exist under `./certs/` (`server.crt`, `server.key`, `backend.crt`, `backend.key`, `vault-server.crt`, `vault.key`, `vault-ca.crt`). The Vault bootstrap script generates the backend AppRole credential files under the ignored `./runtime-secrets/` directory.
4. `make up` runs [`scripts/init-vault.sh`](scripts/init-vault.sh), which initializes or unseals the local Vault and configures AppRole, its read policy, and KV v2 secrets before starting the application. Provision `runtime-secrets/vault-seed.env` with the development secret values and `runtime-secrets/db_pass` with the matching PostgreSQL password used by the file-backed Docker secret. Keep these files and the generated Vault recovery material private; do not commit or share them.

### Run the Full Application (Docker)

Use the root [`Makefile`](Makefile) (which wraps `docker compose -f docker-compose.yml`):

```bash
make up      # Build and start all containers in detached mode (default target: make)
make ps      # Check running container status
make logs    # Follow container logs
make down    # Stop and remove containers
make re      # Clean rebuild; docker system prune also removes unused images and volumes across the Docker host
```

Once running, the application is served over HTTPS through the Nginx reverse proxy at:

```text
https://localhost:5400
```

### Run Frontend Locally (Standalone Development)

```bash
cd src/frontend
npm install
npm run dev      # Start Vite dev server on port 5173
npm run lint     # Run ESLint checks
npm run build    # Run TypeScript check (tsc -b) and build production bundle
```

---

## Frontend

The frontend is a React + TypeScript single-page application (SPA) located in [`src/frontend/`](src/frontend/). It provides the user interface for account authentication, two-factor authentication (2FA), profile and API key management, file upload/download/renaming/deletion, file sharing with expiration dates, legal/API documentation pages, and multi-language (English, French, Arabic with RTL) support.

> **Note:** The frontend is **not a security boundary**. Client-side checks exist for UX only; authentication, authorization, input/file validation, rate limiting, and storage controls are enforced server-side.

---

### Technologies and Libraries

Declared in [`src/frontend/package.json`](src/frontend/package.json):

| Category | Package | Version | Purpose |
| :--- | :--- | :--- | :--- |
| UI & Rendering | `react`, `react-dom` | `^19.2.8` | Component-based UI and DOM rendering |
| Routing | `react-router-dom` | `^7.18.3` | Client-side routing (`BrowserRouter`, `Routes`, `Outlet`) |
| Styling | `tailwindcss`, `@tailwindcss/vite` | `^4.3.3` | Utility-first styling with CSS theme tokens |
| Internationalization | `i18next`, `react-i18next` | `^26.4.2` / `^17.0.13` | Multi-language translations (`en`, `fr`, `ar`) |
| Icons | `lucide-react` | `^1.57.0` | UI icon set |
| Build & Tooling | `vite`, `@vitejs/plugin-react` | `^8.2.2` / `^6.1.0` | Development server and production bundler |
| Type Checking | `typescript` | `~6.0.2` | Static typing (`tsc -b`) |
| Linting | `eslint`, `typescript-eslint`, `eslint-plugin-react-hooks`, `eslint-plugin-react-refresh` | `^10.9.0` | Code quality and React Hooks lint rules |

---

## Backend

The backend is a Node.js and Express API in [`src/backend/`](src/backend/). It handles account authentication, email verification and password recovery, Google OAuth, TOTP two-factor authentication, profile settings, file operations, file sharing, API keys, and health checks. The frontend and API are served through Nginx; browser-to-Nginx traffic and Nginx-to-backend traffic use HTTPS in the Compose configuration.

### Backend Technical Stack

| Technology | Use in this project | Why it fits |
| :--- | :--- | :--- |
| Node.js 26 | Backend runtime in [`src/Dockerfile`](src/Dockerfile) | Runs the JavaScript API and its asynchronous I/O. |
| Express 4 | HTTP API and middleware | Separates route groups, validation/auth middleware, and controllers. |
| PostgreSQL 18 | Persistent user, file metadata, share, and token data | Relational foreign keys and unique constraints fit the ownership and sharing relationships. |
| Sequelize 6 + Umzug | ORM models and startup migrations | Defines the data access layer and applies versioned schema migrations. |
| `bcryptjs`, JWT, Passport, `otplib` | Password hashing, cookie authentication, Google OAuth, and TOTP | Provides the account and second-factor flows used by the application. |
| Multer + `file-type` | Multipart upload handling and content-type verification | Enforces one-file uploads, size limits, MIME allowlists, and signature checks. |
| Nodemailer | Verification, recovery, sharing, and notification emails | Sends account and file-related email messages through the configured SMTP provider. |
| HashiCorp Vault | Backend uses AppRole to retrieve runtime secrets before loading the database and application | Keeps runtime credentials out of application source; the Vault seed and AppRole setup are required. |
| Nginx + ModSecurity CRS | HTTPS reverse proxy and WAF | Routes browser requests and filters incoming HTTP traffic. |

PostgreSQL is used for structured records with explicit ownership and relationships. Uploaded bytes are stored in the persistent `uploaded_files` Docker volume; file metadata and ownership are stored in PostgreSQL.

### Backend Routes and Security

| Route prefix | Purpose |
| :--- | :--- |
| `/api/auth` | Registration, login, Google OAuth, profile, 2FA, files, sharing, and API key management. |
| `/api` | Email verification and password recovery endpoints. |
| `/api/v1` | API-key-authenticated file listing, upload, metadata, rename, and deletion. |
| `/health` | Liveness (`/live`) and database readiness (`/ready`) probes. |

Passwords are hashed with bcrypt. Normal app authentication uses an HttpOnly JWT cookie; API keys are stored as hashes and scope file access to their owner. File and share operations check ownership or share permissions in backend code. Rate limits protect login, registration, recovery, TOTP, uploads, and the public API. Uploads are limited by Multer to 512 MiB per file and checked against an allowlist; binary content is checked against detected file signatures, and text/Markdown uploads are checked for valid UTF-8. The Nginx configuration currently sets `client_max_body_size 512M`, matching the configured Nginx request-body limit.

The backend also checks each owner's summed `Files.size_bytes` against the 512 MiB quota before saving a new file. That check is not protected by a per-user lock, so simultaneous uploads can race and exceed the limit slightly.

### Database Schema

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
        string granted_scopes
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

Each `File` can have zero or one owner according to the migration's nullable `owner_id`; each `Shared` row can have zero or one file and zero or one recipient because both foreign-key columns are nullable in that migration. A user can have zero or many files, shares, API keys, and email-verification tokens. The migration makes `Oauth_accounts.user_id` unique, so a user can have at most one linked OAuth account. Deleting a user cascades to their files, shares where they are the recipient, OAuth accounts, email-verification tokens, and API keys; the `Shared.file_id` foreign key has no explicit cascade action.

`Users.email` is unique and limited to 60 characters. A unique `(owner_id, filename)` index prevents duplicate display names for one owner. API keys and email-verification tokens store SHA-256 hashes rather than the raw credentials. `Oauth_accounts.user_id` is unique, and `granted_scopes` is a PostgreSQL text array. The Sequelize model definitions now match the migration's nullable foreign keys, unique OAuth user link, and cascade behavior. The API normally creates files and shares with their owner and recipient IDs populated, even though the database permits those foreign-key values to be null.

### Backend Tests

Backend tests use Jest and Supertest. From the repository root, run them with:

```bash
npm test --prefix src/backend
```

Backend tests require a reachable PostgreSQL database configured for the test environment.

## Modules

This assessment uses the module definitions supplied for this project. It lists modules supported by the implementation, then separates incomplete candidates so they are not silently included in the score. Major modules are 2 points; Minor modules are 1 point.

### Modules supported by the implementation

| Subject module | Level | Points | Implementation and justification | Contributors |
| :--- | :--- | :--- | :--- | :--- |
| Frameworks for frontend and backend | Major | 2 | React provides the frontend framework; Express provides the backend framework. | Team members listed above; individual assignment not recorded |
| Secured public API | Major | 2 | `/api/v1` provides five endpoints: list files, get one file, upload, rename with `PUT`, and delete. Requests use owner-scoped API keys; routes have rate limits; [`docs/public-api.md`](docs/public-api.md) documents the API, with an interactive localized guide at `/api-docs`. | Team members listed above; individual assignment not recorded |
| ORM | Minor | 1 | Sequelize models and migrations define the PostgreSQL persistence layer and its relationships. | Team members listed above; individual assignment not recorded |
| Custom design system | Minor | 1 | The frontend has a project color palette and typography, Lucide icons, and at least 10 reusable components (including buttons, inputs, dialogs, file cards, and navigation). | Team members listed above; individual assignment not recorded |
| File upload and management | Minor | 1 | Users can upload, list, preview, download, rename, and delete files. The backend checks allowed file content and signatures, enforces file-size and per-user storage limits, and the UI displays an upload progress indicator. | Team members listed above; individual assignment not recorded |
| Multiple languages | Minor | 1 | The interface and legal/public API pages support English, French, and Arabic; the selected language is persisted, and Arabic uses RTL layout. | Team members listed above; individual assignment not recorded |
| Complete notification system | Minor | 1 | Email notifications cover file upload, rename, and deletion; profile and avatar updates; password changes and resets; 2FA changes; and API-key creation and revocation. Sharing also emails the recipient when access is created or renewed. | Team members listed above; individual assignment not recorded |
| Recipient-based expiring file sharing (custom module) | Minor | 1 | Users can share an owned file with a verified account, grant read-only access until a chosen expiration time, review active shares in “Shared by me” / “Shared with me,” and revoke access. Backend checks ownership, recipient identity, permission, and expiry; access is enforced before a recipient can read or download the file. This is a custom module because the subject lists file upload/management but not controlled sharing between accounts. It is Minor rather than Major because it implements one focused sharing workflow, with a single read permission and no collaborative editing, organization-level policy, or complex role hierarchy. | Team members listed above; individual assignment not recorded |
| Remote authentication with OAuth 2.0 | Minor | 1 | Passport-based Google OAuth sign-in and callback flow are implemented. | Team members listed above; individual assignment not recorded |
| Two-factor authentication | Minor | 1 | Users can enroll in, verify, and disable TOTP 2FA; login requires a second-factor challenge when enabled. | Team members listed above; individual assignment not recorded |
| User activity analytics and insights dashboard | Minor | 1 | The dashboard summarizes the signed-in user's file count, storage used, and files shared with them, and visualizes storage consumption against the quota. | Team members listed above; individual assignment not recorded |
| Right-to-left language support | Minor | 1 | Arabic sets the document direction to RTL, and layout, navigation, inputs, and menus include RTL-specific mirroring and adjustments. | Team members listed above; individual assignment not recorded |
| Monitoring with Prometheus and Grafana | Major | 2 | Compose starts Prometheus, Grafana, cAdvisor, and Node Exporter. Prometheus scrapes itself and both exporters; a Grafana dashboard JSON and monitoring documentation are present. The docs report alert testing and secured Grafana access, but some Grafana settings live in persistent host data rather than versioned provisioning files. | Team members listed above; individual assignment not recorded |

**Supported-module subtotal: 16 points** (3 Major modules = 6 points; 10 Minor modules = 10 points).

---

## Individual Contributions

### hounejja

#### Authentication

- Implemented the backend authentication flows, including registration, login, user-data retrieval, and Google OAuth 2.0 sign-in.
- **Challenge and solution:** [Describe an authentication challenge you faced and how you resolved it.]

#### REST Public API

- Implemented the REST public API for file operations, including listing, retrieving, uploading, renaming, and deleting files with API-key authentication.
- **Challenge and solution:** Preventing API keys from accessing another user's files. I stored only SHA-256 hashes of API keys and scoped file operations to the owner ID resolved from the validated key.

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
* [Docker Compose](https://docs.docker.com/compose/), [OWASP ModSecurity CRS](https://coreruleset.org/docs/), & [HashiCorp Vault](https://developer.hashicorp.com/vault/docs) — Container orchestration, WAF reverse proxy, and secrets management.

### AI Assistance

AI assistance was used in this collaboration to review and update technical documentation (the public API, architecture, disaster recovery, monitoring, and this backend section), and to review/debug backend authentication, validation, CI, and Vault configuration. Team members should add any other AI tools and project tasks used outside this collaboration so this disclosure covers the full project history.
