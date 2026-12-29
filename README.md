# CareBridge — Healthcare Platform (Portfolio Project)

CareBridge is a full-stack **MERN (MongoDB, Express, React, Node.js)** healthcare platform that connects patients with verified doctors. Patients can discover specialists, book appointments, manage medical records, prescriptions, and reviews. Doctors get a complete clinical profile, license upload, and availability workspace. **Admins and Super Admins** oversee platform trust and safety through **manual doctor and license verification**.

> **Educational / portfolio project only.** All doctors, patients, medical records, and prescriptions are fictional sample data. This application is not for real medical use.

---

## Key Features

- **Role-based access control (RBAC):** Patient, Doctor, Admin, and Super Admin workspaces with protected routes and JWT authentication.
- **Dedicated Admin & Super Admin Portal:** Separate login screen (`/admin/login`) plus standard login (`/login`) with role-based redirects.
  - **Super Admin:** Full platform access, can verify doctors/licenses, manage specializations, and block/unblock both regular admins and users. Super admin accounts are protected from being blocked or deleted.
  - **Admin (2 seeded accounts):** Can manually review doctor details and medical licenses, approve or reject doctors, manage specializations, view appointments, and block/unblock non-admin users. Regular admins cannot block each other.
- **Manual Doctor & License Verification:**
  - Every new doctor registration, profile update, or license upload enters the admin verification queue with status **Pending**.
  - Doctors see a clear notice that **all doctor details and medical licenses are verified manually by an admin** after registration/submission (shown during registration, on the doctor dashboard, and on the Doctor Profile & License page).
  - Until an admin manually verifies and approves them, doctors **do not appear in public search** and cannot receive bookings.
  - Admins/Super Admins inspect doctor details (qualification, specialization, experience, clinic, fees) alongside the uploaded **license document**, then **Approve** or **Reject** (with a required reason). The system records `verifiedBy` and `verifiedAt`.
- **Account Deletion:** Patients and doctors can permanently delete their own account from **Profile & Security → Delete Account** (password confirmation required).
  - Doctor deletion removes the user, doctor profile, availability schedule, and license file; invalidates the session token immediately.
  - Patient deletion removes the user, medical records (including stored files), and reviews.
  - Admin and Super Admin accounts cannot be self-deleted from the profile page (protects platform access).
- **Care Delivery:** Real-time slot availability and duplicate-booking prevention, appointment lifecycle (book → confirm → complete / cancel / no-show), prescriptions, Cloudinary-backed medical records vault, and doctor reviews with auto-recalculated ratings.

---

## Repository Layout

```text
client/       Vite + React + Tailwind CSS frontend
server/       Express + MongoDB/Mongoose REST API
postman/      Postman collection with positive and negative API tests
requirments/  Original project requirement references
```

---

## Setup

### 1. Install dependencies

```bash
cd server && npm install
cd ../client && npm install
```

### 2. Environment variables

Copy the example files and fill in your own values. `.env` files are ignored and must never be committed.

```bash
cp server/.env.example server/.env
cp client/.env.example client/.env
```

`server/.env`:

| Variable | Meaning |
|---|---|
| `PORT` | API port, default `5000` |
| `MONGO_URI` | MongoDB connection string |
| `JWT_SECRET` | Long random secret used to sign tokens |
| `JWT_EXPIRE` | Token lifetime, e.g. `7d` |
| `CLIENT_URL` | Frontend URL used by CORS, default `http://localhost:5173` |
| `CLOUDINARY_CLOUD_NAME` | Cloudinary cloud name for record/license uploads |
| `CLOUDINARY_API_KEY` | Cloudinary API key |
| `CLOUDINARY_API_SECRET` | Cloudinary API secret |

`client/.env`:

| Variable | Meaning |
|---|---|
| `VITE_API_URL` | API base URL, default `http://localhost:5000/api` |

### 3. Seed demo data

MongoDB must be running (local or Atlas) and `MONGO_URI` must point to it.

```bash
cd server
npm run seed -- --fresh
```

`--fresh` recreates the database with clean sample data, including **1 Super Admin**, **2 Admins**, approved/pending/rejected doctors, specializations, weekly schedules, and sample appointments, records, prescriptions, and reviews.

### 4. Run the app

```bash
# terminal 1
cd server && npm run dev

# terminal 2
cd client && npm run dev
```

- Frontend: `http://localhost:5173`
- API health check: `http://localhost:5000/api/health`

---

## Sample Credentials (Seeded Accounts)

Use these accounts to explore the platform and demonstrate verification workflows to reviewers.

### Admin & Super Admin

| Role | Email | Password | Login URL | Access Summary |
|---|---|---|---|---|
| **Super Admin** (1 account) | `superadmin@carebridge.com` | `SuperAdmin@123` | `/admin/login` or `/login` | Full admin access + can block/unblock admin accounts; protected from being blocked/deleted |
| **Admin 1** | `admin1@carebridge.com` | `Admin@123` | `/admin/login` or `/login` | Manual doctor & license verification, specializations, appointments, block/unblock users |
| **Admin 2** | `admin2@carebridge.com` | `Admin@123` | `/admin/login` or `/login` | Same as Admin 1 (useful for multi-admin demos) |

### Doctors (for testing manual verification)

| Status | Email | Password | Purpose |
|---|---|---|---|
| Approved doctor | `doctor1@carebridge.com` (through `doctor36@carebridge.com`) | `Doctor@123` | Already verified by Super Admin — visible in public directory |
| Pending doctor | `pending1@carebridge.com` (through `pending8@carebridge.com`) | `Doctor@123` | Awaiting manual admin review — appears in the admin **Verifications** queue |
| Rejected doctor | `rejected1@carebridge.com` (through `rejected3@carebridge.com`) | `Doctor@123` | Shows rejection reason banner; can edit profile/license and re-submit |

### Patients

| Role | Email | Password |
|---|---|---|
| Patient | `patient1@carebridge.com` (through `patient40@carebridge.com`) | `Patient@123` |

> **Tip for portfolio demos:**
> - On the standard login page (`/login`), click any demo card (Super Admin, Admin 1, Admin 2, Pending Doctor, Approved Doctor, Patient) to autofill credentials.
> - Or open **`/admin/login`** for the dedicated **Admin / Super Admin Portal** with one-click autofill cards and admin-only credential checks.

---

## Manual Verification & Account Deletion Flows

### 1. Doctor onboarding & manual verification

1. Doctor registers at `/register` with the **Doctor** role. A notice explains that all doctor details and the license are manually verified by an admin after submission.
2. Doctor lands on **Doctor Profile & Verification** (`/doctor/profile`), fills clinical details, and uploads a medical license (PDF/JPG/PNG, max 5 MB). Saving details or uploading a new license sets status to **Pending** (also resets a previously Rejected profile back to Pending).
3. The doctor appears in **Admin → Verifications** (`/admin/doctors`) under the **Pending** tab, along with their qualifications, specialization, clinic info, and a **View License** link.
4. An **Admin** or **Super Admin** manually inspects the details and license document, then:
   - **Approves** → status becomes `Approved`, `verifiedBy` and `verifiedAt` are recorded, and the doctor becomes publicly searchable and bookable.
   - **Rejects** → admin enters a reason; doctor sees the reason on their profile and dashboard and can fix & re-submit.

### 2. Account deletion

| Method | Route | Access | Body | Behavior |
|---|---|---|---|---|
| `DELETE` | `/api/users/me` | Patient, Doctor (authenticated) | `{ "password": "currentPassword" }` | Verifies password, removes user + role-specific data + Cloudinary assets, returns success; client logs out and redirects to `/` |

- Admin/Super Admin accounts attempting `DELETE /api/users/me` receive `403`.
- Invalid password returns `401`.

### 3. Admin & Super Admin authentication

| Method | Route | Access | Body |
|---|---|---|---|
| `POST` | `/api/auth/login` | Public (all roles) | `{ email, password }` |
| `POST` | `/api/auth/admin-login` | Public (Admin & Super Admin only) | `{ email, password }` — returns `401` for non-admin accounts |

---

## API Overview

All list responses use:

```json
{
  "success": true,
  "data": [],
  "pagination": { "page": 1, "limit": 10, "total": 0, "totalPages": 0 }
}
```

All detail responses use `{ "success": true, "data": { ... } }`. Errors use `{ "success": false, "message": "..." }`.

### Authentication & Users

| Method | Route | Access | Notes |
|---|---|---|---|
| `POST` | `/api/auth/register` | Public | Patient or doctor self-registration only (admin roles are never self-assigned) |
| `POST` | `/api/auth/login` | Public | Returns JWT and user profile |
| `POST` | `/api/auth/admin-login` | Admin / Super Admin | Admin portal login |
| `GET` | `/api/auth/me` | Authenticated | Returns current user (plus `doctorProfile` for doctors) |
| `PUT` | `/api/auth/change-password` | Authenticated | Requires current password |
| `PUT` | `/api/users/profile` | Authenticated | Updates personal details |
| `PUT` / `DELETE` | `/api/users/avatar` | Authenticated | Upload or remove profile photo |
| `DELETE` | `/api/users/me` | Patient / Doctor | Permanently deletes own account (requires `{ password }`) |

### Admin (Super Admin has all Admin permissions)

| Method | Route | Access | Notes |
|---|---|---|---|
| `GET` | `/api/admin/stats` | Admin, Super Admin | KPI counts and appointment status breakdown |
| `GET` | `/api/admin/users` | Admin, Super Admin | Filter by `q`, `role` (`patient`, `doctor`, `admin`, `superadmin`) |
| `PATCH` | `/api/admin/users/:id/status` | Admin, Super Admin | Block/unblock. Only Super Admin can block admins; nobody can block a Super Admin |
| `GET` | `/api/admin/doctors` | Admin, Super Admin | Verification queue (`verificationStatus` filter) |
| `PATCH` | `/api/admin/doctors/:id/verify` | Admin, Super Admin | `{ verificationStatus: 'Approved' \| 'Rejected', rejectionReason? }` |
| `GET` | `/api/admin/appointments` | Admin, Super Admin | Read-only appointment list |
| `POST` / `PUT` / `DELETE` | `/api/specializations` | Admin, Super Admin | Manage specialties |

### Appointments, Prescriptions, Records, Reviews & Dashboards

- `POST /api/appointments` (Patient) — `doctor` is the **DoctorProfile id**, not the User id. Only `Approved`, non-blocked doctors can be booked.
- `GET /api/appointments/my` (Patient), `GET /api/appointments/doctor` (Doctor), `GET /api/appointments/:id` (involved parties).
- `PATCH /api/appointments/:id/cancel | confirm | complete | no-show | share-records` with business-rule validation.
- `POST /api/appointments/:id/prescription` (appointment doctor), `GET /api/prescriptions/my` (patient), `GET /api/prescriptions/:id`.
- `POST /api/records` (Patient, multipart), `GET /api/records/my`, `GET /api/records/:id`, `DELETE /api/records/:id`.
- `GET /api/doctors/:id/reviews` (public), `POST /api/appointments/:id/review`, `PUT /api/reviews/:id`, `DELETE /api/reviews/:id` (author, Admin, or Super Admin).
- `GET /api/dashboard/patient` and `GET /api/dashboard/doctor` — live database-backed statistics plus `verificationStatus`.

### Business Rules Highlights

- **BR1/BR2:** One active appointment per doctor and per patient at a date/start time; duplicates return `409`.
- **BR3:** Booking must be inside the doctor's weekly schedule, not a leave day, not in the past, and within 30 days.
- **BR4:** Only approved, non-blocked doctors can be booked or appear in public search.
- **BR5/BR6:** Patient cancellation requires 2 hours' notice; doctors must supply a cancellation reason; only the appointment doctor can confirm/complete/mark no-show.
- **BR7–BR13:** Prescription/review uniqueness, strict record access control, role guards, automatic rating recalculation, fee snapshots, and protection of records attached to active appointments.

---

## Postman Tests

Import `postman/CareBridge.postman_collection.json` into Postman.

1. Run **00 Setup (run first)** to obtain tokens (`adminEmail` is pre-configured to `admin1@carebridge.com`) and save `doctorId`.
2. Set the collection variable `recordFile` to a local sample PDF/JPG/PNG.
3. Run the remaining folders in order, including negative tests for duplicate booking, forbidden role access, invalid slots, and attached-record deletion.

---

## Validation & Build

```bash
# Production frontend build
cd client && npm run build

# Backend syntax check
cd ../server && node --check seed.js && node --check app.js
```

---

## AI Usage Declaration

AI assistance was used for project scaffolding, implementation support, code review, and documentation. All generated code was reviewed against the project requirements. No real patient data or secrets were used.
