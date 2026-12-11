# GenXCode — Recruitment 2026 Portal

Official recruitment portal and reviewer dashboard for **GenXCode** (`code - create - conquer`), built with Next.js (App Router), TypeScript, Tailwind CSS, GSAP + Lenis, and MongoDB/Mongoose.

## Features

- **Public Recruitment Portal (`/`)**: Atmospheric hero canvas, scroll-swept `About GenXCode` reveal, horizontal `How We Work` showcase, selection process timeline, and multi-step `#apply` form (`Identity` → `Pitch`) with localStorage draft auto-save and real `GXC-2026-XXXX` Application Receipts.
- **Hardened Submission API (`POST /api/apply`)**: Server-side `RECRUITMENT_OPEN` gate, IP rate limiting, NoSQL operator filtering, honeypot bot rejection, Zod validation, and duplicate email/roll number (`409 Conflict`) enforcement.
- **Admin Review Dashboard (`/admin`)**: Constant-time password auth (`crypto.timingSafeEqual`) + HMAC-SHA256 `HttpOnly` session cookies, cohort metrics, search/filter bar, slide-over applicant review drawer (`PATCH /api/applicants/[id]`), and formula-safe `.csv` export.

## Setup

1. Install dependencies:
   ```bash
   npm install
   ```
2. Copy `.env.example` to `.env.local` and configure:
   ```env
   MONGODB_URI=your_mongodb_connection_string
   ADMIN_PASSWORD=your_strong_admin_password
   ADMIN_SESSION_SECRET=your_random_secret_at_least_16_chars
   RECRUITMENT_OPEN=true
   ```
3. Run development or production build:
   ```bash
   npm run dev
   # or
   npm run build && npm start
   ```
