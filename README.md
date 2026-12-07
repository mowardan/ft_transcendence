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
make re      # Run the Makefile's down/up cycle and rebuild as configured
make fclean  # Remove project containers, local images, networks, and volumes
```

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

The frontend is a React + TypeScript single-page application (SPA) located in [`src/frontend/`](src/frontend/). It provides the user interface for account authentication, two-factor authentication (2FA), profile and API key management, file upload/download/renaming/deletion, file sharing with expiration dates, legal/API documentation pages, and multi-language (English, French, Arabic with RTL) support.

> **Note:** The frontend is **not a security boundary**. Client-side checks exist for UX only; authentication, authorization, input/file validation, rate limiting, and storage controls are enforced server-side.

---

#### Technologies and Libraries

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

TypeScript is configured in [`src/frontend/tsconfig.app.json`](src/frontend/tsconfig.app.json) targeting `ES2023` with strict checks (`noUnusedLocals`, `noUnusedParameters`, `verbatimModuleSyntax`, `erasableSyntaxOnly`) and an `@/*` alias pointing to `./src/*` (mirrored in [`src/frontend/vite.config.ts`](src/frontend/vite.config.ts)).

##### Local Development Commands

Run from `src/frontend/`:

```bash
npm install      # Install dependencies
npm run dev      # Start Vite dev server (default port 5173, host exposed)
npm run lint     # Run ESLint across TypeScript/TSX files
npm run build    # Type-check (tsc -b) and build production bundle to dist/
npm run preview  # Preview the production build locally
```

In container setups ([`src/frontend/Dockerfile`](src/frontend/Dockerfile)), the frontend container installs dependencies with `npm ci`, exposes port `5173`, and runs the Vite dev server behind the project's reverse proxy (`allowedHosts: ['frontend']` in [`src/frontend/vite.config.ts`](src/frontend/vite.config.ts)).

---

#### Project Structure

```text
src/frontend/
├── index.html                        # Root HTML template (lang="en", no-referrer meta)
├── package.json                      # Frontend dependencies and npm scripts
├── vite.config.ts                    # Vite, React, Tailwind v4, and @ alias config
├── eslint.config.js                  # Flat ESLint config for TS/TSX & React Hooks
├── tsconfig.json / tsconfig.app.json / tsconfig.node.json
├── Dockerfile
├── public/
│   └── favicon.svg
├── docs/                             # Raw markdown sources rendered by doc pages
│   ├── privacy-policy.md
│   ├── terms-of-service.md
│   └── public-api.md
└── src/
    ├── main.tsx                      # React root, BrowserRouter, LanguageProvider
    ├── App.tsx                       # Application route table
    ├── index.css                     # Tailwind v4 @theme tokens, base styles, animations
    ├── components/
    │   ├── Button.tsx                # Variant/size button component
    │   ├── ErrorMessage.tsx          # Alert banner component
    │   ├── FileCard.tsx              # File metadata card + actions dropdown menu
    │   ├── FileUpload.tsx            # Drag-and-drop & picker upload widget
    │   ├── Header.tsx                # Sticky top bar with brand, LanguageSwitcher, user pill
    │   ├── Input.tsx                 # Labeled input with icon, error, and helper text
    │   ├── LanguageSwitcher.tsx      # EN / FR / AR dropdown selector
    │   ├── Layout.tsx                # Authenticated shell (Header + Sidebar + Outlet)
    │   ├── Modal.tsx                 # Portal-based accessible dialog
    │   ├── Sidebar.tsx               # Desktop sticky sidebar / mobile bottom nav + logout
    │   ├── TwoFactorDisableModal.tsx # 2FA deactivation confirmation modal
    │   └── TwoFactorModal.tsx        # 2FA QR enrollment & verification modal
    ├── pages/
    │   ├── Dashboard.tsx             # Stats cards, quick upload, SVG storage quota ring
    │   ├── Files.tsx                 # File grid, upload/rename/delete modals, download/preview
    │   ├── ForgotPassword.tsx        # Request password reset email
    │   ├── Login.tsx                 # Email/password login, 2FA/unverified handling, Google OAuth
    │   ├── PrivacyPolicy.tsx         # Renders docs/privacy-policy.md
    │   ├── Profile.tsx               # Name editing, preset avatar picker, account counts
    │   ├── PublicApiDoc.tsx          # Renders docs/public-api.md
    │   ├── Register.tsx              # Registration form, terms checkbox, Google OAuth
    │   ├── ResetPassword.tsx         # Token verification and password reset form
    │   ├── Settings.tsx              # 2FA toggles, password change, API keys, email notifications
    │   ├── SharedFiles.tsx           # "Shared with me" / "Shared by me" tabs & share modal
    │   ├── TermsOfService.tsx        # Renders docs/terms-of-service.md
    │   ├── TwoFactorVerify.tsx       # 6-digit TOTP login challenge page
    │   └── VerifyEmail.tsx           # Email verification landing, confirmation, and resend UI
    ├── i18n/
    │   ├── index.ts                  # i18next initialization and language resource setup
    │   ├── LanguageContext.ts        # LanguageContext definition and useI18n() hook
    │   ├── LanguageProvider.tsx      # Language state, localStorage sync, cross-tab storage listener
    │   ├── languageUtils.ts          # Stored language helper and <html> lang/dir updater
    │   ├── en.ts                     # English translation dictionary
    │   ├── fr.ts                     # French translation dictionary
    │   └── ar.ts                     # Arabic translation dictionary
    ├── services/
    │   ├── api.ts                    # Shared apiRequest<T>() fetch wrapper
    │   ├── authService.ts            # resendVerification(), logout()
    │   ├── fileService.ts            # File CRUD, sharing, download, and API key helpers
    │   └── userService.ts            # Profile, password, avatar, email notification API calls
    ├── types/
    │   ├── files.ts                  # ApiFile, ApiShare, SharedWithMeFile, SharedByMeFile
    │   └── user.ts                   # UpdateProfileRequest, ChangePasswordRequest
    └── utils/
        ├── avatar.ts                 # sanitizeAvatarUrl() helper
        └── fileSize.ts               # STORAGE_QUOTA (512 MiB), calculateStorageUsed(), formatFileSize()
```

Note that `src/frontend/src/hooks/` does not exist as a separate folder; the only custom hook (`useI18n`) lives in [`src/frontend/src/i18n/LanguageContext.ts`](src/frontend/src/i18n/LanguageContext.ts).

---

#### Architecture, Entry Point, and Routing

1. **Entry point ([`src/frontend/src/main.tsx`](src/frontend/src/main.tsx)):** Initializes `i18next` via `./i18n` (which immediately sets `<html lang>` and `<html dir>` from `localStorage`), imports global styles from `./index.css`, and mounts `<App />` inside `<BrowserRouter>` and `<LanguageProvider>`.
2. **Routing ([`src/frontend/src/App.tsx`](src/frontend/src/App.tsx)):**

| Route(s) | Component | Access / Layout |
| :--- | :--- | :--- |
| `/`, `*` | Redirect to `/login` | Public |
| `/login` | `Login` | Public (standalone card) |
| `/register` | `Register` | Public (standalone card) |
| `/forgot-password` | `ForgotPassword` | Public (standalone card) |
| `/reset-password` | `ResetPassword` | Public (reads `?token` and `?id`) |
| `/verify-email`, `/verify` | `VerifyEmail` | Public (reads query params and router state) |
| `/2fa-verify`, `/verify-2fa` | `TwoFactorVerify` | Public (challenge state or `?source=google`) |
| `/terms`, `/terms-of-service` | `TermsOfService` | Public (markdown document view) |
| `/privacy`, `/privacy-policy` | `PrivacyPolicy` | Public (markdown document view) |
| `/api-docs` | `PublicApiDoc` | Public route (markdown document view; links back to `/dashboard`) |
| `/dashboard` | `Dashboard` | Nested under `Layout` |
| `/files` | `Files` | Nested under `Layout` |
| `/shared` | `SharedFiles` | Nested under `Layout` |
| `/profile` | `Profile` | Nested under `Layout` |
| `/settings` | `Settings` | Nested under `Layout` |

**Client-side route protection:** [`Layout.tsx`](src/frontend/src/components/Layout.tsx) checks session validity on every `location.pathname` change by calling `GET /api/auth/me` with `credentials: "include"`. On `401`, it clears `settings_2fa` and `is_authenticated` from `localStorage` and navigates to `/login`. Individual pages (`Header`, `Dashboard`, `Files`, `SharedFiles`, `Profile`, `Settings`) also check `/api/auth/me` on mount. There is no synchronous pre-render route guard blocking initial mount before the `/api/auth/me` response resolves.

---

#### Pages and Reusable Components

##### Reusable Components ([`src/frontend/src/components/`](src/frontend/src/components/))
* **`Layout.tsx`**: Renders the sticky `Header`, responsive `Sidebar`, and main `<Outlet />` container.
* **`Header.tsx`**: Displays the localized app name linking to `/dashboard`, `LanguageSwitcher`, and the current user badge (avatar or fallback icon + username) linking to `/profile`, or a login link if unauthenticated. Subscribes to `"user_avatar_changed"` and `"storage"` events to stay synchronized with `Profile.tsx`.
* **`Sidebar.tsx`**: Vertical sticky navigation rail on desktop (`Dashboard`, `My Files`, `Shared With Me`, `Profile`, `Settings`, `Logout`) that collapses into a fixed bottom icon bar on mobile (`max-md`).
* **`Button.tsx`**: Native `<button>` wrapper supporting `primary`, `secondary`, `outline`, `ghost`, and `danger` variants and `sm`, `md`, `lg` sizes.
* **`Input.tsx`**: Accessible form field generating linked `id`/`htmlFor`, optional `leftIcon` (RTL-aware), `aria-invalid`, `aria-describedby`, `role="alert"` error line, and `helperText`.
* **`Modal.tsx`**: Renders dialogs into `document.body` via `createPortal` with `role="dialog"`, `aria-modal="true"`, `aria-labelledby`, backdrop click dismissal, `Escape` key handling, and initial focus management. Supports `sm`, `md`, `lg`, and `xl` widths.
* **`ErrorMessage.tsx`**: Standardized `role="alert"` error banner with an `AlertCircle` icon.
* **`FileCard.tsx`**: Renders file icon color-coded by MIME type, filename, formatted byte size, relative timestamp, and an accessible dropdown action menu (`Rename`, `Preview`, `Download`, `Delete`) with outside-click and `Escape` dismissal.
* **`FileUpload.tsx`**: Drag-and-drop and hidden file-input uploader with file size validation, simulated progress bar, and timed success/error feedback.
* **`LanguageSwitcher.tsx`**: Dropdown menu for `English`, `Français`, and `العربية` with outside-click closing and `compact` mode for auth pages.
* **`TwoFactorModal.tsx` & `TwoFactorDisableModal.tsx`**: Dialogs for TOTP enrollment (QR code display, manual secret copy, 6-digit confirmation) and TOTP deactivation.

##### Legal & Documentation Pages
* [`TermsOfService.tsx`](src/frontend/src/pages/TermsOfService.tsx), [`PrivacyPolicy.tsx`](src/frontend/src/pages/PrivacyPolicy.tsx), and [`PublicApiDoc.tsx`](src/frontend/src/pages/PublicApiDoc.tsx) import local Markdown files (`?raw`) from [`src/frontend/docs/`](src/frontend/docs/) and render them with `react-markdown` and `remark-gfm`.
* Links to `/terms` and `/privacy` are provided in the footer and agreement text of [`Login.tsx`](src/frontend/src/pages/Login.tsx) and [`Register.tsx`](src/frontend/src/pages/Register.tsx).

---

#### Authentication and Account Management

The frontend communicates with backend authentication endpoints using relative paths and `credentials: "include"` so HttpOnly session cookies are included automatically:

* **Login ([`Login.tsx`](src/frontend/src/pages/Login.tsx)):** Submits credentials to `POST /api/auth/login`. Handles:
  * `200`: Stores non-sensitive UI metadata (`is_authenticated`, `settings_2fa`, `user_name`, `user_email`, `user_id`) in `localStorage` and redirects to `/dashboard`.
  * `403` with `code === "TOTP_ENABLED"` and `challenge`: Redirects to `/2fa-verify` passing `{ challenge, email }` in router state.
  * `403` unverified email: Displays an inline button to trigger `resendVerification(email)` (`POST /api/resend-verification`) and navigate to `/verify-email`.
  * Google OAuth: Redirects browser to `/api/auth/google`.
* **Registration ([`Register.tsx`](src/frontend/src/pages/Register.tsx)):** Submits `{ fullName, email, password }` to `POST /api/auth/register`. On `201`, navigates to `/verify-email` with email state. Also provides a Google OAuth button.
* **Email Verification ([`VerifyEmail.tsx`](src/frontend/src/pages/VerifyEmail.tsx)):** Supports four UI states (`pending`, `ready`, `success`, `error`) driven by URL query parameters (`token`, `id`, `email`, `status`) and router state. Clicking verify posts the token to `POST /api/verify-email` (falling back to `POST /api/auth/verify-email` on `404`/`405`), and provides a resend action.
* **Password Recovery ([`ForgotPassword.tsx`](src/frontend/src/pages/ForgotPassword.tsx) & [`ResetPassword.tsx`](src/frontend/src/pages/ResetPassword.tsx)):** Sends reset requests to `POST /api/forget-password`. On `/reset-password`, validates `token` and `id` query params on mount via `GET /api/reset-password` (redirecting to `/api/reset-password/failed` on `400`/`401`) and submits the new password via `PATCH /api/reset-password`.
* **Two-Factor Authentication ([`TwoFactorVerify.tsx`](src/frontend/src/pages/TwoFactorVerify.tsx), [`TwoFactorModal.tsx`](src/frontend/src/components/TwoFactorModal.tsx), [`TwoFactorDisableModal.tsx`](src/frontend/src/components/TwoFactorDisableModal.tsx)):**
  * Login challenge submits `{ challenge, code }` (or `{ code }` when `?source=google`) to `POST /api/auth/2fa/verify-login`.
  * Enrollment requests QR/secret data from `POST /api/auth/2fa/enroll` and activates 2FA via `POST /api/auth/2fa/enable`. (If a response provides `uri`/`otpauth_url` without a `qrCode` image, `TwoFactorModal` falls back to generating a QR image via `api.qrserver.com`.)
  * Deactivation submits a 6-digit code to `POST /api/auth/2fa/disable`.
* **Profile ([`Profile.tsx`](src/frontend/src/pages/Profile.tsx)):** Fetches `/api/auth/me`, allows updating display name (`PATCH /api/auth/users/me`), selecting among 5 preset DiceBear avatar URLs (`PATCH /api/auth/avatar`), and displays file/share counts. Broadcasts `"user_avatar_changed"` on `window` so `Header.tsx` updates immediately.
* **Settings ([`Settings.tsx`](src/frontend/src/pages/Settings.tsx)):** Manages 2FA enable/disable modals, password updates (`PATCH /api/auth/update-password`), email notification preferences (`PATCH /api/auth/email-notif`), and public API key generation/revocation (`POST /api/auth/api-key/generate`, `DELETE /api/auth/api-key/revoke/:id`). A newly generated raw API key is displayed once in a dedicated modal and is not persisted in browser storage.
* **Logout ([`Sidebar.tsx`](src/frontend/src/components/Sidebar.tsx)):** Calls `POST /api/auth/logout`, clears user-related UI metadata from `localStorage`, and navigates to `/login`. Raw API keys are not retained in browser storage.

---

#### State Management, Hooks, and Context API

The application uses React built-in state and context without external state libraries (no Redux/Zustand):

* **Hooks used across the frontend:**
  * `useState`: Local form inputs, loading/error flags, modals, tabs, and fetched file lists.
  * `useEffect`: Session checks (`/api/auth/me`), initial data fetching, DOM listeners (`keydown`, `mousedown`, `storage`, `user_avatar_changed`), and auto-dismissing status timeouts.
  * `useRef`: DOM element access in `FileUpload.tsx`, `FileCard.tsx`, `LanguageSwitcher.tsx`, and `Modal.tsx` (focus management + `onCloseRef`).
  * `useContext`: Consumes `LanguageContext` inside [`useI18n()`](src/frontend/src/i18n/LanguageContext.ts).
  * `useCallback` & `useMemo`: Used in [`LanguageProvider.tsx`](src/frontend/src/i18n/LanguageProvider.tsx) to keep `changeLanguage` and the context `value` reference stable across renders.
  * `useNavigate`, `useLocation`, `useSearchParams` (`react-router-dom`): Navigation, route pathname/state reading, and URL query parsing.
  * `useTranslation` (`react-i18next`): Translation helper `t` across pages and components.
* **Shared Context ([`LanguageContext.ts`](src/frontend/src/i18n/LanguageContext.ts) & [`LanguageProvider.tsx`](src/frontend/src/i18n/LanguageProvider.tsx)):** Exposes `{ language, setLanguage, changeLanguage, t, i18n, dir }` via `useI18n()`. Note that `FileUpload.tsx`, `LanguageSwitcher.tsx`, and `SharedFiles.tsx` consume `useI18n()`, while the remaining components/pages call `useTranslation()` directly.

---

#### API Communication

API helpers live under [`src/frontend/src/services/`](src/frontend/src/services/):

* **`api.ts`**: Exports the shared `apiRequest<T>(endpoint, options)` helper used by compatible service requests. It sets `credentials: "include"` and `Content-Type: application/json`, parses error messages (`data.message`, `data.msg`, or `data.errors[0].msg`), and handles `204 No Content`. This centralizes common request and error-handling behavior where the helper is used.
* **`authService.ts`**: `resendVerification()`, `logout()`.
* **`userService.ts`**: `updateProfile()`, `changePassword()`, `updateAvatar()`, `updateEmailNotification()`.
* **`fileService.ts`**:
  * File operations: `listPublicFiles()`, `uploadPublicFile()` (`FormData` multipart upload), `updatePublicFilename()`, `deletePublicFile()`, `downloadPublicFile()` (returns `Blob`).
  * Sharing operations: `getSharedWithMe()`, `getSharedByMe()`, `createFileShare()`, `deleteSharedFile()`.
  * API key lifecycle: `generateApiKey()` and `revokeApiKey()`. The raw key is presented once by the Settings interface rather than saved for later retrieval in browser storage.

> **Implementation note:** Several pages (`Login`, `Register`, `ForgotPassword`, `ResetPassword`, `VerifyEmail`, `TwoFactorVerify`, `Layout`, `Header`, `Dashboard`, `Files`, `SharedFiles`, `Profile`, `Settings`, and the 2FA modals) still call `fetch("/api/...")` directly rather than using `apiRequest`. Additionally, `deleteSharedFile()` in `fileService.ts` checks for legacy `token`/`auth_token` keys in `localStorage` to attach a `Bearer` header alongside `credentials: "include"`; this is separate from the one-time display behavior for newly generated API keys.

---

#### Forms and Client-Side Validation

Client-side validation is implemented directly in form handlers and components before sending requests:

* **Login:** Trims email and requires non-empty email and password (`noValidate` on `<form>`).
* **Register:** Requires non-empty full name, email, password, and confirm password; enforces password length `8–32` characters, matching passwords, and acceptance of Terms/Privacy checkbox.
* **Forgot / Reset Password:** Requires non-empty email on forgot password; validates presence of `token` and `id` params, password length `8–32` characters, and password match on reset.
* **2FA Forms (`TwoFactorVerify`, `TwoFactorModal`, `TwoFactorDisableModal`):** Strips non-digit characters and requires an exact 6-digit numeric code (`^\d{6}$`).
* **Profile:** Enforces trimmed `fullName` length between `4` and `10` characters; email is `readOnly`/`disabled`; `sanitizeAvatarUrl()` accepts only `http://`, `https://`, `/`, or `data:image/` URLs.
* **Settings (Password Change):** Requires non-empty current password, new password `8–32` characters, and confirmation match.
* **Files & Upload:** `FileUpload.tsx` checks `file.size <= maxSizeBytes` (default `512 MiB`, `512 * 1024 * 1024`). `Dashboard.tsx` and `Files.tsx` also verify `storageUsed + file.size <= STORAGE_QUOTA` (`0.5 * 1024 * 1024 * 1024` = `512 MiB`) before uploading. Rename requires a non-empty trimmed filename.
* **Sharing (`SharedFiles.tsx`):** Requires a selected file, non-empty recipient email, and a valid future expiration date/time (`expiresDate > new Date()`).

---

#### File Management, Upload, Download, and Sharing

* **Dashboard ([`Dashboard.tsx`](src/frontend/src/pages/Dashboard.tsx)):** Loads up to `100` files via `listPublicFiles()`, displays stat cards (Total Files, Storage Used, Shared Items from `/api/auth/me`), an SVG circular storage-usage ring against `STORAGE_QUOTA` (`512 MiB`), and an embedded `FileUpload` dropzone.
* **My Files ([`Files.tsx`](src/frontend/src/pages/Files.tsx)):** Renders the user's files as `FileCard` tiles with modals for Upload, Rename (`PATCH /api/auth/files/:id`), and Delete confirmation (`DELETE /api/auth/files/:id`).
  * **Download:** Calls `downloadPublicFile(id)` (`GET /api/auth/files/:id/download`), wraps the returned `Blob` in an object URL, and triggers a programmatic `<a download>` click.
  * **Preview:** Creates a `Blob` object URL and opens it in a new browser tab (`window.open` with `opener = null`). If `downloadPublicFile` fails, `getFileBlobUrl` falls back to generating a plain-text metadata `Blob` (`File`, `Type`, `Size`).
  * **Upload progress caveat:** `FileUpload.tsx` uses `fetch()` via `uploadPublicFile()`, so its progress bar is simulated on a `150ms` interval (`20%` up to `85%`, then `100%` when the request settles) rather than reading real network upload bytes.
* **Shared Files ([`SharedFiles.tsx`](src/frontend/src/pages/SharedFiles.tsx)):** Provides `Shared with me` and `Shared by me` tabs (`GET /api/auth/shared/with-me`, `GET /api/auth/shared/by-me`), preview/download actions, share deletion (`DELETE /api/auth/shared/:shared`), and a Share modal (`POST /api/auth/files/:id/shares`) with file picker, inline file upload option, recipient email, expiration `datetime-local` input, and view-only notice. Note that inline upload inside `SharedFiles.tsx` (`handleModalUpload`) checks `FileUpload`'s per-file `maxSizeBytes` but does not run the cumulative `STORAGE_QUOTA` check.

---

#### Internationalization (i18n) and RTL Support

* **Languages:** Complete translation dictionaries (`354` lines each) in [`en.ts`](src/frontend/src/i18n/en.ts), [`fr.ts`](src/frontend/src/i18n/fr.ts), and [`ar.ts`](src/frontend/src/i18n/ar.ts), initialized with `"en"` fallback in [`src/frontend/src/i18n/index.ts`](src/frontend/src/i18n/index.ts).
* **Persistence & Sync:** Selected language is saved to `localStorage` under `app_language` and synchronized across tabs via the `window` `"storage"` event in [`LanguageProvider.tsx`](src/frontend/src/i18n/LanguageProvider.tsx).
* **RTL/LTR Mirroring:** Selecting `"ar"` calls `applyDocumentLanguage("ar")`, setting `document.documentElement.dir = "rtl"` and `lang = "ar"` (and `"ltr"` for `"en"` / `"fr"`). Components adapt using Tailwind `rtl:` modifiers (`Sidebar.tsx` border/mobile divider flip, `Input.tsx` icon padding, `FileCard.tsx` and `LanguageSwitcher.tsx` dropdown positioning), logical properties (`ms-auto`, `inset-inline-start`), `[dir="rtl"]` toggle slider rules in `index.css`, and explicit `dir="ltr"` wrappers on byte-size readouts in `Dashboard.tsx`.
* **Limitations:** Markdown document pages (`TermsOfService`, `PrivacyPolicy`, `PublicApiDoc`) render English markdown only, and a few isolated UI strings/labels remain hardcoded in English (e.g., `"API Documentation →"` in `Settings.tsx`, `"Manage your personal information and view account summary."` in `Profile.tsx`, `"Change language"` `aria-label` in `LanguageSwitcher.tsx`). `ForgotPassword`, `ResetPassword`, `VerifyEmail`, and the markdown pages do not include an inline `LanguageSwitcher` component (though they inherit the active language and direction).

---

#### UI Design System, Styling, Error Handling, and Loading States

* **Design System ([`src/frontend/src/index.css`](src/frontend/src/index.css)):** Light monochrome palette (`--bg: #f7f7f7`, `--surface: #ffffff`, `--text: #111111`, `--text-muted: #666666`, `--border: #e5e5e5`, `--button-bg: #111111`, `--danger: #b91c1c`) mapped into Tailwind v4 `@theme` tokens, paired with custom keyframe animations (`fadeIn`, `modalFadeIn`, `modalPopIn`, `dropdownFadeIn`, `lang-fade-in`, `spin`) and `@media (prefers-reduced-motion: reduce)` support.
* **Accessibility Caveat:** Semantic landmarks, ARIA roles (`dialog`, `alert`, `status`, `menu`, `radiogroup`), `aria-live="polite"`, and Escape handling are implemented, **but** `index.css` sets `outline: none` on `button:focus-visible` and `a:focus-visible` without defining a global replacement focus ring (only inputs change border color on `:focus`).
* **Loading & Error States:**
  * Page-level loading spinners with `role="status"` and `aria-live="polite"` in `Files.tsx` and `SharedFiles.tsx`; token-check loading message in `ResetPassword.tsx`; button disabled states and `Loader2` spinners across auth/modal forms.
  * Inline `role="alert"` banners, `ErrorMessage` component, retry buttons on fetch errors (`Files.tsx`, `SharedFiles.tsx`), avatar image `onError` cleanup (`Header.tsx`, `Profile.tsx`), and timed auto-clearing feedback messages (`Profile.tsx`, `Settings.tsx`, `FileUpload.tsx`).

---

### Backend

The backend is a Node.js and Express API in [`src/backend/`](src/backend/). It handles account authentication, email verification and password recovery, Google OAuth, TOTP two-factor authentication, profile settings, file operations, file sharing, API keys, and health checks. The frontend and API are served through Nginx; browser-to-Nginx traffic and Nginx-to-backend traffic use HTTPS in the Compose configuration.

#### Backend Technical Stack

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

#### Backend Routes and Security

| Route prefix | Purpose |
| :--- | :--- |
| `/api/auth` | Registration, login, Google OAuth, profile, 2FA, files, sharing, and API key management. |
| `/api` | Email verification and password recovery endpoints. |
| `/api/v1` | API-key-authenticated file listing, upload, metadata, rename, and deletion. |
| `/health` | Liveness (`/live`) and database readiness (`/ready`) probes. |

Passwords are hashed with bcrypt. Normal app authentication uses an HttpOnly JWT cookie; API keys are stored as hashes and scope file access to their owner. File and share operations check ownership or share permissions in backend code. Rate limits protect login, registration, recovery, TOTP, uploads, and the public API. Uploads are limited by Multer to 512 MiB per file and checked against an allowlist; binary content is checked against detected file signatures, and text/Markdown uploads are checked for valid UTF-8. The Nginx configuration currently sets `client_max_body_size 512M`, matching the configured Nginx request-body limit.

The backend also checks each owner's summed `Files.size_bytes` against the 512 MiB quota before saving a new file. That check is not protected by a per-user lock, so simultaneous uploads can race and exceed the limit slightly.

#### Backend Tests

Backend tests use Jest and Supertest. From the repository root, run them with:

```bash
npm test --prefix src/backend
```

Backend tests require a reachable PostgreSQL database configured for the test environment.


---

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
    Users ||--|| Api_keys : owns
    Users ||--|| Email_verification_tokens : has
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
| Legal and operational documentation | Privacy Policy, Terms of Service, public API documentation, and project/operations documents. | mowardan: frontend integration of the legal and public API documentation pages. Other documentation work was shared across the team. |

### Frontend status against project requirements

| Subject Requirement / Module | Frontend Status | Notes from Codebase |
| :--- | :--- | :--- |
| Frontend framework (React + TS + Vite) | **Implemented** | React 19, TypeScript, Vite, React Router (`src/frontend/`) |
| CSS framework & custom design system | **Implemented** | Tailwind CSS v4 + CSS token palette/typography (`index.css`), 12 reusable components, `lucide-react` icons, responsive mobile nav & grids |
| User management UI (auth, profile, OAuth, 2FA) | **Implemented** | Login, Register, VerifyEmail, ForgotPassword, ResetPassword, Google OAuth links, 2FA enroll/verify/disable, Profile (preset avatars), Settings |
| Client-side form & file validation | **Implemented** (partial on MIME) | Auth, 2FA, profile, share, rename, and size/quota checks implemented; `FileUpload` `acceptedTypes` prop is not passed by pages (MIME filtering is server-side) |
| File upload, download, rename, delete & sharing | **Implemented** (with caveats) | Integrated with `/api/auth/*`; upload progress bar is simulated; preview opens a Blob URL in a new tab (metadata text fallback on error); `SharedFiles` modal upload skips cumulative quota check |
| Public API key UI & API documentation | **Implemented** | Key generation with one-time reveal, revocation in `Settings.tsx`, and `/api-docs` documentation viewer |
| Multi-language i18n (3 languages: EN, FR, AR) | **Implemented** (minor gaps) | 3 translation files (`en.ts`, `fr.ts`, `ar.ts`); markdown legal/API docs and a few isolated UI strings/labels remain English-only |
| RTL language support (`ar`) | **Implemented** | `document.documentElement.dir`, `rtl:` layout/dropdown/input mirroring, logical CSS properties |
| Privacy Policy & Terms of Service pages | **Implemented** (partial navigation) | Substantive markdown pages at `/privacy` and `/terms`, linked from `Login` and `Register`, not linked inside the authenticated `Layout` shell |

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
| User activity analytics and insights dashboard | Minor | 1 | The dashboard summarizes the signed-in user's file count, storage used, and files shared with them, and visualizes storage consumption against the quota. | mowardan: frontend dashboard and data presentation; backend data endpoints are part of the backend team's work. |
| Right-to-left language support | Minor | 1 | Arabic sets the document direction to RTL, and layout, navigation, inputs, and menus include RTL-specific mirroring and adjustments. | mowardan: frontend RTL layout and presentation. |
| Monitoring with Prometheus and Grafana | Major | 2 | Compose starts Prometheus, Grafana, cAdvisor, and Node Exporter. Prometheus scrapes itself and both exporters; a Grafana dashboard JSON and monitoring documentation are present. The docs report alert testing and secured Grafana access, but some Grafana settings live in persistent host data rather than versioned provisioning files. | zael-mou: monitoring-stack integration, Grafana configuration, Prometheus integration, and persistence |

**Supported-module subtotal: 16 points** (4 Major modules = 8 points; 8 Minor modules = 8 points).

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

### Additional candidates that need completion or evaluation

| Subject module | Level | Points | Current implementation and gap |
| :--- | :--- | :--- | :--- |
| File upload and management | Minor | 1 | Upload, file type/signature and size checks, access control, preview/download, delete, and a visible progress indicator exist. The browser-side code checks file size, but callers do not pass `acceptedTypes`, and upload progress is simulated. The currently provided Nginx configuration sets `client_max_body_size 512M`; confirm that the effective ModSecurity request-body limits and any other proxy/container limits are aligned with this value in the running deployment. |
| Multiple languages | Minor | 1 | English, French, and Arabic dictionaries and a language switcher exist, but Markdown documents and some UI text remain English-only, so the requirement that all user-facing text be translatable is not met yet. |
| Health, status, backups, and disaster recovery | Minor | 1 | Backend and status services have health checks, the status page is included in Compose, and backup scripts plus a DR document exist. The module still lacks a repository-defined automated backup schedule; the full-backup script also references `scripts/backup.sh`, which is absent, so this combined module is not counted as complete. My contribution: zael-mou worked on backend health checks and backup/disaster-recovery procedures. |

The project does not implement the basic chat/friends system, game modules, advanced role-based permissions, organizations, advanced search, SSR, PWA, or data export/import modules listed in the subject. Do not count the user-interaction module based on profiles alone: its minimum requirements also include chat and friends.

The supported-module subtotal is 16 points, including the IV.5 Cybersecurity Major module. The three additional candidate rows total 3 points; if all are accepted after their documented gaps are resolved, the theoretical total would be 19 points. Candidate modules are not included in the current subtotal. Individual attribution is included where the team's task distribution and documented implementation support it.

---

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
- **Consistent API communication:** Added and used the shared `apiRequest<T>()` helper for compatible service requests to centralize cookie credentials, response parsing, and error handling. Some page-level requests still use `fetch` directly, as noted in the API Communication section.
- **Consistent multilingual and RTL behavior:** Integrated the English, French, and Arabic translations with dynamic document language/direction updates and RTL-aware styling so navigation, forms, and dialogs adapt to Arabic.

### hounejja

#### Authentication

- Implemented the backend authentication flows, including registration, login, user-data retrieval, 2fa step (totp mechanism using Qr code and authenticator apps like google and microsoft), and Google OAuth 2.0 sign-in.
- **Challenge and solution:** During Google OAuth implementation, I identified a potential CSRF vulnerability in the authentication flow. An attacker could attempt to manipulate the OAuth callback and trick the application into accepting an unauthorized authentication response

#### REST Public API

- Implemented the REST public API for file operations, including listing, retrieving, uploading, renaming, and deleting files with API-key authentication.
- **Challenge and solution:** Preventing API keys from accessing another user's files. I stored only SHA-256 hashes of API keys and scoped file operations to the owner ID resolved from the validated key.

### zael-mou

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

**Current limitation:** The team README's repository review identifies that the full-backup script references `scripts/backup.sh`, which is absent, and that an automated backup schedule is not yet defined in the repository. Therefore, the backup and disaster-recovery work is documented as an ongoing contribution, not as a fully completed and verified automated recovery system.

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

### AI Assistance

AI assistance was used in this collaboration to review and update technical documentation (the public API, architecture, disaster recovery, monitoring, and this backend section), and to review/debug backend authentication, validation, CI, and Vault configuration. Team members should add any other AI tools and project tasks used outside this collaboration so this disclosure covers the full project history. For my own work, I also used ChatGPT as a learning and troubleshooting assistant to understand Docker and Docker Compose, Linux cgroups, Prometheus, Grafana, cAdvisor, Node Exporter, health checks, shell scripting, backup/restore workflows, and backend file-expiration logic. I used it to discuss implementation approaches and investigate errors; I reviewed and tested the relevant project changes rather than treating generated explanations as proof that a feature worked.
