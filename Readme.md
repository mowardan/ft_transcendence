> **Current status:** This repository includes the frontend, backend, PostgreSQL, and a local Vault service. The steps below describe the development Compose setup; they are not a production deployment guide.

## Local backend and Vault setup

The default `make` target starts the development stack and bootstraps Vault before starting the backend.

1. Copy the environment template and set at least the PostgreSQL values:

   ```bash
   cp .env.example .env
   ```

   Set non-empty `POSTGRES_USER`, `POSTGRES_PASSWORD`, and `POSTGRES_DB` values in `.env`. Add any application credentials needed for the features you plan to demo.

2. Build and start the project:

   ```bash
   make
   ```

   On a new, empty `vault_data` volume, the setup initializes a **development-only** Vault, unseals it, enables AppRole, configures the backend read policy, creates the `backend` role, and stores the PostgreSQL connection settings at `secret/backend/database`. The backend receives its RoleID and SecretID as local Docker secrets and loads its database configuration from Vault before running migrations.

   Recovery material and generated AppRole files are stored under the ignored `runtime-secrets/` directory with restrictive file permissions. Keep that directory private and never commit or share its contents. This automatic local setup uses a single unseal share and a locally stored root token for convenience; do not use it as a production Vault design.

   If your Vault volume was already initialized manually and has no saved bootstrap state, the first interactive `make` asks for its existing root token and the required unseal shares, then stores them locally. This adopts the existing Vault without wiping it. If you do not have those credentials, stop and ask the Vault administrator; do not delete the volume to get past the prompt.

3. Check that the backend can read the database secret without printing its values:

   ```bash
   make vault-test
   ```

4. Stop and start the project without deleting its data:

   ```bash
   make down
   make
   ```

   The named `vault_data` volume persists across normal stops and container rebuilds. `make fclean` is destructive: it removes this Compose project's named volumes, including Vault and PostgreSQL data. Running `make` afterward creates a fresh development Vault and cannot restore secrets that were only in the deleted volume.

Each teammate runs this setup on their own computer and gets a separate local Vault. Git does not synchronize Docker volumes; provide required development secret values through your team's approved secure method, not by sharing Vault root tokens, unseal material, or AppRole SecretIDs.

## 1. Goal

The frontend provides a simple, responsive interface for secure file sharing.

Frontend responsibilities:
- UI/UX
- Navigation and pages
- File selection and metadata display
- Client-side validation
- Responsive design
- Internationalization
- Browser compatibility
- Frontend testing
- Backend API integration later

The frontend is **not the security boundary**. Authentication, authorization, server-side validation, access control, rate limiting, secure storage, and other security controls must be enforced by the backend.

## 2. Current Status

### Implemented
- React + TypeScript + Vite
- React Router
- Header, sidebar, layout
- Login and register pages
- Dashboard
- My Files
- Shared Files
- Profile
- Settings
- Reusable Button, Input, Card, Modal, FileCard, FileUpload, Loading and ErrorMessage components
- Real browser `File` object handling
- Real filename, size and MIME type display
- Responsive layout
- Clean, semantic HTML

### Not connected yet
- Backend API
- Real authentication
- Database
- Persistent file storage
- Real upload/download
- Real sharing/deletion
- Server-side validation
- Production session/auth handling

## 3. Dependencies

### Core dependencies

| Package | Purpose |
|---|---|
| `react` | UI library |
| `react-dom` | React browser rendering |
| `react-router-dom` | Client-side routing |

### Development/build dependencies

| Package | Purpose |
|---|---|
| `vite` | Development server and build tool |
| `typescript` | Type safety |
| `@vitejs/plugin-react` | React support for Vite |
| ESLint packages | Code quality/linting |

### Planned dependencies

Add these when their phase begins:

| Package | Purpose |
|---|---|
| `i18next` | Translation system |
| `react-i18next` | React integration for i18next |
| `vitest` | Unit/component tests |
| `@testing-library/react` | React component testing |
| `@testing-library/jest-dom` | DOM assertions |
| `@playwright/test` | Cross-browser E2E testing |

Install planned packages only when we reach the corresponding phase.

## 4. Installation

### Prerequisites

- Node.js
- npm

Check:

```bash
node -v
npm -v
```

### Install

```bash
cd frontend
npm install
```

### Development

```bash
npm run dev
```

Open the local URL shown by Vite, normally:

```text
http://localhost:5173
```

### Production build

```bash
npm run build
```

### Preview production build

```bash
npm run preview
```

## 5. Project Structure

```text
frontend/
├── src/
│   ├── components/
│   │   ├── Button.tsx
│   │   ├── Input.tsx
│   │   ├── Card.tsx
│   │   ├── Modal.tsx
│   │   ├── FileCard.tsx
│   │   ├── FileUpload.tsx
│   │   ├── Loading.tsx
│   │   ├── ErrorMessage.tsx
│   │   ├── Header.tsx
│   │   ├── Sidebar.tsx
│   │   └── Layout.tsx
│   ├── pages/
│   │   ├── Login.tsx
│   │   ├── Register.tsx
│   │   ├── Dashboard.tsx
│   │   ├── Files.tsx
│   │   ├── SharedFiles.tsx
│   │   ├── Profile.tsx
│   │   └── Settings.tsx
│   ├── services/
│   ├── hooks/
│   ├── i18n/
│   ├── types/
│   ├── utils/
│   │   └── fileSize.ts
│   ├── App.tsx
│   ├── main.tsx
│   └── index.css
├── tests/
│   └── e2e/
├── public/
├── package.json
├── package-lock.json
└── README.md
```

Empty folders are intentional until their functionality is needed.

## 6. Architecture

```text
React Application
│
├── Pages
├── Reusable Components
├── Hooks
└── Services
       │
       ▼
   Backend API
```

The API layer is planned but is not connected in the current frontend-only stage.

## 7. Routes

| Route | Page |
|---|---|
| `/login` | Login |
| `/register` | Register |
| `/dashboard` | Dashboard |
| `/files` | My Files |
| `/shared` | Shared With Me |
| `/profile` | Profile |
| `/settings` | Settings |

## 8. File Handling

Currently, selecting a file uses the browser's real `File` object.

```text
File picker
    ↓
File object
    ├── name
    ├── size
    └── type
    ↓
React state
    ↓
FileCard
```

Example:

```tsx
<FileCard file={file} />
```

The frontend can therefore display the actual selected filename and size without a backend.

The selected file is **not persistent** yet. Refreshing the page removes the React state.

Later:

```text
User
 ↓
Frontend
 ↓ HTTPS
Backend
 ↓
Secure storage + database
```

## 9. Reusable Components

### Button

```tsx
<Button type="submit">Login</Button>
```

Use native `<button>` behavior.

### Input

```tsx
<Input
  id="email"
  label="Email"
  type="email"
  required
/>
```

Every input must have an associated label.

### Card

Used to group related content.

### Modal

Used for delete confirmation, sharing, previews, etc.

Supports dialog actions, closures, and custom triggers.

### FileCard

Displays file metadata and actions such as Download, Share and Delete.

### FileUpload

Uses the browser file picker and returns the selected `File`.

## 10. Internationalization

The project requires at least three complete languages.

Planned:

```text
English
French
Arabic
```

Structure:

```text
src/i18n/
├── index.ts
├── en.json
├── fr.json
└── ar.json
```

Use:

```tsx
t("files.title")
```

instead of hardcoded user-facing strings.

Arabic must support RTL:

```html
dir="rtl"
```

Prefer logical CSS properties such as:

```css
margin-inline-start
padding-inline-start
```

## 11. Browser Compatibility

Target browsers:

- Chrome
- Firefox
- Safari

Test:
- Login/register
- Navigation
- File selection
- File display
- Download
- Preview
- Sharing
- Delete
- Settings
- Keyboard navigation
- Languages
- Responsive layout

Playwright will be used for cross-browser E2E tests when implemented.

Any browser-specific limitation must be documented.

## 12. Validation

Frontend validation improves UX:

- Required fields
- Email format
- Password rules
- File type
- File size
- Empty values

**Frontend validation is not security.**

The backend must independently validate requests and uploaded files because frontend JavaScript can be bypassed.

## 13. Planned API Integration

When the backend is ready, the services directory can become:

```text
src/services/
├── api.ts
├── auth.ts
├── files.ts
└── sharing.ts
```

Possible API contract:

```text
POST   /api/auth/login
POST   /api/auth/register
POST   /api/auth/logout
GET    /api/auth/me

GET    /api/files
POST   /api/files
GET    /api/files/:id
DELETE /api/files/:id

POST   /api/files/:id/share
GET    /api/files/:id/shares
DELETE /api/files/:id/shares/:userId
```


These endpoints are a starting proposal only and must be agreed with the backend team.

## 14. State Management

Keep state simple:

- `useState`
- `useEffect`
- Custom hooks when useful

Do not add Redux/Zustand/etc. unless there is a real need.

Example:

```tsx
const [file, setFile] = useState<File | null>(null);
```

## 15. Testing

### Unit/component

Use:
- Vitest
- React Testing Library

Test:
- Buttons
- Inputs
- FileCard
- FileUpload
- Modal
- Validation

### E2E

Use Playwright for flows such as:

```text
Open app
 ↓
Login
 ↓
Dashboard
 ↓
Files
 ↓
Select file
 ↓
Verify filename
 ↓
Verify size
 ↓
Delete
```

Final flows depend on backend integration.

## 16. Roadmap

```text
Phase 1  → Project initialization
Phase 2  → Application structure + routing
Phase 3  → Reusable components
Phase 4  → Complete frontend UI + real browser File data
Phase 5  → Internationalization
Phase 6  → Browser compatibility
Phase 7  → Testing + documentation
          ↓
     Backend integration
```

Phases can overlap, but i18n and responsive layouts should be built into components rather than bolted on at the end.
