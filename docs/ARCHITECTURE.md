# HealthNex — Architecture & System Design

**Document Version:** 1.0  
**Effective Date:** 1 November 2026  
**Stack Overview:** Next.js 15.5.20 (App Router), React 19, TypeScript, Tailwind CSS, Convex, Serwist PWA

---

## 1. System Architecture Overview

```mermaid
flowchart TD
    subgraph Client["Client Tier (Browser & PWA)"]
        UI[Next.js App Router Pages]
        SW[Serwist Service Worker /sw.js]
        State[React 19 State & Context]
    end

    subgraph Edge["Edge & Server Middleware"]
        MW[Next.js Middleware src/middleware.ts]
        AuthCheck[JWT Verification HS256]
        RBAC[Role-Based Route Guard]
    end

    subgraph API["Next.js Server API Routes (/api/*)"]
        AuthRoutes[/api/auth/*]
        AIRoutes[/api/ai/*]
        ReportRoutes[/api/community-reports/*]
        ProxyRoutes[/api/.../attachment & credential]
        SupportRoutes[/api/support/ticket]
    end

    subgraph Backend["Convex Real-Time Backend"]
        Schema[convex/schema.ts - 13 Tables]
        Queries[Convex Queries]
        Mutations[Convex Mutations]
        InternalMut[Internal Mutations SEC-MUT-03]
        Storage[Convex File Storage]
        Queue[pendingStorageDeletions Table]
    end

    subgraph External["External Services & AI"]
        Gemini[Google Gemini 2.0 Flash]
        Groq[Groq AI]
        WHO[WHO GHO API]
        DiseaseSh[disease.sh]
        Weather[Open-Meteo]
    end

    UI <--> SW
    SW --> MW
    MW --> AuthCheck
    AuthCheck --> RBAC
    RBAC --> UI
    UI --> API
    API --> Backend
    Backend <--> Storage
    Backend <--> Queue
    API --> External
```

---

## 2. Directory Structure

```
HealthNex/
├── convex/                       # Convex backend definitions
│   ├── _generated/               # Convex generated code & data models
│   ├── lib/                      # Convex authentication & JWT helpers
│   │   ├── jwt.ts                # Web Crypto API HS256 verification
│   │   └── withAuth.ts           # Authentication wrapper for queries/mutations
│   ├── alerts.ts                 # Real-time health alerts
│   ├── communityReports.ts       # Citizen disease & outbreak reports
│   ├── diseases.ts               # Outbreak tracking & statistical models
│   ├── externalData.ts           # WHO & disease.sh institutional data
│   ├── healthAssessments.ts      # User symptom evaluations
│   ├── healthData.ts             # Health Vault personal vitals & records
│   ├── migrations.ts             # Schema data migration helpers
│   ├── roles.ts                  # User role constants & helpers
│   ├── schema.ts                 # 13 Convex database tables
│   ├── stats.ts                  # Aggregated epidemiological metrics
│   ├── storageCleanup.ts         # SEC-STOR-02 durable retry queue worker
│   ├── support.ts                # Support ticket handler with secret check
│   ├── usage.ts                  # AI & feature usage metering
│   └── users.ts                  # Authentication, profile & role approvals
├── docs/                         # Authoritative documentation suite
│   ├── ARCHITECTURE.md           # Architecture specification (this file)
│   ├── DATA_RETENTION_POLICY.md  # Data retention governance
│   ├── ISSUE_REGISTER.md         # Security & defect registry
│   ├── MASTER_TODO.md            # Master task tracker
│   ├── PRIVACY_POLICY.md         # Public privacy policy
│   ├── PROJECT_MASTER_PLAN.md    # Organizational & phase master plan
│   ├── PROJECT_STATUS.md         # Recurring engineering status report
│   ├── ROLLBACK_RUNBOOK.md       # Deployment rollback & disaster recovery runbook
│   ├── SEC-CRED-01_RETENTION_APPROVAL.md # Credential retention gate
│   ├── STAGING_DEPLOYMENT_SPECIFICATION.md # Staging environment & isolation spec
│   ├── STAGING_REHEARSAL_CHECKLIST.md   # 38-check staging rehearsal matrix
│   └── TESTING_STRATEGY.md       # Testing & verification methodology
├── public/                       # Static public assets & locales
│   ├── locales/                  # Translations (en, hi, bn)
│   ├── manifest.json             # PWA Web App Manifest
│   └── sw.js                     # Serwist compiled service worker
├── src/
│   ├── app/                      # Next.js 15 App Router (32 pages, 22 API routes)
│   │   ├── admin/                # Admin dashboard & audit logs
│   │   ├── ai-features/          # AI capabilities overview
│   │   ├── alerts/               # Epidemiological broadcast alerts
│   │   ├── api/                  # Server-side API endpoints
│   │   ├── chatbot/              # Interactive health chatbot
│   │   ├── community-reports/    # Citizen reporting feed & detail
│   │   ├── dashboard/            # Citizen & health-worker dashboard
│   │   ├── health-data/          # Personal health vitals & logging
│   │   ├── login/ & register/    # Authentication pages
│   │   ├── surveillance/         # Real-time outbreak mapping
│   │   ├── symptom-checker/      # Guided symptom assessment
│   │   ├── vault/                # Encrypted Health Vault
│   │   └── water-quality/        # Municipal water quality surveillance
│   ├── components/               # React 19 UI components & design system
│   ├── lib/                      # Utilities, AI clients, rate limiting
│   └── middleware.ts             # Edge authentication & RBAC router
├── digest.txt                    # [PROTECTED] Historical context (READ ONLY)
├── package.json                  # Dependencies & scripts
├── tsconfig.json                 # TypeScript strict configuration
└── vitest.config.ts              # Vitest test runner configuration
```

---

## 3. Database Schema Inventory (`convex/schema.ts`)

| Table Name | Indexes | Purpose |
| :--- | :--- | :--- |
| `users` | `by_email`, `by_verification_status` | Accounts, bcrypt hashes, roles (`citizen`, `health-worker`, `admin`), profile data, onboarding status. |
| `auditLogs` | `by_timestamp`, `by_user` | Immutable audit trail for admin actions, role modifications, report resolutions. |
| `healthData` | `by_user`, `by_user_and_type`, `by_timestamp` | Health Vault records: symptoms, vitals, medications, water tests. |
| `communityReports`| `by_location`, `by_category`, `by_status`, `by_created` | Citizen outbreak reports with sanitized attachment metadata. |
| `diseaseOutbreaks`| `by_location`, `by_status`, `by_severity`, `by_timestamp` | Verified and reported disease cases, coordinates, confirmed vs suspected numbers. |
| `waterQuality` | `by_location`, `by_test_date`, `by_quality` | Water sensor and test readings (pH, turbidity, chlorine, bacteria, quality). |
| `alerts` | `by_type`, `by_severity`, `by_active`, `by_created` | Public health alerts, weather warnings, water alerts, AI outbreak predictions. |
| `chatMessages` | `by_session`, `by_user`, `by_timestamp` | Session-scoped AI health assistant dialogue history. |
| `usageTracking` | `by_feature`, `by_timestamp`, `by_user` | Feature token usage tracking (chatbot, OCR, symptom analysis). |
| `supportTickets` | `by_status`, `by_created` | User support inquiries protected by rate limits and ticket secrets. |
| `externalInstitutionalData` | `by_source_and_type` | Cached WHO and disease.sh institutional metrics. |
| `healthAssessments` | `by_user`, `by_timestamp` | User symptom assessments with predicted conditions and recommendations. |
| `pendingStorageDeletions` | `by_status`, `by_storageId` | SEC-STOR-02 durable retry queue for safe storage blob deletions. |

---

## 4. Security & Isolation Architecture

1. **Authentication:** HttpOnly, Secure, SameSite cookies carrying HS256 JWTs signed with `JWT_SECRET`. Password hashing via `bcryptjs` with cost factor 12. Password hashes stripped in all Convex return payloads.
2. **Authorization & RBAC:** Edge middleware (`src/middleware.ts`) inspects route prefixes (`/admin/*`, `/dashboard/*`, `/vault/*`) and redirects unauthorized users. Convex mutations use `withAuth` to extract and verify the caller's identity directly from the token, preventing client identity injection.
3. **Storage Security & Streaming Proxies:** Raw Convex storage IDs and bearer URLs are excluded from public DTOs. Binary streaming is proxied through authenticated Next.js route handlers (`/api/community-reports/[id]/attachment` and `/api/admin/users/[id]/credential?stream=true`). Browser clients receive streaming responses and construct local object blob URLs, ensuring zero direct leak of backend storage bearer URLs to the client DOM.
4. **Service Worker Rule 0:** Serwist is configured with `NetworkOnly` strategy on all `/api/*` endpoints, strictly prohibiting browser cache storage of sensitive health, authentication, and credential responses. Cache invalidation on `/api/auth/logout` wipes offline health data.
5. **Organizational Telemetry & Dashboard:** A dedicated mission control dashboard (`dashboard/` directory) provides live visualization of Paperclip organizational hierarchy, agent execution status, issue registers, and test execution metrics.
