# CareBridge — Healthcare Platform (Portfolio Project)

CareBridge is a full-stack **MERN (MongoDB, Express, React, Node.js)** healthcare platform that connects patients with verified doctors. Patients can discover specialists, book appointments, manage medical records, prescriptions, and reviews. Doctors get a complete clinical profile, license upload, and availability workspace. **Admins and Super Admins** oversee platform trust and safety through **manual doctor and license verification**.

> **Educational project. Not for real medical use.** All doctors, patients, medical records, and prescriptions are fictional sample data.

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
client/          Vite + React + Tailwind CSS frontend (includes vercel.json SPA rewrite)
server/          Express + MongoDB/Mongoose REST API, models, controllers, validators, seed.js
postman/         Full Postman collection, environment file, and upload fixtures
CareBridge - MERN Group Project Assignment (Healthcare).md   Original assignment specification
```

## Tech Stack

| Layer | Technology |
|---|---|
| Frontend | React 18, React Router v7, Axios, Context API, Tailwind CSS, Vite |
| Backend | Node.js (>= 18), Express 4 (MVC + service layer + middleware) |
| Database | MongoDB with Mongoose 8 |
| Auth & Security | bcryptjs, JWT (`jsonwebtoken`), Helmet, CORS, `express-rate-limit` on auth routes |
| File uploads | Multer (memory storage, MIME + size validation) → Cloudinary |
| Validation | `express-validator` on body, params, and query |
| API testing | Postman / Newman collection (positive + negative tests) |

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
| `CLIENT_URL` | Frontend origin(s) allowed by CORS, default `http://localhost:5173` (comma-separated for multiple origins) |
| `TZ` | Server timezone for date/slot rules (recommended `Asia/Kolkata`, especially on UTC hosts like Render) |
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
  "pagination": { "page": 1, "limit": 10, "total": 42, "totalPages": 5, "hasNext": true, "hasPrev": false }
}
```

Use `pagination.hasNext` and `pagination.hasPrev` to drive Next/Previous buttons (`page` starts at 1, `limit` is capped at 50).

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
- `POST /api/appointments/:id/prescription` (appointment doctor, only when `Completed`), `GET /api/appointments/:id/prescription` (involved patient/doctor; `data: null` if none yet), `GET /api/prescriptions/my` (Patient or Doctor — each sees their own), `GET /api/prescriptions/:id` (involved patient/doctor), `PUT /api/prescriptions/:id` (creator doctor).
- `POST /api/records` (Patient, multipart field `file`), `GET /api/records/my`, `GET /api/records/:id` (owner patient, or doctor only if attached to their appointment — BR8), `DELETE /api/records/:id` (owner patient, blocked with `409` while attached to an active appointment — BR13).
- `GET /api/doctors/:id/reviews` (public, includes `ratingAverage` and `ratingCount`), `POST /api/appointments/:id/review` (owner patient, `Completed` only), `GET /api/appointments/:id/review` (involved patient/doctor; `data: null` if none), `PUT /api/reviews/:id` (author), `DELETE /api/reviews/:id` (author, Admin, or Super Admin).
- `GET /api/dashboard/patient` and `GET /api/dashboard/doctor` — live database-backed statistics plus `verificationStatus`.

### Business Rules Highlights

- **BR1/BR2:** One active appointment per doctor and per patient at a date/start time; duplicates return `409`.
- **BR3:** Booking must be inside the doctor's weekly schedule, not a leave day, not in the past, and within 30 days.
- **BR4:** Only approved, non-blocked doctors can be booked or appear in public search.
- **BR5/BR6:** Patient cancellation requires 2 hours' notice; doctors must supply a cancellation reason; only the appointment doctor can confirm/complete/mark no-show.
- **BR7–BR13:** Prescription/review uniqueness, strict record access control, role guards, automatic rating recalculation, fee snapshots, and protection of records attached to active appointments.

---

## Database Schema / ER Diagram

Rendered diagram: [PNG](docs/er-diagram.png) · [SVG](docs/er-diagram.svg)

![CareBridge Database ER Diagram](docs/er-diagram.png)

<details>
<summary>Mermaid ER source</summary>

```mermaid
erDiagram
    USER ||--o| DOCTORPROFILE : "has (role=doctor)"
    USER ||--o{ APPOINTMENT : "books (patient)"
    USER ||--o{ MEDICALRECORD : "owns"
    USER ||--o{ PRESCRIPTION : "receives"
    USER ||--o{ REVIEW : "writes"
    USER ||--o{ DOCTORPROFILE : "verifies (verifiedBy)"

    SPECIALIZATION ||--o{ DOCTORPROFILE : "categorizes"
    DOCTORPROFILE ||--|| AVAILABILITY : "has schedule"
    DOCTORPROFILE ||--o{ APPOINTMENT : "receives (doctor ref)"
    DOCTORPROFILE ||--o{ PRESCRIPTION : "issues"
    DOCTORPROFILE ||--o{ REVIEW : "rated by"

    APPOINTMENT }o--o{ MEDICALRECORD : "sharedRecords (BR8)"
    APPOINTMENT ||--o| PRESCRIPTION : "appointment (unique, BR7)"
    APPOINTMENT ||--o| REVIEW : "appointment (unique, BR9)"

    USER {
        ObjectId _id PK
        string name
        string email UK
        string password "bcrypt hash, select:false"
        string role "patient | doctor | admin | superadmin"
        boolean isBlocked
        string phone
        object avatar "url, publicId"
        date dateOfBirth
        string gender
        string bloodGroup
        string allergies
        object emergencyContact "name, phone"
    }

    SPECIALIZATION {
        ObjectId _id PK
        string name UK
        string description
    }

    DOCTORPROFILE {
        ObjectId _id PK
        ObjectId user FK "unique -> User"
        ObjectId specialization FK "-> Specialization"
        string qualification
        number experienceYears
        number fee
        string clinicName
        string city
        string bio
        string[] languages
        object license "url, publicId, resourceType"
        string verificationStatus "Pending | Approved | Rejected"
        string rejectionReason
        ObjectId verifiedBy FK "-> User"
        date verifiedAt
        number ratingAverage
        number ratingCount
    }

    AVAILABILITY {
        ObjectId _id PK
        ObjectId doctor FK "unique -> DoctorProfile"
        number slotDuration "15 | 20 | 30"
        object[] weeklySchedule "7 entries: day, isWorking, startTime, endTime"
        object[] leaves "date, reason"
    }

    APPOINTMENT {
        ObjectId _id PK
        ObjectId patient FK "-> User"
        ObjectId doctor FK "-> DoctorProfile"
        string date "YYYY-MM-DD"
        string startTime "HH:mm"
        string endTime "HH:mm"
        string reason
        string status "Booked | Confirmed | Completed | Cancelled | NoShow"
        number fee "snapshot at booking (BR12)"
        ObjectId cancelledBy FK "-> User"
        string cancelReason
        ObjectId[] sharedRecords FK "-> MedicalRecord (BR8)"
    }

    MEDICALRECORD {
        ObjectId _id PK
        ObjectId patient FK "-> User"
        string title
        string type "Lab Report | X-Ray | Scan | Prescription | Other"
        string recordDate
        object file "url, publicId, resourceType, originalName"
    }

    PRESCRIPTION {
        ObjectId _id PK
        ObjectId appointment FK "unique -> Appointment"
        ObjectId patient FK "-> User"
        ObjectId doctor FK "-> DoctorProfile"
        string diagnosis
        object[] medicines "name, dosage, frequency, duration"
        string advice
        string followUpDate
    }

    REVIEW {
        ObjectId _id PK
        ObjectId appointment FK "unique -> Appointment"
        ObjectId patient FK "-> User"
        ObjectId doctor FK "-> DoctorProfile"
        number rating "1..5"
        string comment
    }
```

</details>

Key constraints and indexes:
- Unique indexes: `User.email`, `Specialization.name`, `DoctorProfile.user`, `Availability.doctor`, `Prescription.appointment`, `Review.appointment`.
- Partial unique indexes on `Appointment` (BR1/BR2 race-condition safety): `uniq_active_doctor_slot` on `(doctor, date, startTime)` and `uniq_active_patient_slot` on `(patient, date, startTime)`, both with `partialFilterExpression: { status: { $in: ['Booked', 'Confirmed'] } }`. Cancelled/completed/no-show appointments are excluded, so freed slots can be rebooked immediately.
- Embedded subdocuments: `Availability.weeklySchedule` (7 day entries) and `Availability.leaves` (leave `_id` is the subdocument id used by `DELETE /availability/leaves/:leaveId`), `User.avatar`, `DoctorProfile.license`, and `MedicalRecord.file` (Cloudinary metadata).

---

## Deployment (MongoDB Atlas + Render + Vercel)

### 1. MongoDB Atlas
1. Create a free M0 cluster, create a database user, and allow network access from `0.0.0.0/0` (Render outbound IPs are dynamic on free plans).
2. Copy the SRV connection string and run the seed script once against it:

```bash
cd server
# On Windows PowerShell: $env:MONGO_URI="mongodb+srv://..." ; npm run seed -- --fresh
MONGO_URI="mongodb+srv://<user>:<password>@<cluster>.mongodb.net/carebridge?retryWrites=true&w=majority" npm run seed -- --fresh
```

### 2. Backend on Render (Web Service)
| Setting | Value |
|---|---|
| Root Directory | `server` |
| Runtime | `Node` (>= 18) |
| Build Command | `npm install` |
| Start Command | `npm start` |
| Health Check Path | `/api/health` |

Environment variables on Render: `MONGO_URI`, `JWT_SECRET` (long random value), `JWT_EXPIRE` (`7d`), `CLIENT_URL` (your Vercel URL, e.g. `https://your-app.vercel.app` — multiple origins can be comma-separated), `CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY`, `CLOUDINARY_API_SECRET`, and `TZ=Asia/Kolkata`.

### 3. Frontend on Vercel
| Setting | Value |
|---|---|
| Root Directory | `client` |
| Framework Preset | `Vite` |
| Build Command | `npm run build` |
| Output Directory | `dist` |

Environment variable on Vercel: `VITE_API_URL=https://<your-render-service>.onrender.com/api` (must end with `/api`).
`client/vercel.json` already rewrites all paths to `/index.html` so React Router deep links work on refresh.

> **Live URLs:** _(add the deployed Render and Vercel URLs here once deployment is completed.)_

---

## Postman Tests

Files in `postman/`:
- `CareBridge.postman_collection.json` — **371 requests** covering **all 49 spec routes** plus 4 extra routes (`POST /auth/admin-login`, `DELETE /users/me`, `GET /appointments/:id/prescription`, `GET /appointments/:id/review`), with positive flows for Modules 1–12 and BR1–BR14.
- `CareBridge.postman_environment.json` — environment `CareBridge Local` containing `baseUrl` (`http://localhost:5000/api`).
- `fixtures/` — sample upload files (`sample-record.pdf`, `sample-license.pdf`, `sample-avatar.png`, `sample-notes.txt` for invalid-mimetype 400 tests).

Coverage summary:
- Every request declares explicit auth (`noauth` or `Bearer {{specificToken}}`).
- Folder `12 Negative Tests` is organized into `401`, `403`, `404`, `409`, and `400` subfolders. Every response also passes a collection-level test asserting that no password field or bcrypt hash leaks.
- Folders `13 Account Deletion` and `14 Review Moderation (Admin Delete)` run after `12` so shared IDs stay alive through all negative tests.

### Prerequisites before running
1. **Fresh seed:** run `npm run seed -- --fresh` on a fresh database, then start the server. Tests rely on clean seeded relationships (e.g., seeded past `Confirmed` appointments at `11:00`, `11:30`, `12:00` on the previous working day).
2. **Cloudinary credentials** must be configured in `server/.env` (uploads perform real uploads and clean up replaced/deleted files).
3. **Auth rate limiter budget (important):** `POST /auth/register`, `POST /auth/login`, and `POST /auth/admin-login` share `authLimiter` (`max: 20` per `15 min` per IP, counting both successful and failed requests). One full collection run makes **14** limiter calls (13 in `01 Auth` + 1 blocked-user login in `11 Admin`).
   - **Run the collection at most once per 15 minutes against the same server process**, or **restart the backend server** between runs to reset the in-memory limiter store. Re-running immediately on the same server process will hit `429` and fail tests that expect `200`/`401`/`403`.

### Run with Newman (CLI)

Run from the **repository root** so relative fixture paths resolve:

```bash
# Run against local server (server running at http://localhost:5000/api):
npx --yes newman run postman/CareBridge.postman_collection.json -e postman/CareBridge.postman_environment.json
```

To point at another server (for example a deployed Render instance) without editing files:

```bash
npx --yes newman run postman/CareBridge.postman_collection.json \
  -e postman/CareBridge.postman_environment.json \
  --env-var "baseUrl=https://<your-render-service>.onrender.com/api"
```

`--env-var baseUrl=...` overrides both the environment value and the collection default for the run.

### Run in Postman Desktop

1. Import `postman/CareBridge.postman_collection.json` and `postman/CareBridge.postman_environment.json`, select the **CareBridge Local** environment, and ensure `baseUrl` points to your API (`http://localhost:5000/api` locally or your Render `/api` URL).
2. File upload fields use collection variables that default to paths relative to the repository root:
   - `recordFile` → `postman/fixtures/sample-record.pdf`
   - `licenseFile` → `postman/fixtures/sample-license.pdf`
   - `avatarFile` → `postman/fixtures/sample-avatar.png`
   - `textFile` → `postman/fixtures/sample-notes.txt`
   - If Postman Desktop cannot resolve those relative paths on your machine, either **override `recordFile` / `licenseFile` / `avatarFile` / `textFile` with absolute paths** in the environment, or open each file-upload request body, click **Select Files**, and choose the matching file from `postman/fixtures/`. (Do not leave unresolved `{{...}}` in file `src`, because Newman/Postman disables file fields whose source path cannot be resolved.)
3. Use **Run collection** (Collection Runner) and run all folders in order (`00` → `14`). Avoid running single middle folders in isolation unless you understand which `pm.collectionVariables` tokens/IDs they expect from earlier folders (for isolated re-runs, run from `00 Setup` and `01 Auth` first — noting the rate-limiter budget above).

---

## Validation & Build

```bash
# Production frontend build
cd client && npm run build

# Backend syntax check
cd ../server && node --check seed.js && node --check app.js
```

---

## Advanced (Bonus) Features

CareBridge implements two focused advanced features from the assignment bonus list (Spec §16), with zero extra dependencies:

### 1. Race-condition-safe double-booking prevention (partial unique indexes)

- **What it does:** Prevents two concurrent requests from ever booking the same doctor slot (BR1) or creating two overlapping bookings for the same patient at the same time (BR2), even if both requests pass the application-level check at the exact same moment.
- **How it works:**
  - In `server/models/Appointment.js`, the two lookup indexes are defined as **partial unique indexes** (`uniq_active_doctor_slot` on `{ doctor: 1, date: 1, startTime: 1 }` and `uniq_active_patient_slot` on `{ patient: 1, date: 1, startTime: 1 }`) with `partialFilterExpression: { status: { $in: ['Booked', 'Confirmed'] } }`.
  - Because only `Booked` and `Confirmed` documents match the partial filter, MongoDB enforces uniqueness **only among active appointments**. Cancelling, completing, or marking an appointment `NoShow` removes it from the index automatically, so that slot can be booked again immediately without any partial-index hacks or soft-delete workarounds.
  - Application code in `bookingService.ensureNoDoubleBooking` still runs first for clean validation, and `appointmentController.create` additionally catches MongoDB `E11000` duplicate-key errors from the unique indexes and maps them to `409 Conflict` with the exact BR1 (`'This slot is already booked for this doctor'`) or BR2 (`'You already have an appointment at this time'`) message — never a generic `500`.
  - Mongoose creates these indexes automatically (`autoIndex` is enabled by default). Running `npm run seed -- --fresh` recreates a clean database with these indexes and seeded appointments that respect them.

### 2. Follow-up reminders on dashboards (from prescription `followUpDate`)

- **What it does:** Surfaces upcoming follow-up appointments directly on the patient and doctor dashboards so neither side forgets a scheduled follow-up.
- **How it works:**
  - Prescriptions store an optional `followUpDate` (`YYYY-MM-DD`). `datePlusDaysISO` in `server/utils/timeUtils.js` computes local calendar dates in the same `YYYY-MM-DD` format, so string range comparisons are exact.
  - `GET /api/dashboard/patient` returns `followUpReminders`: the patient's prescriptions whose `followUpDate` falls between **today and today + 14 days** (inclusive), sorted by earliest `followUpDate` (limit 5), populated with the prescribing doctor's name/specialization and appointment summary.
  - `GET /api/dashboard/doctor` returns `followUpReminders`: the prescriptions written by that doctor (`doctor: profile._id`) with `followUpDate` in the same 14-day window, sorted ascending (limit 5), populated with the patient's name and phone (empty array when the doctor profile doesn't exist yet).
  - The React dashboards (`PatientDashboard.jsx`, `DoctorDashboard.jsx`) render a **Follow-up reminders** card with links directly to the prescription detail page (`/prescriptions/:id`) and a friendly empty state when nothing is due. Seeded prescriptions use `followUpDate` offsets of `3–12` days so demo accounts show live reminders out of the box.

---

## Screenshots and Demo Video

The screenshots below were captured directly from the running React frontend connected to the seeded API (`seed.js -- --fresh`, all fictional data). The exact banner `Educational project. Not for real medical use.` appears on every screen.

### Public

| Screen | Route | Screenshot |
|---|---|---|
| Home & doctor discovery (search, filters, pagination) | `/` | ![Home & Doctor Discovery](docs/screenshots/01-home-directory.png) |
| Registration (Patient / Doctor only) | `/register` | ![Registration](docs/screenshots/02-register.png) |
| Patient & Doctor login (demo autofill cards) | `/login` | ![Login](docs/screenshots/03-login.png) |
| Admin / Super Admin portal login | `/admin/login` | ![Admin Login](docs/screenshots/04-admin-login.png) |
| Public doctor profile (details, slots, reviews) | `/doctors/:id` | ![Doctor Public Profile](docs/screenshots/05-doctor-public-profile.png) |

### Patient

| Screen | Route | Screenshot |
|---|---|---|
| Patient dashboard | `/patient/dashboard` | ![Patient Dashboard](docs/screenshots/06-patient-dashboard.png) |
| Book appointment (slot picker + fee snapshot) | `/patient/book/:doctorId` | ![Book Appointment](docs/screenshots/07-book-appointment.png) |
| My appointments (status & date filters, pagination) | `/patient/appointments` | ![My Appointments](docs/screenshots/08-patient-appointments.png) |
| Appointment detail (shared records & actions) | `/patient/appointments/:id` | ![Appointment Detail](docs/screenshots/09-patient-appointment-detail.png) |
| Medical records vault | `/patient/records` | ![Medical Records](docs/screenshots/10-medical-records.png) |
| My prescriptions | `/patient/prescriptions` | ![My Prescriptions](docs/screenshots/11-my-prescriptions.png) |
| Prescription printable view | `/patient/prescriptions/:id` | ![Prescription Print View](docs/screenshots/12-prescription-print-view.png) |
| Patient profile | `/patient/profile` | ![Patient Profile](docs/screenshots/13-patient-profile.png) |

### Doctor

| Screen | Route | Screenshot |
|---|---|---|
| Doctor dashboard | `/doctor/dashboard` | ![Doctor Dashboard](docs/screenshots/14-doctor-dashboard.png) |
| Doctor appointments (Today / Upcoming / Date, status filters) | `/doctor/appointments` | ![Doctor Appointments](docs/screenshots/15-doctor-appointments.png) |
| Appointment detail (confirm / complete / cancel / prescribe) | `/doctor/appointments/:id` | ![Doctor Appointment Detail](docs/screenshots/16-doctor-appointment-detail.png) |
| Weekly availability, slot duration & leave days | `/doctor/availability` | ![Availability & Leaves](docs/screenshots/17-doctor-availability.png) |
| Doctor profile & license verification status | `/doctor/profile` | ![Doctor Profile & Verification](docs/screenshots/18-doctor-profile-license.png) |
| Doctor's written prescriptions | `/doctor/prescriptions` | ![Doctor Prescriptions](docs/screenshots/19-doctor-prescriptions.png) |
| Write / edit prescription form | `/doctor/prescription/:appointmentId` | ![Edit Prescription](docs/screenshots/20-write-edit-prescription.png) |

### Admin & Super Admin

| Screen | Route | Screenshot |
|---|---|---|
| Admin overview (KPIs & status breakdown) | `/admin/dashboard` | ![Admin Overview](docs/screenshots/21-admin-dashboard.png) |
| User management (search, role filter, block/unblock) | `/admin/users` | ![Manage Users](docs/screenshots/22-admin-users.png) |
| Doctor verification queue (license review & approve/reject) | `/admin/doctors` | ![Verification Queue](docs/screenshots/23-admin-doctors-verification.png) |
| All appointments (read-only platform view) | `/admin/appointments` | ![Admin Appointments](docs/screenshots/24-admin-appointments.png) |
| Specializations management (BR14) | `/admin/specializations` | ![Specializations](docs/screenshots/25-admin-specializations.png) |

Demo video (3–5 minutes): _add the real YouTube/Google Drive link here after recording (pending human screen recording and narration)._
Required content to show in the recording:
1. Patient registers/logs in, searches and filters doctors, views slots, books an appointment, attaches a medical record, and views dashboard/records/prescriptions.
2. **Double booking attempt fails with `409`** — second patient (or same patient on overlapping slot) tries to book the same doctor slot and receives a clear conflict error.
3. Doctor logs in, confirms/completes the appointment, issues a prescription, and manages availability/leaves.
4. Patient views the prescription, leaves/edits a review, and verifies the doctor's rating updates (BR10).
5. Admin logs in via `/admin/login`, reviews a pending doctor license and approves/rejects them, and blocks/unblocks a user.

---

## AI Usage Declaration

AI assistance was used transparently during development. No `.env` secrets, API keys, database passwords, or real patient/health data were ever shared with any AI tool. All AI-generated suggestions were reviewed, tested against the running application and API test suite, and modified by the team where needed.

| Feature / Area | AI Tool Used | What we asked | What we reviewed, changed, or fixed ourselves |
|---|---|---|---|
| Core scaffolding & module architecture | ChatGPT / OpenCode coding agent | Suggested folder structure (MVC controllers, routes, validators, services) and Mongoose schema drafts for User, DoctorProfile, Appointment, Prescription, MedicalRecord, Review | Aligned models and field names with the assignment spec, adjusted indexes/enums (`status` values, `RECORD_TYPES`, `SLOT_DURATIONS`), and verified role-based route guards against BR11 |
| Slot generation & booking business rules (BR1–BR6) | OpenCode coding agent | Helped draft slot generation from `weeklySchedule` + `leaves` and conflict checks for doctor/patient double booking | Tested boundary cases (booking window 30 days, past slots, non-working days, leave days, non-grid times), verified BR5 2-hour patient cancellation and doctor cancellation reason, and fixed status transition order in `bookingService` / `appointmentController` |
| Prescriptions & reviews (BR7, BR9, BR10) | OpenCode coding agent | Helped wire `GET /appointments/:id/prescription` and `GET /appointments/:id/review` lookup endpoints and doctor `GET /prescriptions/my` scoping, plus React forms/print view | Fixed prescription controller ownership lookups (`doctorProfileFor` returning null for non-doctors so admin gets 403), enforced creator-only edit, verified `data: null` when empty, and confirmed `recalculateDoctorRating` returns `ratingAverage`/`ratingCount` to exact baseline after review update/delete |
| Auth, security & account deletion | OpenCode coding agent | Reviewed JWT `protect`/`authorize` flow, account deletion cleanup, and rate-limiter behavior | Confirmed `admin` role is never selectable on register, `password` uses `select: false` and never appears in responses, admin self-delete returns 403, deleted/blocked users are rejected by `protect`, and wrong current password on `change-password` or wrong password on `deleteMe` no longer triggers client-side logout/redirect |
| Frontend hooks & API state handling | OpenCode coding agent | Reviewed custom `useAsync` hook and list/detail unwrapping across screens | Fixed stale `useAsync` callbacks not refetching on dependency change, standardized list vs `{ user }` / `{ ... }` response unwrapping, and verified production build (`npm run build`) passes |
| Seed script & demo data | OpenCode coding agent | Assisted generating realistic fictional doctor/patient schedules, past `Confirmed` appointments, and sample license metadata | Replaced placeholder license links with real reachable sample PDF URLs (`resourceType: 'raw'`), added deterministic past `Confirmed` slots at `11:00`/`11:30`/`12:00` for demoing complete/no-show/Rx/review flows, and verified seed runs cleanly with `--fresh` |
| Postman collection & negative test suite | OpenCode coding agent | Helped design a 371-request collection covering all 49 spec routes + extras, dynamic slot pickers via `pm.sendRequest`, and 400/401/403/404/409 negative folders | Ran full Newman suites repeatedly against a freshly seeded server, fixed collection variable population (`variable` array), file-formdata `src` resolution, missing `endTime` variables, `pm.collectionVariables` scoping, and auth rate-limiter call budgeting until the full run passed with 0 failed assertions |
| Documentation, ER diagram & deployment config | OpenCode coding agent | Helped draft README setup/deployment/Postman docs, Mermaid ER diagram, `client/vercel.json` SPA rewrite, and Express proxy/CORS settings | Cross-checked every route, status code, env variable, and model field against the actual codebase and spec, added `trust proxy` and comma-separated `CLIENT_URL` support for Render/Vercel, and verified Mermaid matches the real Mongoose schemas |
| Bonus: Partial unique index race protection (BR1/BR2) | OpenCode coding agent | Proposed partial unique indexes with `partialFilterExpression` for active `Booked`/`Confirmed` statuses and `E11000` conflict handling | Verified MongoDB `partialFilterExpression` operator support against official docs, confirmed cancelled/completed/no-show slots remain rebookable, verified `keyPattern` patient/doctor mapping to the exact BR1/BR2 messages, and tested direct-duplicate and concurrent API booking scenarios |
| Bonus: Follow-up reminders on dashboards | OpenCode coding agent | Helped design the 14-day `followUpDate` window queries, `datePlusDaysISO` helper, and dashboard reminder cards | Checked populated field shapes (`doctor.user`, `specialization`, `patient`) against actual schemas, verified window boundaries (excludes past and >14-day dates and other users' prescriptions), adjusted seed follow-up offsets (`3–12` days) so demo dashboards show live reminders, and confirmed client build passes |
