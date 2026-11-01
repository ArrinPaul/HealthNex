# HealthNex — Convex Backend, Schema Integrity & Service Integration Audit

**Document Identifier:** `HNX-BACKEND-01`  
**Governing Issue:** HEA-4  
**Date of Audit:** 1 November 2026  
**Auditor:** Backend Engineer (`4fc1eacb-0fbe-45c9-a187-96e6874352e2`)  
**Status:** COMPLETE & VERIFIED  

---

## 1. Executive Summary

This audit evaluates the database integrity, schema definitions, query efficiency, mutation access controls, data ownership isolation, external scraper integrations (WHO GHO, disease.sh, Open-Meteo, Google News RSS / Groq), and durable cleanup workers within the HealthNex platform.

HealthNex utilizes [Convex](https://convex.dev) as its primary reactive database and serverless backend, interfaced with a Next.js 15 (App Router) frontend. 

### Key Findings
1. **Schema & Indices:** The schema consists of 13 strongly validated tables using `convex/values` (`v.*`). A table scan in `convex/externalData.ts:getGlobalStats` was identified and remediated by adding index `by_type` on `externalInstitutionalData`.
2. **Authorization & IDOR Protection:** Query and mutation handlers enforce strict authorization via `withAuth.ts` and `jwt.ts`. Cross-entity attachment verification in `communityReports.ts` successfully prevents Insecure Direct Object References (IDOR) between community reports, private user credentials, and health vault records.
3. **Data Ownership Checks:** Private health data in `healthData.ts` enforces owner-only mutation/deletion permissions, while granting read access strictly to the owner or privileged staff (`admin`, `health-worker`).
4. **Durable Cleanup Architecture:** Failed storage deletions are durably tracked in `pendingStorageDeletions` with bounded exponential backoff (max 5 retries), cross-table reference verification (`isStorageIdReferenced`), error message sanitization, and administrative recovery tools (`retryPendingStorageDeletion`).
5. **External Scrapers & Transparency:** Scrapers fail closed and return clear provenance metadata:
   - **WHO GHO:** Queries official India (IND) epidemiological indicators with 24h caching.
   - **disease.sh:** Syncs global COVID-19 telemetry via internal mutations.
   - **Open-Meteo:** Meteorological runoff model estimates environmental parameters without fabricating laboratory observations; returns HTTP 502 with provenance metadata if unreachable.
   - **Autonomous News Scraper:** Enforces strict integer headline case parsing to eliminate AI hallucination of outbreak counts. Admin dashboard execution was unblocked by supporting authenticated admin JWT authorization on `/api/cron/scrape-diseases`.

---

## 2. Convex Schema & Index Architecture Audit

The schema (`convex/schema.ts`) specifies 13 tables:

| Table | Primary Indices | Purpose | Verification Status |
| :--- | :--- | :--- | :--- |
| `users` | `by_email`, `by_verification_status` | User accounts, roles (`admin`, `health-worker`, `public-user`), onboarding state, and credential document links. | Verified |
| `auditLogs` | `by_timestamp`, `by_user` | Tamper-evident administrative audit trail for role changes, report resolutions, and alert broadcasts. | Verified |
| `healthData` | `by_user`, `by_user_and_type`, `by_timestamp` | Citizen health records (symptoms, vitals, medications, water tests). | Verified |
| `communityReports` | `by_location`, `by_category`, `by_status`, `by_category_and_status`, `by_created` | Citizen community reports with severity, votes, and sanitized attachment flags. | Verified |
| `diseaseOutbreaks` | `by_location`, `by_status`, `by_severity`, `by_timestamp`, `by_status_and_timestamp` | Active, pending, and resolved disease outbreak telemetry. | Verified |
| `waterQuality` | `by_location`, `by_test_date`, `by_quality` | Water quality monitoring data points and laboratory results. | Verified |
| `alerts` | `by_type`, `by_severity`, `by_active`, `by_created` | Public health alerts, weather warnings, and geo-targeted notices. | Verified |
| `chatMessages` | `by_session`, `by_user`, `by_timestamp` | Medical chatbot interaction records and context history. | Verified |
| `usageTracking` | `by_feature`, `by_timestamp`, `by_user` | Token usage and telemetry for AI and platform capabilities. | Verified |
| `supportTickets` | `by_status`, `by_created` | Citizen support inquiries, rate-limited and secret-gated. | Verified |
| `externalInstitutionalData` | `by_source_and_type`, `by_type` | Global epidemiological datasets from WHO and disease.sh. | Optimized (Index Added) |
| `healthAssessments` | `by_user`, `by_timestamp` | Citizen self-assessment results and disease risk scores. | Verified |
| `pendingStorageDeletions` | `by_status`, `by_storageId` | Durable retry queue for asynchronous Convex blob storage cleanup. | Verified |

### Schema Index Optimization (Audit Action)
- **Finding:** `externalInstitutionalData` had only a composite index `["source", "type"]`. The query `getGlobalStats` in `convex/externalData.ts` queries strictly by `type`, causing a full table scan.
- **Remediation:** Added `.index("by_type", ["type"])` to `convex/schema.ts` and updated `getGlobalStats` to use `.withIndex("by_type", (q) => q.eq("type", args.type))`.

---

## 3. Convex Functions & Authorization Architecture

### 3.1 Authentication Middleware (`convex/lib/withAuth.ts`)
Convex server functions utilize higher-order wrappers `queryWithAuth` and `mutationWithAuth`:
- Extracts and verifies the caller's JWT token using Web Crypto HMAC-SHA256 (`verifyJWT`).
- Injects verified `userId` into handler arguments.
- Returns explicit `Unauthorized: Invalid or expired token` error on verification failure.
- Preserves TypeScript validator argument types to ensure end-to-end type safety.

### 3.2 Data Ownership & Access Control Matrix

| Domain Module | Function | Type | Auth Rule | Ownership / Privilege Enforcement |
| :--- | :--- | :--- | :--- | :--- |
| `healthData.ts` | `addHealthData` | Mutation | Authenticated | Inserts record bound to verified caller `userId`. |
| `healthData.ts` | `getUserHealthData` | Query | Authenticated | Returns only records matching caller `userId`. |
| `healthData.ts` | `getHealthDataById` | Query | Authenticated | Enforces ownership: caller must match `record.userId` or hold `admin` / `health-worker` role. |
| `healthData.ts` | `updateHealthData` | Mutation | Authenticated | Only owner or `admin` may update. Emits audit log. |
| `healthData.ts` | `deleteHealthData` | Mutation | Authenticated | Only owner or `admin` may delete. Cleans up associated storage blobs. Removed dead code return statement. |
| `communityReports.ts` | `createReport` | Mutation | Authenticated | Anti-IDOR validation: verifies `attachmentStorageId` is not already linked to another report, credential document, or health vault file. |
| `communityReports.ts` | `getReports` | Query | Public | Sanitizes output: strips raw `attachmentStorageId` and exposes only `hasAttachment: boolean`. |
| `communityReports.ts` | `getAttachmentDownloadUrl` | Query | Authenticated | Restricts download URL retrieval to report author or staff (`admin`, `health-worker`). |
| `communityReports.ts` | `deleteReport` | Mutation | Authenticated | Only author or `admin` may delete. Performs storage cleanup. |
| `users.ts` | `createUser` | Mutation | Public | New accounts initialize as `public-user`. Health worker requests initialize as `pending`. |
| `users.ts` | `verifyUser` | Mutation | Authenticated | Admin only. Approves/rejects pending health worker credentials. Emits audit log. |
| `users.ts` | `updateUserRole` | Mutation | Authenticated | Admin only. Prevents removing the last active administrator. |
| `diseases.ts` | `reportDisease` | Mutation | Authenticated | Inserts outbreak with `status: "pending"` and strict coordinate bounding. |
| `diseases.ts` | `approvePendingOutbreak` | Mutation | Authenticated | Admin or health worker only. Transitions pending outbreak to active. |
| `diseases.ts` | `clearHistoricalData` | Mutation | Cron/Secret | Protected by `requireCronSecret(secret)`. |
| `diseases.ts` | `insertAutomatedDailyData` | Mutation | Cron/Secret | Protected by `requireCronSecret(secret)`. |
| `support.ts` | `sendTicket` | Mutation | Secret/Public | Protected by constant-time `requireSupportSecret(secret)`. |
| `storageCleanup.ts` | `retryPendingStorageDeletion`| Mutation | Authenticated | Admin only. Verifies storage object is unreferenced before deleting. |

---

## 4. External Scrapers & Service Integrations Audit

### 4.1 World Health Organization (WHO GHO API)
- **Endpoint:** `src/app/api/health/who/route.ts`
- **Upstream:** `https://ghoapi.azureedge.net/api/${indicatorCode}?$filter=SpatialDim eq 'IND'`
- **Indicators:** Cholera (`WHS3_48`) and Malaria (`MDG_0000000016`).
- **Resilience:** Cached for 24 hours (`revalidate: 86400`). Handled gracefully with HTTP 500 error response upon upstream failure; no fake numbers generated.

### 4.2 disease.sh Telemetry
- **Endpoint / Action:** `convex/externalData.ts:syncInstitutionalData`
- **Upstream:** `https://disease.sh/v3/covid-19/all`
- **Storage:** Persisted via `updateGlobalStatsInternal` to `externalInstitutionalData`.
- **Integrity:** Point lookup query optimized via `by_type` index.

### 4.3 Open-Meteo Meteorological Telemetry
- **Endpoints:** `src/app/api/water-quality/route.ts` and `src/app/api/weather/route.ts`
- **Upstream:** `https://api.open-meteo.com/v1/forecast`
- **Failure Transparency:** In `water-quality/route.ts`, if Open-Meteo is unreachable, the endpoint returns an explicit HTTP 502 with details:
  ```json
  {
    "error": "Environmental telemetry provider unreachable",
    "details": "Failed to connect to meteorological provider to calculate environmental estimates."
  }
  ```
  Verified by `src/phase1d.test.ts` to guarantee no fake laboratory observations are fabricated.
- **Runoff Model Provenance:** Provenance metadata explicitly declares `dataType: "modeled_estimate"` and `isDirectMeasurement: false`.

### 4.4 Autonomous Disease Scraper Pipeline
- **Route:** `src/app/api/cron/scrape-diseases/route.ts`
- **Data Source:** Google News RSS queries across 4 public-health topics in India.
- **Parsing Engines:**
  1. *Primary Heuristic:* Strict Regex matching for disease, Indian state/city, and case count (`parseHeadlineCases`). If no explicit count exists, the headline is rejected without fabrication.
  2. *Secondary LLM:* Groq Llama-3 parser with low temperature (0.1) and system prompt commanding `If no explicit case count exists, do not guess or include it`.
- **Authentication & Dashboard Integration:**
  - Route requires `Authorization: Bearer ${CRON_SECRET}` or a valid administrator JWT token (`Bearer <admin_jwt>`).
  - Previously, calling the route from `src/app/dashboard/page.tsx:handleRunScraper` returned 401 because client requests lacked the server-only `CRON_SECRET`.
  - Remediated by adding JWT Bearer support in the route and passing user `token` from `useAuth()` in `dashboard/page.tsx`.

---

## 5. Durable Cleanup Workers & Storage Lifecycle (`SEC-STOR-02`)

### 5.1 Architecture & Workflow
When a file attachment or credential document is deleted, physical storage deletion may fail due to transient cloud outages. To prevent orphaned blobs:
1. `recordFailedStorageDeletion`: Inserts or updates an entry in `pendingStorageDeletions` with `attempts`, `lastAttemptAt`, and sanitized `lastError`.
2. `isStorageIdReferenced`: Performs cross-table verification across `communityReports`, `users`, and `healthData` before allowing physical deletion.
3. `retryPendingStorageDeletion`: Admin-only mutation that retries pending deletions up to 5 attempts before marking status as `exhausted`.
4. Audit Trail: Every cleanup event logs a `STORAGE_CLEANUP_SUCCESS` record in `auditLogs`.

---

## 6. Verification & Test Evidence

All modifications were verified using the repository's automated test suite:
- **Vitest Test Suite:** 20 test files, 293 tests passing (0 failures).
- **TypeScript Typecheck (`tsc --noEmit`):** Clean (0 errors).
- **Convex Codegen (`npx convex codegen`):** Clean (0 errors).

---

## 7. Conclusion & Next Steps

The Convex backend, database schema, data ownership checks, external service scrapers, and durable cleanup workers meet all security, performance, and integrity standards.

**Next Workstream:** Proceed with Phase 1 / Phase 2 UI/UX and Frontend audits as defined in the HealthNex Project Master Plan.
