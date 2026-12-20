# CloudWise — Cloud Service Model & Cost Advisor

## 1. Project Overview

- **Project Name:** CloudWise — Cloud Service Model & Cost Advisor
- **Student Name:** Ishant Tripathi
- **University Roll Number:** `<SET_YOUR_ROLL_NUMBER>` (configured via `ROLL_NO` env var)
- **Section:** CSE22 (2nd Year B.Tech CSE, ABES Engineering College, Ghaziabad)
- **Problem Chosen:** Problem 2 — CloudWise
- **Summary (13 words):** Recommends cloud models, compares ABES rate-card costs, and simulates 24-hour elastic scaling.

---

## 2. System Parameters

All Page 1 system parameters and ABES Cloud Rate Card values are centralized in a single configuration file: **`src/config/cloudwise.config.ts`**.

| Parameter | Value | Config Key |
| --- | --- | --- |
| Target Utilisation | **70%** per instance | `SYSTEM_PARAMETERS.targetUtilization` (`0.7`) |
| Minimum Instances | **1**, at every hour | `SYSTEM_PARAMETERS.minInstances` (`1`) |
| Scale-Up Delay | **1 hour** (new instances serve traffic from the next hour) | `SYSTEM_PARAMETERS.scaleUpDelayHours` (`1`) |
| Billing Month | **30 days = 720 hours** | `SYSTEM_PARAMETERS.daysPerMonth` / `hoursPerMonth` |

**Instance Sizing Formula:**
```text
Instances needed in hour h = MAX(1, CEILING(requests_per_second / (instance_capacity * 0.70)))
```

**ABES Cloud Rate Card (Fictional Simulated Prices in `src/config/cloudwise.config.ts`):**
- IaaS VM Small (2 vCPU, 4 GB): ₹4/hr, 100 req/s
- IaaS VM Medium (4 vCPU, 8 GB): ₹8/hr, 200 req/s
- IaaS VM Large (8 vCPU, 16 GB): ₹16/hr, 400 req/s
- Reserved IaaS (any size): 40% discount, charged for all 720 hours/month
- PaaS App Instance: ₹6/hr, 150 req/s
- SaaS Subscription: ₹150/user/month, unlimited req/s
- On-Premise Server (= VM Large): ₹2,40,000 one-time over 36 months + ₹3,000/month upkeep, 400 req/s
- Storage: ₹2/GB-month · Data Transfer Out: ₹5/GB

---

## 3. Technical Architecture

![CloudWise Architecture Diagram](docs/architecture-diagram.png)

*(PDF version also included at `docs/architecture-diagram.pdf`)*

| Layer | Technology & Hosting | Service Model | Why This Model Was Chosen |
| --- | --- | --- | --- |
| **Frontend (UI)** | Next.js 14 (App Router), TypeScript, Tailwind CSS, Recharts on **Vercel Hobby** | **PaaS** | Automatic global edge CDN, HTTPS, and zero server administration. |
| **Backend (API)** | Next.js API Route Handlers on **Vercel Serverless Functions** | **PaaS / FaaS** | Stateless request handling with instant horizontal scaling and scale-to-zero when idle. |
| **Database** | **Neon PostgreSQL (Free Tier)** via `pg` (`node-postgres`) | **PaaS (DBaaS)** | Managed relational PostgreSQL with 4 normalized tables, SSL encryption, and persistent storage across redeploys. |
| **Object Storage** | Not required (PDF reports are generated client-side via `jsPDF`) | N/A | Eliminates storage bucket cost and keeps the server completely stateless. |
| **Source & CI/CD** | **GitHub** Public Repository + Vercel Git Integration | **SaaS** | Automated build/deploy pipeline and real Git commit hash injection for `GET /health`. |

---

## 4. Proof of Zero Cost

- **Vercel Hobby (Free Plan):** Personal non-commercial tier — 100 GB bandwidth, 100 GB-hours of serverless functions, and 100,000 function invocations/month. Pauses instead of billing if exceeded.
- **Neon PostgreSQL (Free Tier):** 1 GB storage, 100 compute-hours/month, scales to zero after 5 minutes of inactivity, no expiry.
- **GitHub (Free Public Repo):** Unlimited public repositories and commits.
- **Zero-Cost Confirmation:** **No credit card or debit card was entered on any platform, and no paid or pay-as-you-go plan was started.** Total cost: **₹0**.

---

## 5. Scaling to 800 Users

If all **800 ABES students** open CloudWise simultaneously:
1. **Static & UI Layer (Handled Seamlessly):** Next.js pages, CSS, and JavaScript bundles are served directly from Vercel's edge CDN without hitting backend compute. Client-side live calculations and PDF generation run inside each student's browser.
2. **Stateless API Layer (`POST /api/estimate`, `GET /health`):** Vercel Serverless Functions automatically spin up concurrent isolated instances to handle parallel HTTP requests with no shared memory bottleneck.
3. **What Fails First (Bottleneck):** If hundreds of students click **Save Scenario** (`POST /api/scenarios`) at the exact same second, **Neon Free Tier PostgreSQL direct connections** (and cold-start wake-up latency of ~1–2 seconds if the DB was scaled to zero) will hit connection limits first.
4. **How Elasticity Handles It:**
   - Use Neon's **PgBouncer connection pooler URL** (`-pooler` hostname) in `DATABASE_URL` so hundreds of short-lived serverless function invocations multiplex cleanly over pooled database connections.
   - Keep `pg.Pool` `max: 5` with short idle timeouts (`10s`) per serverless container.
   - Add short `Cache-Control` / stale-while-revalidate headers on read-heavy `GET /api/scenarios` responses and horizontal serverless concurrency absorbs traffic spikes cleanly.

---

## 6. Setup and API

### Local Setup Instructions
1. Clone the repository and install dependencies:
   ```bash
   git clone https://github.com/IshantTripathi/cloudwise.git
   cd cloudwise
   npm install
   ```
2. Copy `.env.example` to `.env.local` and fill in your values:
   ```bash
   cp .env.example .env.local
   ```
   **Environment Variables (from `.env.example`):**
   - `DATABASE_URL` — Neon PostgreSQL connection string (with `?sslmode=require`) or local PostgreSQL URL
   - `ROLL_NO` — Your ABES university roll number (returned by `GET /health`)
   - `GIT_COMMIT_SHA` — Optional override (automatically read from `VERCEL_GIT_COMMIT_SHA` or `git rev-parse --short HEAD`)
3. Start the development server (the database schema auto-initializes on first query, or run `psql "$DATABASE_URL" -f db/schema.sql`):
   ```bash
   npm run dev
   ```
4. Run automated tests, TypeScript check, linter, and production build:
   ```bash
   npm test
   npm run typecheck
   npm run lint
   npm run build
   ```

### REST API Endpoints
Full request/response examples are documented in `docs/API.md` and `docs/DATABASE.md`.

| Method | Endpoint | Description |
| --- | --- | --- |
| `GET` | `/health` | Returns `{ "roll_no": "...", "problem": 2, "commit": "<git-sha>" }` |
| `POST` | `/api/estimate` | Validates workload JSON and returns recommendation, cost breakdown, mixed plan, break-even, and 24-hour elasticity simulation |
| `GET` | `/api/scenarios` | Lists all saved scenarios from PostgreSQL |
| `POST` | `/api/scenarios` | Persists a new scenario across all 4 normalized PostgreSQL tables |
| `GET` | `/api/scenarios/[id]` | Fetches full details for a shareable scenario URL (`/scenario/[id]`) |
| `PUT` | `/api/scenarios/[id]` | Updates scenario metadata/workload and recalculates all estimates in PostgreSQL |
| `DELETE` | `/api/scenarios/[id]` | Deletes a scenario (cascades to child tables) |
| `GET` | `/api/scenarios/compare?a=<id1>&b=<id2>` | Compares any two saved scenarios side by side |

---

## 7. Important Links

*(Replace placeholders below after pushing to GitHub and deploying to Vercel + Neon — no unverified links are fabricated here)*

- **Live Deployed Frontend:** `<ADD_VERCEL_URL_AFTER_DEPLOY>`
- **Live `/health` Endpoint:** `<ADD_VERCEL_URL_AFTER_DEPLOY>/health`
- **Public GitHub Repository:** `<ADD_GITHUB_REPO_URL_AFTER_PUSH>`
- **Demo Video (2–3 min):** `<ADD_UNLISTED_YOUTUBE_OR_DRIVE_LINK>`

---

## 8. Declaration

I declare that this project is my own individual work for the ABES Engineering College Cloud Hackathon 2026 (Problem 2 — CloudWise) and that I understand and can explain every file, calculation, API route, and database query during the viva.

**AI Tools Used:**
- **Google Gemini:** Used as a coding and architecture assistant for scaffolding the Next.js TypeScript application, writing unit tests, designing Tailwind UI components, and generating documentation. All business logic, ABES rate card formulas, recommendation rules, and deployment configurations were reviewed, verified, and tested.
