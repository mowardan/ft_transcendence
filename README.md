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
| mowardan | Developer |  Frontend |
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

## Team Information

### zael-mou

**Role:** DevOps / Infrastructure Engineer, with Backend Contributions.

**Responsibilities:**
- Contributed to Docker Compose infrastructure, service orchestration, networks, volumes, and health-check configuration.
- Configured and integrated the monitoring stack, including Prometheus, Grafana, cAdvisor, and Node Exporter.
- Worked on backend health checks and service-readiness verification.
- Contributed to file expiration enforcement and expired-file cleanup in the backend.
- Worked on backup and disaster-recovery scripts and procedures.

The other team members' roles and responsibilities should be added by those members so that this section accurately reflects their work.

## Project Management

The repository documentation provided for this README does not specify the team's task-distribution process, meeting schedule, project-management tools, or communication channels. These details should be completed by the team rather than inferred.

---

## Instructions

### Prerequisites
* **Docker** and **Docker Compose** (`docker compose`)
* **GNU Make**
* **Node.js 20.19+ or 22.12+** and **npm** 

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

---


---


### Feature and Module Attribution — zael-mou

The following project areas include my documented contributions:

| Area | My contribution |
| :--- | :--- |
| Monitoring | Prometheus/Grafana integration, cAdvisor and Node Exporter integration, Grafana persistence |
| Infrastructure | Docker Compose service configuration, networks, volumes, health-based dependencies, and mounts |
| Health checks | Backend liveness/readiness work, health-check tests, and Compose health-check integration |
| File expiration | Expiration filtering and download-access enforcement |
| Expired-file cleanup | Work on the backend cleanup service |
| Backups and disaster recovery | Backup scripting and procedures for database and persistent service data; automation/recovery gaps remain documented above |

This table records my contributions only. It does not assign the remaining features to specific teammates.

---

## Frontend

This section documents the Frontend architecture and my individual Frontend contributions (**mowardan**).

### 1. Frontend Technical Stack

| Technology | Version / Role | Use in this project |
| :--- | :--- | :--- |
| **React** | `^19.2.8` | Component-based SPA architecture using hooks and Context API. |
| **TypeScript** | `~6.0.2` | Static typing across pages, components, services, and API response models (`src/types/`). |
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

### 3. Individual Contribution – Frontend

* **Pages (`src/frontend/src/pages/`):** Implemented all 14 application pages: `Dashboard.tsx`, `Files.tsx`, `SharedFiles.tsx`, `Profile.tsx`, `Settings.tsx`, `Login.tsx`, `Register.tsx`, `VerifyEmail.tsx`, `ForgotPassword.tsx`, `ResetPassword.tsx`, `TwoFactorVerify.tsx`, `PublicApiDoc.tsx`, `PrivacyPolicy.tsx`, and `TermsOfService.tsx`.
* **Components (`src/frontend/src/components/`):** Built the reusable component library (`Button`, `Input`, `Modal`, `ErrorMessage`, `FileCard`, `FileUpload`, `Header`, `Sidebar`, `Layout`, `LanguageSwitcher`, `TwoFactorModal`, `TwoFactorDisableModal`).
* **API Integration & Services (`src/frontend/src/services/`):** Implemented `api.ts` (`apiRequest<T>()`), `authService.ts`, `fileService.ts`, and `userService.ts` to communicate with `/api/auth`, `/api`, and `/api/v1` using cookie-based (`credentials: 'include'`) requests and typed error handling.
* **Routing, State & i18n:** Configured client-side routing in `App.tsx`, language state and RTL direction switching via `LanguageContext.ts` / `LanguageProvider.tsx`, and helper utilities (`avatar.ts`, `fileSize.ts`).

### 4. Challenges and Solutions

* **Securing Public API key handling on the client:** Replaced `localStorage` persistence of generated API keys with a one-time display `Modal` in `Settings.tsx` so raw keys are shown only at creation time and never retained in browser storage.
* **Centralizing API communication:** Refactored `fileService.ts` to route compatible endpoints through the shared `apiRequest<T>()` helper in `api.ts`, eliminating duplicated `fetch` boilerplate and standardizing error/auth handling.
* **Consistent RTL & multi-language support:** Coordinated `i18next` dictionaries (`en`, `fr`, `ar`) with dynamic `document.documentElement.dir` updates and Tailwind `rtl:` utilities so navigation, inputs, and modals mirror cleanly in Arabic.

---

## Backend

The backend is a Node.js and Express API in [`src/backend/`](src/backend/). It handles account authentication, email verification and password recovery, Google OAuth, TOTP two-factor authentication, profile settings, file operations, file sharing, API keys, and health checks. The frontend and API are served through Nginx; browser-to-Nginx traffic and Nginx-to-backend traffic use HTTPS in the Compose configuration.

### Frontend

This section documents the Frontend architecture and my individual Frontend contributions (**mowardan**).

### 1. Frontend Technical Stack

| Technology | Version / Role | Use in this project |
| :--- | :--- | :--- |
| **React** | `^19.2.8` | Component-based SPA architecture using hooks and Context API. |
| **TypeScript** | `~6.0.2` | Static typing across pages, components, services, and API response models (`src/types/`). |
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
| **File Management** | Upload with client-side size/type validation and progress indicator, file listing, preview, download, rename, and deletion. | **mowardan** (Frontend); *collaborative validation updates with houssam142* |
| **Controlled File Sharing** | Share files by recipient email with expiration timestamps, and manage *Shared with me* / *Shared by me* views with revoke actions. | **mowardan** (Individual) |
| **Profile & Settings** | Profile editing, avatar upload/display, password update, email notification toggle, 2FA management, and one-time Public API Key generation/revocation modal. | **mowardan** (Individual) |
| **Internationalization (i18n) & RTL** | Full UI translation in English, French, and Arabic (`en.ts`, `fr.ts`, `ar.ts`), language switcher, and automatic `dir="rtl"` layout mirroring. | **mowardan** (Individual) |
| **Public API Docs & Legal Pages** | Localized `/api-docs` interactive documentation page, Privacy Policy (`/privacy-policy`), and Terms of Service (`/terms-of-service`). | **mowardan** (Individual) |
| **Custom Design System** | Reusable UI primitives (`Button`, `Input`, `Modal`, `FileCard`, `FileUpload`, `ErrorMessage`, `Header`, `Sidebar`, `Layout`, `LanguageSwitcher`). | **mowardan** (Individual) |

### 3. Individual Contribution – Frontend

* **Pages (`src/frontend/src/pages/`):** Implemented all 14 application pages: `Dashboard.tsx`, `Files.tsx`, `SharedFiles.tsx`, `Profile.tsx`, `Settings.tsx`, `Login.tsx`, `Register.tsx`, `VerifyEmail.tsx`, `ForgotPassword.tsx`, `ResetPassword.tsx`, `TwoFactorVerify.tsx`, `PublicApiDoc.tsx`, `PrivacyPolicy.tsx`, and `TermsOfService.tsx`.
* **Components (`src/frontend/src/components/`):** Built the reusable component library (`Button`, `Input`, `Modal`, `ErrorMessage`, `FileCard`, `FileUpload`, `Header`, `Sidebar`, `Layout`, `LanguageSwitcher`, `TwoFactorModal`, `TwoFactorDisableModal`).
* **API Integration & Services (`src/frontend/src/services/`):** Implemented `api.ts` (`apiRequest<T>()`), `authService.ts`, `fileService.ts`, and `userService.ts` to communicate with `/api/auth`, `/api`, and `/api/v1` using cookie-based (`credentials: 'include'`) requests and typed error handling.
* **Routing, State & i18n:** Configured client-side routing in `App.tsx`, language state and RTL direction switching via `LanguageContext.ts` / `LanguageProvider.tsx`, and helper utilities (`avatar.ts`, `fileSize.ts`).

### 4. Challenges and Solutions

* **Preventing `useEffect` render loops in `SharedFiles`:** Resolving unstable dependency references in `SharedFiles.tsx` that triggered repeated fetch cycles, by stabilizing callbacks and separating data-loading effects.
* **Securing Public API key handling on the client:** Replaced `localStorage` persistence of generated API keys with a one-time display `Modal` in `Settings.tsx` so raw keys are shown only at creation time and never retained in browser storage.
* **Centralizing API communication:** Refactored `fileService.ts` to route compatible endpoints through the shared `apiRequest<T>()` helper in `api.ts`, eliminating duplicated `fetch` boilerplate and standardizing error/auth handling.
* **Consistent RTL & multi-language support:** Coordinated `i18next` dictionaries (`en`, `fr`, `ar`) with dynamic `document.documentElement.dir` updates and Tailwind `rtl:` utilities so navigation, inputs, and modals mirror cleanly in Arabic.

---

## Backend Technical Stack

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

### Frontend

This section documents the Frontend architecture and my individual Frontend contributions (**mowardan**).

### 1. Frontend Technical Stack

| Technology | Version / Role | Use in this project |
| :--- | :--- | :--- |
| **React** | `^19.2.8` | Component-based SPA architecture using hooks and Context API. |
| **TypeScript** | `~6.0.2` | Static typing across pages, components, services, and API response models (`src/types/`). |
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
| **File Management** | Upload with client-side size/type validation and progress indicator, file listing, preview, download, rename, and deletion. | **mowardan** (Frontend); *collaborative validation updates with houssam142* |
| **Controlled File Sharing** | Share files by recipient email with expiration timestamps, and manage *Shared with me* / *Shared by me* views with revoke actions. | **mowardan** (Individual) |
| **Profile & Settings** | Profile editing, avatar upload/display, password update, email notification toggle, 2FA management, and one-time Public API Key generation/revocation modal. | **mowardan** (Individual) |
| **Internationalization (i18n) & RTL** | Full UI translation in English, French, and Arabic (`en.ts`, `fr.ts`, `ar.ts`), language switcher, and automatic `dir="rtl"` layout mirroring. | **mowardan** (Individual) |
| **Public API Docs & Legal Pages** | Localized `/api-docs` interactive documentation page, Privacy Policy (`/privacy-policy`), and Terms of Service (`/terms-of-service`). | **mowardan** (Individual) |
| **Custom Design System** | Reusable UI primitives (`Button`, `Input`, `Modal`, `FileCard`, `FileUpload`, `ErrorMessage`, `Header`, `Sidebar`, `Layout`, `LanguageSwitcher`). | **mowardan** (Individual) |

### 3. Individual Contribution – Frontend

* **Pages (`src/frontend/src/pages/`):** Implemented all 14 application pages: `Dashboard.tsx`, `Files.tsx`, `SharedFiles.tsx`, `Profile.tsx`, `Settings.tsx`, `Login.tsx`, `Register.tsx`, `VerifyEmail.tsx`, `ForgotPassword.tsx`, `ResetPassword.tsx`, `TwoFactorVerify.tsx`, `PublicApiDoc.tsx`, `PrivacyPolicy.tsx`, and `TermsOfService.tsx`.
* **Components (`src/frontend/src/components/`):** Built the reusable component library (`Button`, `Input`, `Modal`, `ErrorMessage`, `FileCard`, `FileUpload`, `Header`, `Sidebar`, `Layout`, `LanguageSwitcher`, `TwoFactorModal`, `TwoFactorDisableModal`).
* **API Integration & Services (`src/frontend/src/services/`):** Implemented `api.ts` (`apiRequest<T>()`), `authService.ts`, `fileService.ts`, and `userService.ts` to communicate with `/api/auth`, `/api`, and `/api/v1` using cookie-based (`credentials: 'include'`) requests and typed error handling.
* **Routing, State & i18n:** Configured client-side routing in `App.tsx`, language state and RTL direction switching via `LanguageContext.ts` / `LanguageProvider.tsx`, and helper utilities (`avatar.ts`, `fileSize.ts`).

### 4. Challenges and Solutions

* **Preventing `useEffect` render loops in `SharedFiles`:** Resolving unstable dependency references in `SharedFiles.tsx` that triggered repeated fetch cycles, by stabilizing callbacks and separating data-loading effects.
* **Securing Public API key handling on the client:** Replaced `localStorage` persistence of generated API keys with a one-time display `Modal` in `Settings.tsx` so raw keys are shown only at creation time and never retained in browser storage.
* **Centralizing API communication:** Refactored `fileService.ts` to route compatible endpoints through the shared `apiRequest<T>()` helper in `api.ts`, eliminating duplicated `fetch` boilerplate and standardizing error/auth handling.
* **Consistent RTL & multi-language support:** Coordinated `i18next` dictionaries (`en`, `fr`, `ar`) with dynamic `document.documentElement.dir` updates and Tailwind `rtl:` utilities so navigation, inputs, and modals mirror cleanly in Arabic.

---

## Backend Routes and Security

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

### Frontend

This section documents the Frontend architecture and my individual Frontend contributions (**mowardan**).

### 1. Frontend Technical Stack

| Technology | Version / Role | Use in this project |
| :--- | :--- | :--- |
| **React** | `^19.2.8` | Component-based SPA architecture using hooks and Context API. |
| **TypeScript** | `~6.0.2` | Static typing across pages, components, services, and API response models (`src/types/`). |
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
| **File Management** | Upload with client-side size/type validation and progress indicator, file listing, preview, download, rename, and deletion. | **mowardan** (Frontend); *collaborative validation updates with houssam142* |
| **Controlled File Sharing** | Share files by recipient email with expiration timestamps, and manage *Shared with me* / *Shared by me* views with revoke actions. | **mowardan** (Individual) |
| **Profile & Settings** | Profile editing, avatar upload/display, password update, email notification toggle, 2FA management, and one-time Public API Key generation/revocation modal. | **mowardan** (Individual) |
| **Internationalization (i18n) & RTL** | Full UI translation in English, French, and Arabic (`en.ts`, `fr.ts`, `ar.ts`), language switcher, and automatic `dir="rtl"` layout mirroring. | **mowardan** (Individual) |
| **Public API Docs & Legal Pages** | Localized `/api-docs` interactive documentation page, Privacy Policy (`/privacy-policy`), and Terms of Service (`/terms-of-service`). | **mowardan** (Individual) |
| **Custom Design System** | Reusable UI primitives (`Button`, `Input`, `Modal`, `FileCard`, `FileUpload`, `ErrorMessage`, `Header`, `Sidebar`, `Layout`, `LanguageSwitcher`). | **mowardan** (Individual) |

### 3. Individual Contribution – Frontend

* **Pages (`src/frontend/src/pages/`):** Implemented all 14 application pages: `Dashboard.tsx`, `Files.tsx`, `SharedFiles.tsx`, `Profile.tsx`, `Settings.tsx`, `Login.tsx`, `Register.tsx`, `VerifyEmail.tsx`, `ForgotPassword.tsx`, `ResetPassword.tsx`, `TwoFactorVerify.tsx`, `PublicApiDoc.tsx`, `PrivacyPolicy.tsx`, and `TermsOfService.tsx`.
* **Components (`src/frontend/src/components/`):** Built the reusable component library (`Button`, `Input`, `Modal`, `ErrorMessage`, `FileCard`, `FileUpload`, `Header`, `Sidebar`, `Layout`, `LanguageSwitcher`, `TwoFactorModal`, `TwoFactorDisableModal`).
* **API Integration & Services (`src/frontend/src/services/`):** Implemented `api.ts` (`apiRequest<T>()`), `authService.ts`, `fileService.ts`, and `userService.ts` to communicate with `/api/auth`, `/api`, and `/api/v1` using cookie-based (`credentials: 'include'`) requests and typed error handling.
* **Routing, State & i18n:** Configured client-side routing in `App.tsx`, language state and RTL direction switching via `LanguageContext.ts` / `LanguageProvider.tsx`, and helper utilities (`avatar.ts`, `fileSize.ts`).

### 4. Challenges and Solutions

* **Preventing `useEffect` render loops in `SharedFiles`:** Resolving unstable dependency references in `SharedFiles.tsx` that triggered repeated fetch cycles, by stabilizing callbacks and separating data-loading effects.
* **Securing Public API key handling on the client:** Replaced `localStorage` persistence of generated API keys with a one-time display `Modal` in `Settings.tsx` so raw keys are shown only at creation time and never retained in browser storage.
* **Centralizing API communication:** Refactored `fileService.ts` to route compatible endpoints through the shared `apiRequest<T>()` helper in `api.ts`, eliminating duplicated `fetch` boilerplate and standardizing error/auth handling.
* **Consistent RTL & multi-language support:** Coordinated `i18next` dictionaries (`en`, `fr`, `ar`) with dynamic `document.documentElement.dir` updates and Tailwind `rtl:` utilities so navigation, inputs, and modals mirror cleanly in Arabic.

---

## Backend Tests

Backend tests use Jest and Supertest. From the repository root, run them with:

```bash
npm test --prefix src/backend
```

Backend tests require a reachable PostgreSQL database configured for the test environment.


---

## Infrastructure, Monitoring, and Operations

The application is orchestrated with Docker Compose. Its infrastructure includes the Nginx reverse proxy and WAF, backend, frontend, PostgreSQL, Vault, monitoring services, and status page.

### Monitoring Stack

The monitoring stack consists of:
- **Prometheus:** Collects metrics from configured targets.
- **cAdvisor:** Exposes container resource metrics.
- **Node Exporter:** Exposes host-level system metrics.
- **Grafana:** Uses Prometheus as a data source to visualize metrics through dashboards.

Prometheus is configured to scrape itself and the exporters. Grafana is integrated with Prometheus and uses persistent storage so its data can survive container recreation.

### My Infrastructure Contributions

I worked on integrating and configuring the monitoring services in Docker Compose, connecting Grafana to Prometheus, and configuring Grafana persistence. I also worked with Docker networks, named volumes, service dependencies, health checks, and container mounts while integrating and troubleshooting the infrastructure.

### Health Checks

The backend exposes liveness and database-readiness endpoints under `/health` (`/health/live` and `/health/ready`). PostgreSQL and backend health checks are also used in the Compose configuration to express service readiness and dependencies. I contributed to the backend health-check implementation, its tests, and its integration with Docker Compose.

---

### 1. Docker Compose and Infrastructure

- Worked on the Docker Compose configuration and orchestration of application and monitoring services.
- Configured and investigated Docker networks and persistent named volumes.
- Worked with service dependencies and `depends_on` conditions based on service health.
- Investigated container mounts, permissions, and resource visibility needed by monitoring services.

### 2. Monitoring and Grafana

- Integrated Prometheus, Grafana, cAdvisor, and Node Exporter into the monitoring stack.
- Configured Grafana as a service in Docker Compose and connected it to Prometheus as a data source.
- Configured persistent Grafana storage.
- Checked Prometheus targets and verified communication between the monitoring components.
- Studied and troubleshot the metrics pipeline, including the distinction between host-level and container-level metrics.

### 3. Backend Health Checks

- Worked on backend liveness and readiness endpoints.
- Contributed to PostgreSQL and backend health-check configuration.
- Connected service health conditions to Docker Compose dependencies.
- Worked on backend health-check tests.

### 4. File Expiration and Cleanup

- Worked on the backend logic that uses `expires_at` to determine whether a file is still accessible.
- Contributed to filtering expired files from file-listing and file-retrieval operations.
- Worked on enforcing expiration restrictions during file downloads through the file-access service.
- Worked on the expired-file cleanup service in `services/fileCleanupService.js`.

The repository contains the cleanup service, but this README does not claim that every cleanup path or scheduled execution has been fully validated.

### 5. Backup and Disaster Recovery

- Worked on shell scripts and procedures for backing up PostgreSQL data and global objects.
- Worked on including persistent Grafana and Prometheus data, uploaded files, and relevant project configuration in backup archives.
- Worked on archive handling, backup validation, retention logic, and cron-based scheduling.
- Studied and worked through database restoration procedures.

**Current limitation:** The team README's repository review identifies that the full-backup script references `scripts/backup.sh`, which is absent, and that an automated backup schedule is not yet defined in the repository. Therefore, the backup and disaster-recovery work is documented as an ongoing contribution, not as a fully completed and verified automated recovery system.

### Challenges and How I Addressed Them

- **Understanding container metrics:** I studied cgroups, container resource information, and exporter metrics to understand how cAdvisor and Node Exporter expose different types of resource data to Prometheus.
- **Persistent data in Docker:** I investigated the difference between named volumes and bind mounts, and how persistent data is shared with containers.
- **Service readiness:** I worked with health checks and Compose dependency conditions to distinguish a running container from a service that is ready.
- **Backup reliability:** I worked through the handling of database dumps, named volumes, archive creation, retention, and restoration considerations.

---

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
| Monitoring with Prometheus and Grafana | Major | 2 | Compose starts Prometheus, Grafana, cAdvisor, and Node Exporter. Prometheus scrapes itself and both exporters; a Grafana dashboard JSON and monitoring documentation are present. The docs report alert testing and secured Grafana access, but some Grafana settings live in persistent host data rather than versioned provisioning files. | zael-mou: monitoring-stack integration, Grafana configuration, Prometheus integration, and persistence; add any other contributors if applicable |

**Supported-module subtotal: 14 points** (3 Major modules = 6 points; 8 Minor modules = 8 points).

### Additional candidates that need completion or evaluation

| Subject module | Level | Points | Current implementation and gap |
| :--- | :--- | :--- | :--- |
| File upload and management | Minor | 1 | Upload, file type/signature and size checks, access control, preview/download, delete, and a visible progress indicator exist. The browser-side code checks file size, but callers do not pass `acceptedTypes`, and upload progress is simulated. The reverse proxy also limits request bodies to 10 MiB. Confirm whether the evaluator accepts these gaps. |
| Multiple languages | Minor | 1 | English, French, and Arabic dictionaries and a language switcher exist, but Markdown documents and some UI text remain English-only, so the requirement that all user-facing text be translatable is not met yet. |
| WAF/ModSecurity plus Vault | Major | 2 | ModSecurity and Vault configuration exist. A live backend-container check confirms AppRole login and database/SMTP secret reads succeed, but the backend is unhealthy because Sequelize and Nodemailer receive unresolved Promises as passwords. Keep this module uncounted until the backend resolves and uses the Vault values successfully. |
| Health, status, backups, and disaster recovery | Minor | 1 | Backend and status services have health checks, the status page is included in Compose, and backup scripts plus a DR document exist. The module still lacks a repository-defined automated backup schedule; the full-backup script also references `scripts/backup.sh`, which is absent, so this combined module is not counted as complete. My contribution: zael-mou worked on backend health checks and backup/disaster-recovery procedures. |

The project does not implement the basic chat/friends system, game modules, advanced role-based permissions, organizations, advanced search, SSR, PWA, or data export/import modules listed in the subject. Do not count the user-interaction module based on profiles alone: its minimum requirements also include chat and friends.

The subtotal above does not include candidates. The remaining candidate rows add up to 5 points; if every one were accepted, the theoretical total would be 19. Several have explicit implementation gaps and should not be presented as completed without resolving or discussing them. The repository does not reliably identify which member implemented each module, so replace the team-level attribution with actual assignments from the team's records before submission.

---

## Individual Contributions

### hounejja

#### Authentication

- Implemented the backend authentication flows, including registration, login, user-data retrieval, 2fa step (totp mechanism using Qr code and authenticator apps like google and microsoft), and Google OAuth 2.0 sign-in.
- **Challenge and solution:** During Google OAuth implementation, I identified a potential CSRF vulnerability in the authentication flow. An attacker could attempt to manipulate the OAuth callback and trick the application into accepting an unauthorized authentication response

#### REST Public API

- Implemented the REST public API for file operations, including listing, retrieving, uploading, renaming, and deleting files with API-key authentication.
- **Challenge and solution:** Preventing API keys from accessing another user's files. I stored only SHA-256 hashes of API keys and scoped file operations to the owner ID resolved from the validated key.

### zael-mou

My work focused primarily on DevOps, infrastructure, monitoring, service reliability, and selected backend functionality. The following items describe my individual contributions; they do not imply that I was the only person involved in the overall project.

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

AI assistance was used in this collaboration to review and update technical documentation (the public API, architecture, disaster recovery, monitoring, and this backend section), and to review/debug backend authentication, validation, CI, and Vault configuration. Team members should add any other AI tools and project tasks used outside this collaboration so this disclosure covers the full project history. For my own work, I also used ChatGPT as a learning and troubleshooting assistant to understand Docker and Docker Compose, Linux cgroups, Prometheus, Grafana, cAdvisor, Node Exporter, health checks, shell scripting, backup/restore workflows, and backend file-expiration logic. I used it to discuss implementation approaches and investigate errors; I reviewed and tested the relevant project changes rather than treating generated explanations as proof that a feature worked.
