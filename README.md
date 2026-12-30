# BIZFLOW — Business Management & Analytics Platform

[![CI](https://github.com/Atharva-Bankar/BizFlow/actions/workflows/ci.yml/badge.svg)](https://github.com/Atharva-Bankar/BizFlow/actions/workflows/ci.yml)

**BizFlow** is a full-stack business operations and analytics platform built with **React 19**, **Vite**, **Node.js**, **Express**, and **MongoDB**. It brings CRM, employee management, service catalogues, appointment scheduling, sales orders, invoicing, PDF generation, expense tracking, payments, reports, tasks, notifications, global search, and compliance audit logs into one role-based web application.

---

## Screenshots

| Admin Dashboard | Staff Workspace | Customer Portal |
|---|---|---|
| ![Admin Dashboard](docs/admin.png) | ![Staff Workspace](docs/staff.png) | ![Customer Portal](docs/customer.png) |

---

## Problem It Solves

Small and mid-sized service businesses often juggle separate tools for bookings, customer records, invoicing, expense logs, and staff tasks. BizFlow consolidates those workflows into a single platform with strict server-side validation, role-based access control (`admin`, `staff`, `customer`), and accurate financial reporting.

---

## Key Features

- **Role-Based Access Control (RBAC)**:
  - **Admin**: Full access to CRM, employees (including salaries), services, bookings, orders, invoices, payments, expenses, reports, audit logs, and settings.
  - **Staff**: Operations workspace for customers, bookings, orders, invoices, payments, and assigned tasks (employee salaries and admin-only modules are restricted).
  - **Customer**: Self-service portal to browse active services, request bookings for themselves, view their own invoices/payments, and download their own invoice PDFs.
- **Conflict-Free Appointment Scheduling**: Validates customer/service/employee active status, enforces service pricing and IST future times, checks legacy overlaps, and reserves per-minute atomic slot keys to prevent double bookings even under concurrent requests.
- **Backend-Enforced Financial Math**:
  - **Invoices**: Subtotals, tax (0–100%), discounts (capped at subtotal + tax), and totals are computed strictly on the backend. Linked booking/order references must belong to the customer.
  - **Payments**: Recorded inside a MongoDB transaction using integer-cent arithmetic to prevent overpayments and keep invoice balances and statuses synchronized across payments and refunds.
  - **Orders**: Line items, active customer validation, collision-safe `ORD-...` IDs, and `totalAmount` calculation happen server-side.
- **PDF Invoice Streaming**: Generates and streams downloadable PDF invoices on the fly via `PDFKit` (`GET /api/invoices/:id/pdf`).
- **Safe Soft Deletion & Accurate Reports**: Core business entities preserve historical records via `isDeleted`/`deletedAt`. Reports and dashboards exclude soft-deleted records, unapproved expenses, and cancelled bookings from revenue calculations.
- **Global Search & Private Notifications**: Escaped regex search across Customers, Employees, Services, Bookings, Orders, and Invoices (customers can only search active services). Notifications isolate personal alerts and track per-user read status for admin broadcasts.
- **Audit Logging**: Tracks logins, creates, updates, deletions, status changes, payments, and PDF downloads with actor and module metadata.
- **Themes & Responsive UI**: Custom light/dark theme toggle with persistent preferences, toast feedback, and React ErrorBoundary recovery.

---

## Tech Stack

| Layer | Technologies |
|---|---|
| **Frontend** | React 19, Vite 8, React Router 7, Recharts, Lucide React, Axios, Socket.IO Client |
| **Backend** | Node.js (v18+, tested on v24.18.0), Express 4, Mongoose 7, JWT, bcryptjs, PDFKit, Socket.IO, express-validator |
| **Security** | Helmet, Express Rate Limit, CORS origin allowlist, field whitelisting, escaped regex queries, optional Google OAuth (`google-auth-library`) |
| **Database** | MongoDB (Atlas or local replica set); disposable `mongodb-memory-server-core` for local demo and tests |
| **Testing** | Node.js native test runner (`node:test`) + full-stack HTTP/Socket.IO integration tests |

---

## Architecture

```text
React 19 + Vite SPA (frontend/)
        │  REST (Axios + JWT Bearer) / Socket.IO (JWT auth)
        ▼
Express Gateway (backend/server.js)
  ├─ Helmet, CORS, Rate Limiting
  ├─ authMiddleware (JWT verify + RBAC authorize)
  ├─ Controllers + services/scheduling.js + services/pdfService.js
  ├─ utils/access.js (customerScope, fail, fields, escapeRegex)
  └─ Mongoose Models (13 schemas) ──► MongoDB
```

---

## Project Structure

```text
Bizflow/
├── backend/
│   ├── config/db.js          # Requires MONGO_URI and 32+ char JWT_SECRET
│   ├── controllers/          # REST controllers for all 16 modules
│   ├── middleware/           # JWT auth, RBAC, centralized error handler
│   ├── models/               # 13 Mongoose models
│   ├── routes/               # Modular Express routes
│   ├── services/             # PDFKit invoice stream & atomic booking scheduler
│   ├── tests/                # Disposable replica-set API & Socket.IO tests
│   ├── utils/                # access.js, auditLogger.js, dateHelper.js
│   ├── .env.example          # Safe placeholder template
│   ├── API.md                # Endpoint reference
│   ├── local.cjs             # Disposable in-memory demo launcher
│   ├── seed.js               # Fictional fixtures (used only by local.cjs)
│   └── server.js             # HTTP server + authenticated Socket.IO setup
├── docs/                     # Portfolio screenshots (admin, staff, customer)
├── frontend/
│   ├── src/
│   │   ├── components/       # Shared UI components, modals, layout helpers
│   │   ├── context/          # AuthContext, ThemeContext, ToastContext
│   │   ├── layouts/          # DashboardLayout
│   │   ├── pages/            # Landing, auth, dashboards, CRUD & report pages
│   │   ├── services/api.js   # Axios client configured via VITE_API_URL
│   │   └── utils/formatters.js
│   ├── .env.example          # Safe placeholder template
│   ├── package.json
│   └── vite.config.js
├── .gitignore
└── README.md
```

---

## Quick Demo (Safe, Disposable In-Memory Database)

The fastest way to try BizFlow locally without configuring MongoDB Atlas or touching any real database:

```bash
# 1. Build the frontend
cd frontend
npm install
npm run build

# 2. Install backend dependencies and launch the disposable demo
cd ../backend
npm install
```

Set a temporary password (at least 12 characters) and start the demo:

**Windows PowerShell:**
```powershell
$env:DEMO_PASSWORD="YourTempDemoPassword123!"
npm run demo
```

**macOS / Linux:**
```bash
DEMO_PASSWORD="YourTempDemoPassword123!" npm run demo
```

Open `http://127.0.0.1:5000` and sign in with any fictional demo account using the `DEMO_PASSWORD` you chose:

| Role | Email | Password |
|---|---|---|
| **Admin** | `admin@example.test` | Value of `DEMO_PASSWORD` |
| **Staff** | `staff@example.test` | Value of `DEMO_PASSWORD` |
| **Customer** | `customer@example.test` | Value of `DEMO_PASSWORD` |

`local.cjs` never loads `.env` and deletes all fictional demo data automatically when stopped (`Ctrl+C`).

---

## Standard Development Setup (MongoDB Atlas or Local Replica Set)

> **Note:** Payment recording uses MongoDB transactions, so use MongoDB Atlas or a local MongoDB replica set.

1. **Configure environment files** (never commit `.env` files):
   ```bash
   cp backend/.env.example backend/.env
   cp frontend/.env.example frontend/.env
   ```
   Fill in `MONGO_URI`, a random 32+ character `JWT_SECRET`, `CLIENT_URL` (`http://localhost:5173`), and `VITE_API_URL` (`http://localhost:5000/api`). `GOOGLE_CLIENT_ID` / `VITE_GOOGLE_CLIENT_ID` are optional.

2. **Start the backend:**
   ```bash
   cd backend
   npm install
   npm run dev
   ```

3. **Start the frontend (in a second terminal):**
   ```bash
   cd frontend
   npm install
   npm run dev
   ```

4. Open `http://localhost:5173`.

---

## Environment Variables

### Backend (`backend/.env.example`)
| Variable | Purpose |
|---|---|
| `PORT` | HTTP server port (default `5000`) |
| `MONGO_URI` | MongoDB connection string |
| `DB_NAME` | Database name (default `bizflow`) |
| `JWT_SECRET` | Random secret key (minimum 32 characters) |
| `CLIENT_URL` | Allowed frontend origin for CORS & Socket.IO |
| `GOOGLE_CLIENT_ID` | Optional Google OAuth client ID |
| `SERVE_UI` | Set `true` to serve `frontend/dist` from the backend origin |
| `NODE_ENV` | `development` or `production` |

### Frontend (`frontend/.env.example`)
| Variable | Purpose |
|---|---|
| `VITE_API_URL` | Backend API base URL (defaults to `http://localhost:5000/api` in dev, `/api` in production) |
| `VITE_GOOGLE_CLIENT_ID` | Optional Google OAuth client ID for Google Sign-In button |

---

## Testing & Verification

```bash
# Backend integration tests (disposable MongoMemoryReplSet; never touches live DB)
cd backend
npm test

# Frontend lint and production build
cd ../frontend
npm run lint
npm run build
```

Current backend test coverage (`8 passing` tests):
- Public registration role enforcement (cannot self-assign `admin`)
- Auth, CRM CRUD, duplicate email guard, soft delete, salary redaction for staff, task scoping
- Global search scoping, private notifications, independent admin broadcast read tracking
- Socket.IO rejects anonymous clients and restricts rooms to authenticated user ID
- Booking owner scoping, price match, invalid time/status rejection, concurrent overlap prevention, cancellation release
- Invoice/PDF ownership, backend math, payment overpayment protection, refunds, concurrent payment race handling, delete guard on paid invoices
- Order backend math, collision-safe `ORD-...` IDs, task `assignedBy` protection, invoice linked-ref ownership
- Reports and dashboard exclude soft-deleted/pending/cancelled records; regex-special search queries handled safely

---

## Deployment Overview

- **Option A (Separate Frontend + Backend):**
  - Deploy `frontend/` to Vercel or Netlify with `VITE_API_URL=https://<your-api-domain>/api`.
  - Deploy `backend/` to Render/Railway with `MONGO_URI`, `DB_NAME`, `JWT_SECRET`, `CLIENT_URL=https://<your-frontend-domain>`, and `NODE_ENV=production`.
- **Option B (Single Origin):**
  - Build `frontend/dist`, run `backend/` with `SERVE_UI=true`, and leave `VITE_API_URL` unset so API calls use `/api`.

---

## API Documentation

Full endpoint documentation is available in [`backend/API.md`](backend/API.md).

---

## Known Limitations

- No destructive seed script targets production databases; only the disposable `local.cjs` demo populates fictional fixtures.
- Real-time notification pushes use Socket.IO (`notification:new`) with REST fallback on navigation/dropdown open.

---

## Portfolio Summary

Built by **Atharva Bankar** (MCA, PIBM) — [GitHub](https://github.com/Atharva-Bankar)
