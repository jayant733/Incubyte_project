# Event Ticket Booking System (PVR INOX • EventPass)

A full-stack **Event Ticket Booking System** built with **Node.js, TypeScript, Express, Prisma (PostgreSQL), React, and Tailwind CSS** using a **Test-Driven Development (TDD)** workflow.

## Quick Access & Demo Credentials

- **Admin Console URL:** `/admin/events` (Local: `http://localhost:5173/admin/events`)
- **API Docs (Swagger):** `/api-docs` (Local: `http://localhost:5000/api-docs`)

| Role | Email / ID | Password |
| :--- | :--- | :--- |
| **Admin** | `admin@eventbooker.local` | `AdminPass123!` |
| **User** | `user@eventbooker.local` | `UserPass123!` |

---

## Features

### Backend REST API (`/api`)
- **Authentication & RBAC**: JWT-based authentication (`POST /api/auth/register`, `POST /api/auth/login`) with `bcryptjs` password hashing (12 salt rounds), strict role enforcement (`USER` vs `ADMIN`), and privilege-escalation protection.
- **Event Management**:
  - `GET /api/events`: Paginated list of upcoming events ordered chronologically.
  - `GET /api/events/search`: Multi-criteria filtering by `name`, `venue`, `category`, date range (`startDate`, `endDate`), and price range (`minPrice`, `maxPrice`).
  - `POST /api/events`, `PUT /api/events/:id`, `DELETE /api/events/:id`: Admin-only CRUD with unique `eventCode` enforcement.
- **Atomic Bookings & Seat Management**:
  - `POST /api/events/:id/book`: Transactional booking with conditional seat decrement (`seatsAvailable >= tickets`, future events only), server-side `totalPrice` calculation, and concurrency protection against overselling.
  - `POST /api/events/:id/add-seats`: Admin-only seat capacity expansion.
  - `GET /api/bookings/me`: Authenticated user's booking history with event details.
  - `POST /api/bookings/:id/cancel`: Owner-only cancellation before event start, atomically restoring seats and preventing double cancellation.
- **Security & Observability**: `helmet`, `cors`, `express-rate-limit`, Zod request validation, centralized error handling, structured `pino` logging with sensitive-field redaction, and Swagger/OpenAPI docs at `/api-docs`.

### Frontend SPA (`frontend/`)
- **Login (`/login`) & Register (`/register`)**: Neo-brutalist split-screen auth flows with client-side validation and JWT persistence.
- **Upcoming Events Dashboard (`/`)**: Real-time event cards, multi-filter search bar, pagination, sold-out/started state handling, and an interactive **Book Tickets** modal.
- **My Bookings (`/my-bookings`)**: Status badges (`CONFIRMED` / `CANCELLED`), ticket & payment summary, and one-click cancellation before event start.
- **Admin Console (`/admin/events`)**: Role-guarded UI to create, edit, delete events, and add seats inline.

---

## Project Structure

```text
.
├── backend/
│   ├── prisma/
│   │   ├── migrations/        # SQLite schema migrations
│   │   ├── schema.prisma      # User, Event, Booking models & indexes
│   │   └── seed.ts            # Demo admin, user, and sample events
│   ├── src/
│   │   ├── config/            # Env validation, Pino logger, Prisma, Swagger
│   │   ├── errors/            # Operational AppError classes
│   │   ├── middleware/        # Auth, RBAC, Zod validation, rate limiting, errors
│   │   └── modules/           # auth, events, bookings (routes/controller/service/repo)
│   └── tests/                 # Vitest + Supertest integration & concurrency tests
├── frontend/
│   └── src/
│       ├── api/               # Typed fetch clients
│       ├── components/        # Navbar, BookTicketsModal
│       ├── context/           # AuthContext
│       └── pages/             # Login, Register, EventsDashboard, MyBookings, AdminEvents
└── prompts/                   # Exported AI session transcripts
```

---

## Local Setup & Running

### Prerequisites
- Node.js 20+ and npm 10+

### 1. Backend Setup
```bash
cd backend
cp .env.example .env
npm install
npx prisma migrate dev
npm run prisma:seed   # Seeds demo admin, demo user, and sample upcoming events
npm run dev           # Starts API server on http://localhost:5000 (Swagger: /api-docs)
```

### Demo Credentials (after seeding)

| Role | Email / ID | Password |
| :--- | :--- | :--- |
| **Admin** | `admin@eventbooker.local` | `AdminPass123!` |
| **User** | `user@eventbooker.local` | `UserPass123!` |

### 2. Frontend Setup
```bash
cd frontend
cp .env.example .env
npm install
npm run dev           # Starts Vite dev server on http://localhost:5173
```

---

## Test Report

Run the backend verification suite:
```bash
cd backend
npm run typecheck
npm run lint
npm test
```

Latest verified results (`vitest run`):
- `tests/auth.test.ts` — **7 passed** (registration, case-insensitive duplicate email 409, role escalation guard, validation, login, generic 401)
- `tests/events.test.ts` — **12 passed** (401/403 RBAC, event creation, duplicate `eventCode`, negative bounds, upcoming-only pagination, multi-filter search, invalid price range, update conflict, delete + 404)
- `tests/bookings.test.ts` — **10 passed** (booking total calculation & seat decrement, invalid/fractional/excessive ticket rejection, past-event rejection, simultaneous concurrent booking race test, admin `add-seats`, `GET /api/bookings/me` isolation, cancellation + double-cancel rejection, non-owner 403, post-start cancellation rejection)
- `tests/healthAndDocs.test.ts` — **4 passed** (`/health`, `/api-docs.json`, 404 route handler, malformed JSON handler)
- **Total: 4 test files, 33 tests passed**

Frontend production build (`cd frontend && npm run build`):
- `tsc && vite build` — **36 modules transformed, 0 errors**

---

## Screenshots

### Login Page
![Login Page](docs/screenshots/login.jpg)

### Upcoming Events Dashboard
![Upcoming Events Dashboard](docs/screenshots/events-dashboard.jpg)

### Upcoming Events Dashboard (Admin View)
![Upcoming Events Dashboard (Admin View)](docs/screenshots/admin-dashboard.jpg)

### My Bookings
![My Bookings](docs/screenshots/my-bookings.jpg)

---

## My AI Usage

### Tools Used
- **Antigravity / Gemini**: Assisted with backend architecture scaffolding, writing Red-Green-Refactor integration tests, implementing Zod schemas and Prisma transactional booking/cancellation logic, and wiring the React frontend pages to the REST API.
- **Google Stitch**: Used to generate the neo-brutalist UI layouts and Tailwind design tokens for the Login, Register, Upcoming Events, My Bookings, and Admin Console pages.

### How AI Was Used
- Designed the relational database schema (`User`, `Event`, `Booking`) with proper foreign keys, unique constraints, and query indexes.
- Generated failing integration tests first (Red phase) for auth, events, and bookings—including concurrent booking race conditions—before implementing the controllers, services, and repositories (Green phase).
- Converted Stitch HTML prototypes into modular React + TypeScript components wired to `fetch` API clients with proper error handling and role-based routing.

### Reflection
Using AI accelerated boilerplate setup, test case enumeration (boundary, RBAC, and concurrency scenarios), and UI prototyping, while requiring careful review of framework-specific details (such as Express 5 read-only `req.query`, Vitest `test.env` loading order, and Prisma SQLite transaction behavior).
