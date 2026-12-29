# Duo Studio — MERN Full-Stack Major Project

Duo Studio is a full-stack **MERN** (MongoDB, Express 5, React 19, Node.js) digital services agency platform and client delivery portal with role-based access control (`admin` and `client`), dynamic services catalog management, project & milestone tracking, itemized quotes/invoices, verified client reviews, in-app notifications, live analytics aggregations, CSV exports, and an optional Gemini-powered service guide.

## Architecture

```mermaid
flowchart LR
    UI["React 19 + Vite Frontend"] -->|"/api (JWT Bearer)"| API["Express 5 REST API"]
    API --> AUTH["JWT + RBAC Middleware"]
    API --> DB[("MongoDB / Mongoose 9")]
    API -->|"Optional (server-side key)"| AI["Gemini generateContent"]
```

## Key Features

- **Dynamic Services Marketplace**: MongoDB-backed service catalog with category filtering, live search, pricing estimates, delivery timelines, and admin CRUD.
- **Role-Based Access Control (RBAC)**:
  - `client`: Register, submit requests, track projects & milestones, approve sent quotes, leave reviews on completed projects, post updates, manage profile & password, receive notifications.
  - `admin` (single administrator enforced by MongoDB partial unique index `unique_single_admin`): Review/update/delete enquiries, convert requests to projects, manage milestones & private notes, create/manage/delete quotes & invoices, manage services, moderate/delete reviews, view analytics & client directory.
- **Project Delivery Workspaces**: Visual completion progress bar, milestone CRUD, editable project title & brief, client-visible updates vs. private admin notes, integrated quotes/invoices, and post-completion review submission.
- **Quotes & Invoices**: Server-side calculation of subtotal, tax, and total with unique invoice numbers (`DS-YYYY-XXXXXX`), draft/sent/approved/paid/cancelled workflow, and manual UPI payment links for approved INR invoices.
- **Verified Client Reviews**: Completed-project reviews with moderation queue; approved reviews automatically appear on the Home page.
- **In-App Notifications**: Real-time DB-backed notification feed with Navbar unread badge.
- **Analytics Dashboard**: MongoDB aggregation pipelines for 6-month enquiry trends, status breakdowns, popular services, revenue summary, and client ratings.
- **AI Service Guide**: Server-side Gemini integration grounded in active MongoDB services.
- **Security Hardening**: `helmet`, strict CORS origin validation, `express-rate-limit`, `bcryptjs` (cost 12), JWT verification against live active user state, safe JSON payload limits, formula-safe CSV export.

## MongoDB Collections

| Collection | Model | Purpose |
| --- | --- | --- |
| `users` | `User` | Clients and 1 single admin account |
| `services` | `Service` | Dynamic catalog of Duo Studio services |
| `contactmessages` | `ContactMessage` | Public enquiries and client project requests |
| `projects` | `Project` | Tracked project workspaces with embedded milestones |
| `projectupdates` | `ProjectUpdate` | Public messages and private admin notes |
| `invoices` | `Invoice` | Itemized quotes & invoices with server-computed totals |
| `reviews` | `Review` | Verified client reviews linked to completed projects |
| `notifications` | `Notification` | Per-user unread/read workspace notifications |

## REST API Overview

| Method & Route | Access | Purpose |
| --- | --- | --- |
| `GET /api/health/live`, `GET /api/health/ready` | Public | Liveness and MongoDB readiness probes |
| `POST /api/auth/register`, `POST /api/auth/login` | Public | Client signup and user login (returns JWT) |
| `GET /api/auth/me` | Auth | Current authenticated user profile |
| `PATCH /api/auth/profile`, `PATCH /api/auth/password` | Auth | Update profile details and change password |
| `GET /api/services`, `GET /api/services/:slug` | Public | Browse, filter, and search active services |
| `POST/PATCH/DELETE /api/services[/:id]` | Admin | Manage catalog services |
| `POST /api/contact` | Public / Optional Auth | Submit enquiry (auto-linked if signed in as client) |
| `POST /api/assistant` | Public | Gemini service guide (requires `GEMINI_API_KEY`) |
| `GET /api/reviews` | Public | Fetch approved client reviews & rating summary |
| `GET/POST/PATCH/DELETE /api/portal/requests[/:id]` | Auth / RBAC | Requests lifecycle management |
| `GET/POST/GET:id/PATCH /api/portal/projects[/:id]` | Auth / RBAC | Project creation, status, and brief |
| `POST/PATCH/DELETE /api/portal/projects/:id/milestones[/:mId]` | Admin | Full milestone CRUD |
| `GET/POST/DELETE /api/portal/projects/:id/updates[/:uId]` | Auth / RBAC | Client updates & private admin notes |
| `GET/POST/PATCH/DELETE /api/portal/invoices[/:id]` | Auth / RBAC | Itemized quotes & invoices workflow |
| `GET/POST/PATCH/DELETE /api/portal/reviews[/:id]` | Auth / RBAC | Review submission & moderation |
| `GET/PATCH /api/portal/notifications[/read-all|/:id/read]` | Auth | Notification feed & read states |
| `GET /api/portal/stats`, `GET /api/portal/analytics` | Auth / Admin | Summary KPIs and MongoDB aggregation charts |
| `GET /api/portal/clients` | Admin | Client directory with request/project counts |

## Local Setup

### 1. Requirements
- Node.js 20.19+ or 22.12+
- MongoDB Atlas URI or local MongoDB instance

### 2. Configure `backend/.env`

```powershell
cd backend
if (-not (Test-Path .env)) { Copy-Item .env.example .env }
```

Set:
- `MONGO_URI` — MongoDB connection string
- `JWT_SECRET` — at least 32 random bytes (`node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"`)
- `ADMIN_NAME` (optional, defaults to `Duo Studio Admin`)
- `ADMIN_EMAIL` & `ADMIN_PASSWORD` (min 12 chars) — required on first startup against an empty database
- `GEMINI_API_KEY` (optional) — enables the AI service guide; create one in Google AI Studio
- `GEMINI_MODEL` (optional, defaults to `gemini-3.5-flash-lite`) — Gemini model used by the guide

### 3. Configure `Frontend/.env`

```powershell
if (-not (Test-Path Frontend/.env)) { Copy-Item Frontend/.env.example Frontend/.env }
```

Set `VITE_CONTACT_EMAIL`, `VITE_CONTACT_PHONE`, and `VITE_WHATSAPP_NUMBER` for public contact details. The Contact form's WhatsApp action opens a prefilled order message. For manual UPI payments on approved INR invoices, also set `VITE_UPI_ID` and `VITE_UPI_PAYEE_NAME`. These `VITE_` values are included in the public frontend bundle; never put passwords, API secrets, or bank login details in them. UPI payments are not automatically verified—the team must confirm the transaction and mark the invoice paid. Starting prices are estimates; the final quote is confirmed over WhatsApp.

Set `VITE_API_URL` to the deployed backend URL when hosting the frontend separately. Local development can leave it empty because Vite proxies `/api` to `http://localhost:5000`.

### 4. Install dependencies & sync the service catalog

```powershell
npm run install:all
npm run seed
```

Running the seed command syncs the 28 default services, applies their starting INR prices, and archives services outside the new catalog without deleting their records.

### 5. Run Backend & Frontend

In two terminals (from project root):

```powershell
npm run dev:backend
```

```powershell
npm run dev:frontend
```

Open `http://localhost:5173`. Vite proxies `/api` requests to `http://localhost:5000`.

### 6. Verification Commands

```powershell
npm run test
npm run build
npm run lint
```

Or all together:

```powershell
npm run check
```

## Vercel Deployment

- Deploy the repository or set the Vercel Root Directory to `Frontend`.
- Set `VITE_API_URL=https://duo-craft-studio.onrender.com`.
- SPA routes are handled by `Frontend/vercel.json`; repository-root deployments also use `vercel.json`.

## Render Deployment

- For a Web Service rooted at `backend`, use `npm install` as the build command and `npm start` as the start command. Do not use `npm run dev` in production.
- If the service is rooted at the repository root, the root `npm start` script starts the backend.
- Let Render provide `PORT`. Configure `MONGO_URI`, `JWT_SECRET`, `ADMIN_EMAIL`, `ADMIN_PASSWORD`, and `FRONTEND_URL` in the service environment.
- The API binds its port before MongoDB initialization. `/api/health/live` confirms the process is listening; `/api/health/ready` returns `503` until MongoDB and startup initialization succeed.
- For MongoDB `querySrv` timeouts, verify the Atlas URI and hostname. Leave `MONGO_DNS_SERVERS` unset unless you specifically need a custom resolver; setting it overrides Node's default DNS servers.
