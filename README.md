# HYOX PEMA – Patient Record System

A full-stack Next.js clinical patient record management application built for **HYOX PEMA** (Hyperbaric Oxygen Therapy at PEMA Wellness, clinically enabled by HYOX). It digitizes the seven active HYOX PEMA HBOT patient-record medical forms, stores submissions in MongoDB Atlas via Mongoose, and manages patient records using server-generated atomic sequential Patient IDs (`Hyox-Pema-C01`, `Hyox-Pema-C02`, ...).

## Technology Stack

- **Framework:** Next.js (App Router, TypeScript)
- **Styling & UI:** Tailwind CSS, Shadcn UI (`@base-ui/react`), Lucide React Icons
- **Forms & Validation:** React Hook Form, Zod
- **Notifications:** Sonner
- **Database:** MongoDB Atlas with Mongoose ODM
- **Authentication:** Auth.js (`next-auth`) with Credentials provider and `bcryptjs` password hashing

## Prerequisites

- Node.js 20+ and npm
- A MongoDB Atlas cluster (or MongoDB instance)

## Installation

```bash
cd patient-record-system
npm install
```

## Environment Variable Setup

Create or edit `.env.local` in the project root (`patient-record-system/.env.local`):

```env
MONGODB_URI=your_mongodb_atlas_connection_string
MONGODB_DB_NAME=hyox_patient_records

AUTH_SECRET=your_secure_auth_secret
AUTH_URL=http://localhost:3000
```

> Paste your MongoDB Atlas connection string into `MONGODB_URI=` in `.env.local`. Never commit `.env.local` to source control (it is excluded by `.gitignore`), and never expose `MONGODB_URI` with a `NEXT_PUBLIC_` prefix.

If `MONGODB_URI` is missing or the database is unreachable, the application starts safely and presents a **Database Configuration Required** screen instead of falling back to mock or local storage data.

## MongoDB Atlas Configuration

1. Create a MongoDB Atlas cluster and configure a database user with read/write permissions on `hyox_patient_records`.
2. Add your application server / development IP addresses to MongoDB Atlas Network Access (ensure TLS/SSL is enabled).
3. Copy the SRV connection string (`mongodb+srv://...`) into `MONGODB_URI` in `.env.local`.
4. Verify database connectivity via `GET http://localhost:3000/api/health`.

## Secure First-User Setup

No hardcoded default passwords exist in the codebase.

1. Start the application and visit `http://localhost:3000`.
2. When the `users` collection is empty, `/login` automatically presents the **Initial System Setup** form to create the first Administrator / Physician / Clinician account (minimum 10-character password).
3. Once the initial user exists, the `/api/auth/setup` endpoint is permanently locked (`403 Forbidden`).
4. Additional staff accounts can be created by an Administrator via `POST /api/users` or via the CLI helper:

```bash
node scripts/create-user.mjs "Dr. Full Name" "doctor@clinic.example" "StrongPassword123!" "physician"
```

Supported roles: `admin`, `physician`, `clinician`, `technician`, `staff`.

## Development & Production Commands

```bash
# Start development server at http://localhost:3000
npm run dev

# Lint
npm run lint

# Typecheck
npx tsc --noEmit

# Production build
npm run build

# Start production server
npm start
```

## Folder Structure

```text
patient-record-system/
├── scripts/
│   └── create-user.mjs          # CLI helper to provision additional staff users
├── src/
│   ├── app/
│   │   ├── (protected)/
│   │   │   ├── layout.tsx       # Auth + DB guard + AppShell (Records & Patients only)
│   │   │   ├── records/         # /records, /records/[patientId], /forms/[formType]
│   │   │   └── patients/        # /patients, /patients/[patientId], /edit
│   │   ├── api/                 # Route Handlers (/records, /patients, /forms, /health, /auth)
│   │   └── login/               # Secure login & first-user setup page
│   ├── components/
│   │   ├── auth/                # Login & initial setup client component
│   │   ├── forms/               # 7 active PDF-accurate digital forms + shared form shell
│   │   ├── layout/              # Collapsible sidebar (Records, Patients) & minimal header
│   │   ├── patients/            # Patient directory, edit, and add-form dialogs
│   │   ├── records/             # Records list, duplicate check, and 7 form cards
│   │   ├── shared/              # DatabaseConfigScreen, SignaturePad, StatusBadge
│   │   └── ui/                  # Shadcn UI primitives
│   ├── constants/               # Ordered metadata for the 7 active PDF forms
│   ├── lib/                     # MongoDB connector, Auth.js config, atomic ID generator, rate limiter
│   ├── models/                  # Mongoose schemas (7 collections)
│   ├── services/                # Server-side business logic & audit logging
│   ├── types/                   # Shared TypeScript interfaces
│   └── validations/             # Dedicated Zod draft & completion schemas for the 7 active forms
├── .env.example
└── .env.local
```

## Database Collections

1. `patients`: Stores core patient demographics, optional external PEMA registration number, status (`draft`, `registered`, `archived`), and unique `patientId` (`Hyox-Pema-C01`, `Hyox-Pema-C02`, ...). Age is computed dynamically from `dateOfBirth`.
2. `formSubmissions`: Stores every digital form submission with `formType`, `formCode`, `formVersion`, `status` (`draft` / `completed`), `revision`, `sessionNumber`, `courseRef`, and Zod-validated `formData`.
3. `counters`: Atomic sequence counter (`hyox-pema-patient`) for concurrency-safe Patient ID generation.
4. `courses`: Internal HBOT course tracking linked to `patientRef` so returning patients preserve previous course histories.
5. `users`: Staff credentials with `bcryptjs` password hashes, roles, and active status.
6. `formRevisions`: Immutable snapshots of previously finalized/signed form submissions whenever an amendment is recorded (storing author, timestamp, and reason for amendment).
7. `auditLogs`: Records operational events (`RECORD_CREATED`, `RECORD_ACCESSED`, `PATIENT_UPDATED`, `FORM_CREATED`, `FORM_UPDATED`, `FORM_FINALIZED`, `FORM_AMENDED`, `AUTH_LOGIN`, `AUTH_SETUP`, `AUTH_FAILED`) without logging medical form payloads.

## Patient ID Generation Logic

When a user clicks **Add New Record**, the server checks MongoDB connectivity and calls `generateNextPatientId()` in `src/lib/patient-id.ts`. It executes an atomic `findOneAndUpdate(..., { $inc: { sequence: 1 } }, { upsert: true })` against the `counters` document `hyox-pema-patient` and formats the unique ID as `Hyox-Pema-C01`, `Hyox-Pema-C02`, etc. Allocated IDs are never reused or regenerated when editing individual forms.

## Form Creation, Repeatable Submissions, and Amendments

The active patient record workflow includes seven forms matching the original HYOX PEMA PDF documents (preserving original document codes):
1. Initial Medical Assessment for Hyperbaric Oxygen Therapy (`HYOX-PEMA-HBOT-F01`, 11 sections, auto-BMI, auto-Age)
2. Informed Consent for Hyperbaric Oxygen Therapy (`HYOX-PEMA-HBOT-F02`)
3. Patient Declaration and Chamber Safety Undertaking (`HYOX-PEMA-HBOT-F03`)
4. Daily Pre Session Health Declaration (`HYOX-PEMA-HBOT-F04`, repeatable)
5. HBOT Session Treatment Record (`HYOX-PEMA-HBOT-F06`, repeatable)
6. Course Completion and Follow Up Form (`HYOX-PEMA-HBOT-F08`, repeatable per course)
7. Client Feedback Form (`PEMA-HYOX-FEEDBACK`, supports anonymous unlinked submissions)

> Note: `HYOX-PEMA-HBOT-F05` (HBOT Pre Entry Safety Timeout Checklist) and `HYOX-PEMA-HBOT-F07` (Adverse Event and Clinical Incident Report) are outside the active patient record management scope. Any historical F05/F07 records stored in MongoDB remain preserved in the database while being excluded from the active interface. Removing F05 from this software does not remove the clinic's pre-entry safety verification requirements.

- **Save Draft** preserves partial entries without requiring completion fields.
- **Save Form** validates all required clinical/safety fields with Zod and locks the record against silent overwrites (`revision` optimistic concurrency check).
- **Amend Form** on completed records requires a documented reason, archives the prior signed version into `formRevisions`, and increments the revision number.

## Authentication & Authorization

- All `(protected)` routes and `/api/*` endpoints (except `/api/health` and `/api/auth/*`) require a valid Auth.js session.
- Passwords are hashed using `bcryptjs` (cost factor 12).
- Rate limiting is applied to login, initial setup, and record creation endpoints.
- Medical form payloads are never stored in `localStorage` or written into application logs.

## Backup & Recovery Considerations

- Enable automated continuous cloud backups / point-in-time recovery in MongoDB Atlas.
- Regularly test restores into an isolated staging database before clinical deployment.
- Restrict MongoDB Atlas network access via IP allowlists or PrivateLink.

## Known Limitations & Clinical Approval Notice

- Several supplied PDF templates (`F02`–`F08`) carry the controlled status **"Clinical approval required"**. Clinic leadership must formally review and approve these digital forms and digital signature workflows before replacing paper records in live clinical practice.
- Rate limiting uses an in-memory sliding window per server instance; multi-instance production deployments should use a shared store such as Redis.
- Compliance with applicable healthcare privacy regulations must be formally assessed by the clinic prior to production rollout.

## Deployment Instructions

1. Provision MongoDB Atlas with TLS enabled and network allowlisting configured.
2. Set `MONGODB_URI`, `MONGODB_DB_NAME`, `AUTH_SECRET` (32+ random bytes), and `AUTH_URL` (HTTPS origin) in your hosting environment.
3. Build and start with `npm run build && npm start` behind an HTTPS reverse proxy.
4. Complete the one-time Initial System Setup on `/login` immediately after deployment.
