# Mission Language Training Center — Website & Institute Management System

Full-stack dynamic educational platform and institute management system for **Mission Language Training Center, Chittagong, Bangladesh**.

## Architecture Overview

- **Frontend**: React 19, TypeScript, Tailwind CSS v4 (Light & Dark modes), React Router, Lucide Icons, Motion.
- **Backend**: Node.js + Express (`server.ts`) with Zod input validation, scrypt password hashing, HMAC-SHA256 session tokens + HttpOnly cookies, rate limiting, NoSQL injection sanitization, CSRF origin guards, and immutable `AuditLog` tracking.
- **Database**: MongoDB via Mongoose (`server/models/mongooseModels.ts`) when `MONGODB_URI` is configured. When `MONGODB_URI` is omitted in local preview, a disk-persisted MongoDB-compatible document engine (`./data/mltc_db.json`) preserves all records, enforces unique/compound indexes, and runs atomic transaction locks without data loss.
- **Automation (`node-cron`)**: Runs server-side every 15 minutes to detect overdue installments, queue reminder notifications, expire notices, auto-submit expired online exam attempts, and retry failed SMS deliveries.

## Quick Start

1. Install dependencies:
   ```bash
   npm install
   ```
2. Configure `.env` using `.env.example`:
   - `MONGODB_URI` (MongoDB Atlas connection string)
   - `AUTH_SECRET` (random 32+ char signing secret)
   - `APP_URL` (public base URL for email verification links & payment gateway callbacks)
   - `SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_PASS`, `EMAIL_FROM`
   - `SSLCOMMERZ_STORE_ID`, `SSLCOMMERZ_STORE_PASSWORD`, `SSLCOMMERZ_IS_LIVE`
   - `BKASH_APP_KEY`, `BKASH_APP_SECRET`, `BKASH_USERNAME`, `BKASH_PASSWORD`, `BKASH_BASE_URL`
   - `SMS_API_URL`, `SMS_API_KEY`, `SMS_API_SECRET`, `SMS_SENDER_ID`
3. Start development server on port `3000`:
   ```bash
   npm run dev
   ```
4. Build for production & run:
   ```bash
   npm run build
   npm start
   ```

## Deploying to Vercel

`vercel.json` and `api/index.ts` are configured to deploy the Vite SPA (`dist/`) and the Express `/api/*` backend together on Vercel:
1. Push this repository to GitHub (or import the project directory into Vercel) or run `npx vercel --prod` locally.
2. Add the required Environment Variables in Vercel Project Settings:
   - `MONGODB_URI` (required for persistent storage on Vercel — serverless `/tmp` is ephemeral)
   - `AUTH_SECRET` (random 32+ character signing key so user sessions stay valid across serverless cold starts)
   - `CRON_SECRET` (optional bearer secret for the daily `/api/cron/run` job configured in `vercel.json`)
   - `APP_URL` (your production Vercel domain, e.g. `https://your-project.vercel.app`)
   - Plus optional `SMTP_*`, `SSLCOMMERZ_*`, `BKASH_*`, and `SMS_*` keys from `.env.example`.

## First-Run Super Admin Setup

No hardcoded admin credentials or fake seed records are created automatically.
1. Open `/admin-setup` (or click **Complete Admin Setup** in the top banner).
2. Create the initial **Super Admin** account. Once claimed, `/api/auth/bootstrap-admin` permanently locks itself.
3. From the Admin Console, create Mentors, Courses (e.g. `german-a1`, `korean-language`, `english-speaking`, `japanese-n5`), Batches, Notices, and customize Website CMS settings.

## Key Business & Security Rules Enforced on Backend

- **Email Verification Gate**: Students must verify their email address before enrolling or paying installments.
- **Duplicate Enrollment Protection**: Compound constraint on `(studentId, courseId)` prevents concurrent or duplicate enrollments in the same course.
- **Payment Rules**:
  - Minimum initial down payment: **BDT 10,000** (rejected below 10,000 on backend & frontend).
  - Minimum installment payment: **BDT 5,000** (rejected below 5,000 on backend & frontend).
  - Overpayment prevention & atomic balance recalculation across `Enrollment`, `InstallmentPlan`, and `Installment`.
  - **Bangla QR** payments enter `Pending Verification` until verified by Admin or Accountant.
  - **SSLCommerz** and **bKash** verify transactions server-side via gateway validation APIs / IPN before marking `paid`.
- **Attendance & Automated SMS**:
  - Duplicate attendance per `(sessionId, studentId)` is blocked; corrections after finalization create an `AuditLog`.
  - Finalizing attendance queues idempotent SMS notifications (`present` and `absent` templates) only for consented students.
- **Online Exams**: Server-side attempt limits, timer expiry enforcement, auto-save, automatic objective grading, manual subjective grading, and unpublished result isolation.

## Core API Endpoints

- `GET /api/health` — Server and database mode health check
- `POST /api/auth/bootstrap-admin`, `POST /api/auth/register`, `GET /api/auth/verify-email`, `POST /api/auth/login`, `GET /api/auth/me`
- `GET /api/public/home`, `GET /api/public/courses`, `GET /api/public/courses/:slug`, `POST /api/public/contact`
- `POST /api/enrollments`, `GET /api/enrollments/my`, `PATCH /api/enrollments/:id/status`
- `POST /api/payments/installment`, `POST /api/payments/:id/verify`, `POST /api/payments/:id/refund`, `GET /api/payments/:id/receipt`
- `POST /api/attendance/sessions`, `POST /api/attendance/sessions/:id/mark`, `POST /api/attendance/sessions/:id/finalize`
- `POST /api/exams/:id/start`, `POST /api/exams/attempts/:attemptId/answer`, `POST /api/exams/attempts/:attemptId/submit`
- `GET /api/admin/overview`, `GET /api/admin/reports`, `PUT /api/admin/settings`
