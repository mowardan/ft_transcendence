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

TypeScript is configured in [`src/frontend/tsconfig.app.json`](src/frontend/tsconfig.app.json) targeting `ES2023` with strict checks (`noUnusedLocals`, `noUnusedParameters`, `verbatimModuleSyntax`, `erasableSyntaxOnly`) and an `@/*` alias pointing to `./src/*` (mirrored in [`src/frontend/vite.config.ts`](src/frontend/vite.config.ts)).

#### Local Development Commands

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

### Project Structure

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

### Architecture, Entry Point, and Routing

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

### Pages and Reusable Components

#### Reusable Components ([`src/frontend/src/components/`](src/frontend/src/components/))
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

#### Legal & Documentation Pages
* [`TermsOfService.tsx`](src/frontend/src/pages/TermsOfService.tsx), [`PrivacyPolicy.tsx`](src/frontend/src/pages/PrivacyPolicy.tsx), and [`PublicApiDoc.tsx`](src/frontend/src/pages/PublicApiDoc.tsx) import local Markdown files (`?raw`) from [`src/frontend/docs/`](src/frontend/docs/) and render them with `react-markdown` and `remark-gfm`.
* Links to `/terms` and `/privacy` are provided in the footer and agreement text of [`Login.tsx`](src/frontend/src/pages/Login.tsx) and [`Register.tsx`](src/frontend/src/pages/Register.tsx).

---

### Authentication and Account Management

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
* **Settings ([`Settings.tsx`](src/frontend/src/pages/Settings.tsx)):** Manages 2FA enable/disable modals, password updates (`PATCH /api/auth/update-password`), email notification preference toggle (`PATCH /api/auth/email-notif`), and public API key generation/reveal/copy/revocation (`POST /api/auth/api-key/generate`, `DELETE /api/auth/api-key/revoke/:id`), storing the generated key/ID scoped by user identifier in `localStorage`.
* **Logout ([`Sidebar.tsx`](src/frontend/src/components/Sidebar.tsx)):** Calls `POST /api/auth/logout`, clears stored API keys and user metadata from `localStorage`, and navigates to `/login`.

---

### State Management, Hooks, and Context API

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

### API Communication

API helpers live under [`src/frontend/src/services/`](src/frontend/src/services/):

* **`api.ts`**: Exports `apiRequest<T>(endpoint, options)` which prepends `import.meta.env.VITE_API_URL || ""`, sets `credentials: "include"` and `Content-Type: application/json`, parses error messages (`data.message`, `data.msg`, or `data.errors[0].msg`), and handles `204 No Content`.
* **`authService.ts`**: `resendVerification()`, `logout()`.
* **`userService.ts`**: `updateProfile()`, `changePassword()`, `updateAvatar()`, `updateEmailNotification()`.
* **`fileService.ts`**:
  * File operations: `listPublicFiles()`, `uploadPublicFile()` (`FormData` multipart upload), `updatePublicFilename()`, `deletePublicFile()`, `downloadPublicFile()` (returns `Blob`).
  * Sharing operations: `getSharedWithMe()`, `getSharedByMe()`, `createFileShare()`, `deleteSharedFile()`.
  * API key storage and lifecycle: `generateApiKey()`, `revokeApiKey()`, `getStoredApiKey()`, `getStoredApiId()`, `clearStoredApiKey()`.

> **Implementation note:** Several pages (`Login`, `Register`, `ForgotPassword`, `ResetPassword`, `VerifyEmail`, `TwoFactorVerify`, `Layout`, `Header`, `Dashboard`, `Files`, `SharedFiles`, `Profile`, `Settings`, and the 2FA modals) still call `fetch("/api/...")` directly rather than using `apiRequest`. Additionally, `deleteSharedFile()` in `fileService.ts` checks for legacy `token`/`auth_token` keys in `localStorage` to attach a `Bearer` header alongside `credentials: "include"`.

---

### Forms and Client-Side Validation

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

### File Management, Upload, Download, and Sharing

* **Dashboard ([`Dashboard.tsx`](src/frontend/src/pages/Dashboard.tsx)):** Loads up to `100` files via `listPublicFiles()`, displays stat cards (Total Files, Storage Used, Shared Items from `/api/auth/me`), an SVG circular storage-usage ring against `STORAGE_QUOTA` (`512 MiB`), and an embedded `FileUpload` dropzone.
* **My Files ([`Files.tsx`](src/frontend/src/pages/Files.tsx)):** Renders the user's files as `FileCard` tiles with modals for Upload, Rename (`PATCH /api/auth/files/:id`), and Delete confirmation (`DELETE /api/auth/files/:id`).
  * **Download:** Calls `downloadPublicFile(id)` (`GET /api/auth/files/:id/download`), wraps the returned `Blob` in an object URL, and triggers a programmatic `<a download>` click.
  * **Preview:** Creates a `Blob` object URL and opens it in a new browser tab (`window.open` with `opener = null`). If `downloadPublicFile` fails, `getFileBlobUrl` falls back to generating a plain-text metadata `Blob` (`File`, `Type`, `Size`).
  * **Upload progress caveat:** `FileUpload.tsx` uses `fetch()` via `uploadPublicFile()`, so its progress bar is simulated on a `150ms` interval (`20%` up to `85%`, then `100%` when the request settles) rather than reading real network upload bytes.
* **Shared Files ([`SharedFiles.tsx`](src/frontend/src/pages/SharedFiles.tsx)):** Provides `Shared with me` and `Shared by me` tabs (`GET /api/auth/shared/with-me`, `GET /api/auth/shared/by-me`), preview/download actions, share deletion (`DELETE /api/auth/shared/:shared`), and a Share modal (`POST /api/auth/files/:id/shares`) with file picker, inline file upload option, recipient email, expiration `datetime-local` input, and view-only notice. Note that inline upload inside `SharedFiles.tsx` (`handleModalUpload`) checks `FileUpload`'s per-file `maxSizeBytes` but does not run the cumulative `STORAGE_QUOTA` check.

---

### Internationalization (i18n) and RTL Support

* **Languages:** Complete translation dictionaries (`354` lines each) in [`en.ts`](src/frontend/src/i18n/en.ts), [`fr.ts`](src/frontend/src/i18n/fr.ts), and [`ar.ts`](src/frontend/src/i18n/ar.ts), initialized with `"en"` fallback in [`src/frontend/src/i18n/index.ts`](src/frontend/src/i18n/index.ts).
* **Persistence & Sync:** Selected language is saved to `localStorage` under `app_language` and synchronized across tabs via the `window` `"storage"` event in [`LanguageProvider.tsx`](src/frontend/src/i18n/LanguageProvider.tsx).
* **RTL/LTR Mirroring:** Selecting `"ar"` calls `applyDocumentLanguage("ar")`, setting `document.documentElement.dir = "rtl"` and `lang = "ar"` (and `"ltr"` for `"en"` / `"fr"`). Components adapt using Tailwind `rtl:` modifiers (`Sidebar.tsx` border/mobile divider flip, `Input.tsx` icon padding, `FileCard.tsx` and `LanguageSwitcher.tsx` dropdown positioning), logical properties (`ms-auto`, `inset-inline-start`), `[dir="rtl"]` toggle slider rules in `index.css`, and explicit `dir="ltr"` wrappers on byte-size readouts in `Dashboard.tsx`.
* **Limitations:** Markdown document pages (`TermsOfService`, `PrivacyPolicy`, `PublicApiDoc`) render English markdown only, and a few isolated UI strings/labels remain hardcoded in English (e.g., `"API Documentation →"` in `Settings.tsx`, `"Manage your personal information and view account summary."` in `Profile.tsx`, `"Change language"` `aria-label` in `LanguageSwitcher.tsx`). `ForgotPassword`, `ResetPassword`, `VerifyEmail`, and the markdown pages do not include an inline `LanguageSwitcher` component (though they inherit the active language and direction).

---

### UI Design System, Styling, Error Handling, and Loading States

* **Design System ([`src/frontend/src/index.css`](src/frontend/src/index.css)):** Light monochrome palette (`--bg: #f7f7f7`, `--surface: #ffffff`, `--text: #111111`, `--text-muted: #666666`, `--border: #e5e5e5`, `--button-bg: #111111`, `--danger: #b91c1c`) mapped into Tailwind v4 `@theme` tokens, paired with custom keyframe animations (`fadeIn`, `modalFadeIn`, `modalPopIn`, `dropdownFadeIn`, `lang-fade-in`, `spin`) and `@media (prefers-reduced-motion: reduce)` support.
* **Accessibility Caveat:** Semantic landmarks, ARIA roles (`dialog`, `alert`, `status`, `menu`, `radiogroup`), `aria-live="polite"`, and Escape handling are implemented, **but** `index.css` sets `outline: none` on `button:focus-visible` and `a:focus-visible` without defining a global replacement focus ring (only inputs change border color on `:focus`).
* **Loading & Error States:**
  * Page-level loading spinners with `role="status"` and `aria-live="polite"` in `Files.tsx` and `SharedFiles.tsx`; token-check loading message in `ResetPassword.tsx`; button disabled states and `Loader2` spinners across auth/modal forms.
  * Inline `role="alert"` banners, `ErrorMessage` component, retry buttons on fetch errors (`Files.tsx`, `SharedFiles.tsx`), avatar image `onError` cleanup (`Header.tsx`, `Profile.tsx`), and timed auto-clearing feedback messages (`Profile.tsx`, `Settings.tsx`, `FileUpload.tsx`).

---

### Frontend Status vs. Project Subject Requirements

| Subject Requirement / Module | Frontend Status | Notes from Codebase |
| :--- | :--- | :--- |
| Frontend framework (React + TS + Vite) | **Implemented** | React 19, TypeScript, Vite, React Router (`src/frontend/`) |
| CSS framework & custom design system | **Implemented** | Tailwind CSS v4 + CSS token palette/typography (`index.css`), 12 reusable components, `lucide-react` icons, responsive mobile nav & grids |
| User management UI (auth, profile, OAuth, 2FA) | **Implemented** | Login, Register, VerifyEmail, ForgotPassword, ResetPassword, Google OAuth links, 2FA enroll/verify/disable, Profile (preset avatars), Settings |
| Client-side form & file validation | **Implemented** (partial on MIME) | Auth, 2FA, profile, share, rename, and size/quota checks implemented; `FileUpload` `acceptedTypes` prop is not passed by pages (MIME filtering is server-side) |
| File upload, download, rename, delete & sharing | **Implemented** (with caveats) | Integrated with `/api/auth/*`; upload progress bar is simulated; preview opens a Blob URL in a new tab (metadata text fallback on error); `SharedFiles` modal upload skips cumulative quota check |
| Public API key UI & API documentation | **Implemented** | Key generate/reveal/copy/revoke in `Settings.tsx` + `/api-docs` markdown viewer |
| Multi-language i18n (3 languages: EN, FR, AR) | **Implemented** (minor gaps) | 3 translation files (`en.ts`, `fr.ts`, `ar.ts`); markdown legal/API docs and a few isolated UI strings/labels remain English-only |
| RTL language support (`ar`) | **Implemented** | `document.documentElement.dir`, `rtl:` layout/dropdown/input mirroring, logical CSS properties |
| Privacy Policy & Terms of Service pages | **Implemented** (partial navigation) | Substantive markdown pages at `/privacy` and `/terms`, linked from `Login` and `Register`, not linked inside the authenticated `Layout` shell |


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
