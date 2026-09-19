> **Current status:** Frontend-only. The UI currently works without a backend. Persistent storage, authentication, sharing, and API communication will be connected later.

## 1. Goal

The frontend provides a simple, responsive, accessible interface for secure file sharing.

Frontend responsibilities:
- UI/UX
- Navigation and pages
- File selection and metadata display
- Client-side validation
- Responsive design
- Keyboard and screen-reader accessibility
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
- Basic responsive layout
- Basic keyboard-accessible HTML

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
| `axe-core` / `jest-axe` | Automated accessibility checks |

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
│   ├── accessibility/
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

Use native `<button>` behavior for keyboard accessibility.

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

Future accessibility work will add focus trapping, focus restoration, Escape handling, and other dialog behavior.

### FileCard

Displays file metadata and actions such as Download, Share and Delete.

### FileUpload

Uses the browser file picker and returns the selected `File`.

## 10. Accessibility — WCAG 2.1 AA

Accessibility is a **major frontend requirement**.

Rules:
- Prefer semantic HTML.
- Do not use clickable `<div>` elements instead of buttons.
- Every form input needs a proper label.
- All interactive controls must work with the keyboard.
- Focus must be visible.
- Headings must have logical structure.
- Dynamic status messages should use appropriate live regions.
- Errors should be announced appropriately.
- Modals must eventually manage focus correctly.
- Test with screen readers.

Keyboard controls to test:

```text
Tab
Shift + Tab
Enter
Space
Escape
Arrow keys where appropriate
```

Manual screen-reader testing should include:
- NVDA on Windows
- VoiceOver on macOS

Automated accessibility tools are useful but do not prove complete accessibility.

## 11. Internationalization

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

## 12. Browser Compatibility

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
- Accessibility
- Languages
- Responsive layout

Playwright will be used for cross-browser E2E tests when implemented.

Any browser-specific limitation must be documented.

## 13. Validation

Frontend validation improves UX:

- Required fields
- Email format
- Password rules
- File type
- File size
- Empty values

**Frontend validation is not security.**

The backend must independently validate requests and uploaded files because frontend JavaScript can be bypassed.

## 14. Planned API Integration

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

## 15. State Management

Keep state simple:

- `useState`
- `useEffect`
- Custom hooks when useful

Do not add Redux/Zustand/etc. unless there is a real need.

Example:

```tsx
const [file, setFile] = useState<File | null>(null);
```

## 16. Testing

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

### Accessibility

Test:
- Labels
- Keyboard navigation
- Focus
- ARIA
- Dialog behavior
- Contrast
- Screen-reader behavior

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

## 17. Roadmap

```text
Phase 1  → Project initialization
Phase 2  → Application structure + routing
Phase 3  → Reusable components
Phase 4  → Complete frontend UI + real browser File data
Phase 5  → WCAG 2.1 AA accessibility
Phase 6  → Internationalization
Phase 7  → Browser compatibility
Phase 8  → Testing + documentation
          ↓
     Backend integration
```

Phases can overlap, but accessibility and i18n should be built into components rather than bolted on at the end.
