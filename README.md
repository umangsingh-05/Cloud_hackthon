# CloudWise – Smart Cloud Service Recommendation & Cost Optimization Platform

Built for the **ABES Cloud Hackathon 2026 (Problem 2)**.

CloudWise helps startups select the right **Cloud Service Model** (`IaaS` / `PaaS` / `SaaS`) and **Deployment Model** (`Public` / `Private` / `Hybrid` / `Community`), compare 30-day monthly costs across all five options on the **ABES Cloud Rate Card**, and simulate **24-hour elastic scaling** with a realistic 1-hour scale-up delay — with **zero external AI APIs**, **zero paid services**, and **zero AWS dependencies**.

---

## Architecture Diagram

```mermaid
flowchart LR
  User["Browser / Judges"] --> NextUI["Next.js App Router UI\n(React + Tailwind + Recharts)"]
  NextUI --> Context["WorkloadProvider\n(In-Session Active Draft)"]
  Context --> Engine["Pure TypeScript Engine\n(config.ts · calculations.ts · recommendations.ts)"]

  User --> API_Est["POST /api/estimate"]
  User --> API_Health["GET /health & GET /api/health"]
  NextUI --> API_Scen["GET/POST /api/scenarios\nGET/DELETE /api/scenarios/[id]"]

  API_Est --> Zod["Zod Validation"] --> Engine
  API_Scen --> Zod2["Zod Validation"] --> Engine
  API_Scen --> Neon["Neon PostgreSQL\n(@neondatabase/serverless)"]
  API_Health --> Neon
```

---

## Features Implemented

### Mandatory Features
1. **8 Responsive Pages** with premium navy/blue/purple SaaS dashboard UI:
   - `/` — Landing / Dashboard (KPIs, quick templates, traffic & cost preview charts)
   - `/workload` — Workload Configuration (4 editable templates, 24-hour traffic sliders + inputs + presets)
   - `/recommendations` — Cloud Recommendations (1 Service Model + 1 Deployment Model + full rule trace + what-if toggles)
   - `/cost-comparison` — Monthly Cost Comparison (all 5 rate-card options, separated compute/storage/egress, Elastic vs Fixed Peak toggle, transparent assumptions)
   - `/elasticity` — Elasticity Simulator (70% target utilization, min 1 instance, 1h scale-up delay, SLA breach hours, waste %, savings)
   - `/scenarios` — Saved Scenarios (loaded from Neon PostgreSQL with search, loading/empty/error states, delete, copy share URL)
   - `/scenario/[id]` — Shareable Scenario Detail permalink
   - `/compare` — Scenario Comparison (side-by-side comparison + overlaid 24h traffic curves)
   - `/how-we-decide` — Complete transparent rule book & exact formulas for viva explanation
2. **ABES Cloud Rate Card** centralized in `src/lib/config.ts`.
3. **Neon PostgreSQL Persistence** (`db/schema.sql`) using parameterized tagged-template SQL queries (no `localStorage` or in-memory array pretending to be a database).
4. **REST APIs**:
   - `POST /api/estimate` — validates workload JSON & returns complete breakdown
   - `GET /health` — exact mandatory response format:
     ```json
     {
       "roll_no": "YOUR_ROLL_NUMBER",
       "problem": 2,
       "commit": "YOUR_COMMIT_HASH"
     }
     ```
   - `GET /api/health` — extended health check with live database ping
   - `GET / POST /api/scenarios`, `GET / DELETE /api/scenarios/[id]`

### Bonus Features
- **Mixed Reserved + On-Demand IaaS Optimizer** (global minimum sweep across `r = 0..peak`)
- **48-Month On-Premise vs Cloud Break-Even Chart**
- **Export Scenario Report as PDF** (clean print CSS rendering vector charts and exact `₹` rupee symbol via `window.print()` → Save as PDF)

---

## Project Structure

```text
├── db/schema.sql                     # Neon PostgreSQL schema
├── docs/sample-workloads.json        # Sample hackathon workloads
├── tests/calculations.test.ts        # Unit tests for math & recommendation rules
├── src/
│   ├── app/
│   │   ├── health/route.ts           # Mandatory GET /health
│   │   ├── api/
│   │   │   ├── estimate/route.ts     # POST /api/estimate
│   │   │   ├── health/route.ts       # GET /api/health
│   │   │   └── scenarios/            # PostgreSQL CRUD APIs
│   │   ├── workload/page.tsx
│   │   ├── recommendations/page.tsx
│   │   ├── cost-comparison/page.tsx
│   │   ├── elasticity/page.tsx
│   │   ├── scenarios/page.tsx
│   │   ├── scenario/[id]/page.tsx
│   │   ├── compare/page.tsx
│   │   ├── how-we-decide/page.tsx
│   │   └── page.tsx                  # Dashboard
│   ├── components/
│   │   ├── AppShell.tsx              # Responsive sidebar navigation
│   │   ├── SaveScenarioModal.tsx
│   │   ├── WorkloadContext.tsx
│   │   └── charts/                   # Recharts visualizations
│   └── lib/
│       ├── config.ts                 # Single source of truth for Rate Card & thresholds
│       ├── calculations.ts           # Cost, elasticity, optimizer, break-even engine
│       ├── recommendations.ts        # Rule-based recommendation engine
│       ├── templates.ts              # 4 startup workload templates
│       ├── validation.ts             # Zod schemas
│       ├── db.ts                     # Neon PostgreSQL parameterized queries
│       └── types.ts
└── .env.example
```

---

## Local Setup

### 1. Install Dependencies
```bash
npm install
```

### 2. Configure Environment Variables
Copy `.env.example` to `.env.local` and fill in your values:
```bash
cp .env.example .env.local
```

```env
DATABASE_URL=postgresql://USER:PASSWORD@HOST/DATABASE?sslmode=require
ROLL_NO=YOUR_ROLL_NUMBER
COMMIT_HASH=YOUR_COMMIT_HASH
NEXT_PUBLIC_APP_URL=http://localhost:3000
```

### 3. Initialize Neon PostgreSQL (Free Tier)
1. Create a free project at https://neon.tech (no credit card required).
2. Open the **SQL Editor** in Neon Console.
3. Paste and run the contents of [`db/schema.sql`](./db/schema.sql).
4. Copy the pooled connection string (`?sslmode=require`) into `DATABASE_URL`.

### 4. Run Tests & Development Server
```bash
npm test
npm run typecheck
npm run dev
```

Open http://localhost:3000.

---

## Zero-Cost Deployment (Vercel Hobby + Neon Free)

1. Push this repository to **GitHub**.
2. Go to https://vercel.com → **New Project** → import this repository.
3. In **Environment Variables**, add:
   - `DATABASE_URL` — your Neon PostgreSQL connection string
   - `ROLL_NO` — your ABES roll number
   - `COMMIT_HASH` — your git commit hash (also automatically falls back to `VERCEL_GIT_COMMIT_SHA` on Vercel!)
4. Click **Deploy**. Both frontend and Next.js API routes deploy automatically on Vercel Hobby (₹0).

---

## Testing Mandatory Features

### 1. Unit Tests (Calculations + Rules + Validation)
```bash
npm test
```

### 2. Verify `GET /health`
```bash
curl http://localhost:3000/health
```
Expected JSON:
```json
{"roll_no":"YOUR_ROLL_NUMBER","problem":2,"commit":"YOUR_COMMIT_HASH"}
```

### 3. Verify `POST /api/estimate`
```bash
curl -X POST http://localhost:3000/api/estimate \
  -H "Content-Type: application/json" \
  -d '{
    "applicationType": "Food Delivery",
    "users": 5000,
    "hourlyTraffic": [30,18,12,10,12,18,35,55,70,85,120,210,285,240,110,80,95,150,260,320,295,190,95,48],
    "storageGb": 400,
    "dataTransferOutGb": 900,
    "needsOsControl": false,
    "keepDataOnCampus": false,
    "iaasTier": "medium"
  }'
```

### 4. End-to-End UI Demo Checklist
1. Open `/` and switch between **College ERP**, **Food Delivery**, **E-commerce**, and **Video Streaming**.
2. Open `/workload`, tweak hourly traffic sliders, toggle **OS-Level Control** and **Keep Data On Campus**.
3. Open `/recommendations` and walk through the live priority rule trace (`R-S1..R-S5`, `R-D1..R-D5`).
4. Open `/cost-comparison`, verify Compute + Storage + Data Transfer = Total for all 5 options, toggle **Elastic vs Fixed Peak**, inspect the **Mixed Optimizer** and **Break-Even Chart**.
5. Open `/elasticity`, inspect **Required vs Actual vs Fixed Peak** and every red **SLA Breach Hour**.
6. Click **Save Scenario** twice (with two templates), verify persistence in Neon PostgreSQL, open the generated `/scenario/[id]` shareable URL, and reload the browser.
7. Open `/compare`, select both saved scenarios, and verify the overlaid traffic curve and side-by-side table.
8. Click **Export PDF Report** on `/scenario/[id]` or `/cost-comparison` to export a clean A4 PDF.
9. Open `/how-we-decide` during viva to present every rule, threshold, rate-card value, and formula.
