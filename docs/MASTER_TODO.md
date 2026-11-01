# HealthNex — Master Task Register (MASTER_TODO)

**Authoritative Project Task Tracker**  
**Synchronized with Paperclip Project:** HealthNex Platform (`9fa2d874-75da-4b89-99c5-b9df0d875b54`)  
**Last Updated:** 1 November 2026

---

## 1. Task Summary by Workstream

| Workstream | Total Tasks | Completed | In Progress | Blocked | Todo |
| :--- | :--- | :--- | :--- | :--- | :--- |
| **HNX-BASELINE** | 3 | 3 | 0 | 0 | 0 |
| **HNX-SECURITY** | 4 | 3 | 0 | 1 | 0 |
| **HNX-UIUX** | 4 | 1 | 0 | 0 | 3 |
| **HNX-FRONTEND** | 4 | 0 | 0 | 0 | 4 |
| **HNX-BACKEND** | 3 | 1 | 0 | 0 | 2 |
| **HNX-AI** | 3 | 1 | 0 | 0 | 2 |
| **HNX-PERFORMANCE** | 2 | 0 | 0 | 0 | 2 |
| **HNX-ACCESSIBILITY** | 2 | 0 | 0 | 0 | 2 |
| **HNX-PWA** | 2 | 1 | 0 | 0 | 1 |
| **HNX-QA** | 3 | 1 | 1 | 0 | 1 |
| **HNX-DOCUMENTATION** | 3 | 1 | 2 | 0 | 0 |
| **HNX-DEVOPS** | 2 | 0 | 0 | 0 | 2 |
| **HNX-STAGING** | 2 | 0 | 0 | 2 | 0 |
| **HNX-RELEASE** | 1 | 0 | 0 | 1 | 0 |
| **TOTAL** | **38** | **11** | **3** | **4** | **20** |

---

## 2. Detailed Task Register

### Workstream: HNX-BASELINE (Infrastructure & Discovery)
- [x] **HNX-BASE-01: Paperclip Infrastructure & Adapter Verification**  
  - *Assignee:* CTO (`6cf16a31-6e59-4e5d-819e-d18d08dd34ef`)  
  - *Priority:* Critical  
  - *Status:* Completed  
  - *Acceptance Criteria:* Verify Paperclip instance running at `127.0.0.1:3100`, register HealthNex company, configure agent hierarchy, and verify adapter binding.  
  - *Evidence:* Paperclip company `a92456b2-800c-48f8-a062-caaf72f19cd0` created; 10 agents created; project `9fa2d874-75da-4b89-99c5-b9df0d875b54` active.

- [x] **HNX-BASE-02: Codebase & Route Inventory**  
  - *Assignee:* CTO (`6cf16a31-6e59-4e5d-819e-d18d08dd34ef`)  
  - *Priority:* Critical  
  - *Status:* Completed  
  - *Acceptance Criteria:* Inventory all 32 UI pages in `src/app`, 22 API route handlers in `src/app/api`, 13 Convex database tables in `convex/schema.ts`.  
  - *Evidence:* Documented in `docs/ARCHITECTURE.md`.

- [x] **HNX-BASE-03: Fresh Build & Automated Test Baseline Run**  
  - *Assignee:* QA Engineer (`652f6379-9418-49e4-bb43-b61504515af5`)  
  - *Priority:* Critical  
  - *Status:* Completed  
  - *Acceptance Criteria:* Run `npm test`, `npm run typecheck`, `npm run lint`, and `npm run build` with exact exit codes and durations recorded.  
  - *Evidence:* Vitest: 18/18 test files passed (272 tests, 16.45s); TypeScript: 0 errors; ESLint: 0 errors; Build: 54/54 static & dynamic routes compiled in 14.5s.

---

### Workstream: HNX-SECURITY (Security & Privacy)
- [x] **HNX-SEC-01: Support Abuse Protection & Global Statistics Protection**  
  - *Assignee:* Security Engineer (`5a899ed3-852d-485c-8227-6e1791aa2b66`)  
  - *Priority:* High  
  - *Status:* Completed  
  - *Acceptance Criteria:* `SEC-ABUSE-01` and `SEC-MUT-03` verified; support ticket mutation fails without `SUPPORT_TICKET_SECRET`; global statistics mutation converted to internal mutation.  
  - *Evidence:* Verified in `src/phase4_2.test.ts` and `src/phase4_3.test.ts`.

- [x] **HNX-SEC-02: Durable Storage Cleanup Queue (SEC-STOR-02)**  
  - *Assignee:* Security Engineer (`5a899ed3-852d-485c-8227-6e1791aa2b66`)  
  - *Priority:* High  
  - *Status:* Completed  
  - *Acceptance Criteria:* Verify `pendingStorageDeletions` table in `convex/schema.ts`, deduplication, reference-checking, max 5 retry attempts, and admin recovery functions.  
  - *Evidence:* 10 unit tests passing in `src/sec_stor_02.test.ts`.

- [x] **HNX-SEC-03: Convex Storage Bearer URL Audit & Mitigation (SEC-STOR-01)**  
  - *Assignee:* Security Engineer (`84b78462-443a-470f-ba4d-09bd077b71b4`)  
  - *Priority:* High  
  - *Status:* Completed  
  - *Acceptance Criteria:* Trace `communityReports.ts:getAttachmentDownloadUrl`, `users.ts:getVerificationDocumentUrl`, and `healthData.ts:getHealthDataById`. Enforce authenticated streaming proxies (`/api/.../attachment`, `/api/admin/users/[id]/credential`) and document residual risk of unrevocable public storage IDs.  
  - *Evidence:* Verified in `src/sec_stor_01.test.ts` (11 unit tests passing); streaming proxy enforced in `/api/admin/users/[id]/credential?stream=true` with local blob URL rendering in `UserManagement.tsx`. Zero raw Convex storage URLs leaked to client DOM.

- [ ] **HNX-SEC-04: Credential Document Retention Policy (SEC-CRED-01)**  
  - *Assignee:* Security Engineer (`5a899ed3-852d-485c-8227-6e1791aa2b66`)  
  - *Priority:* Medium  
  - *Status:* Blocked (Institutional Authorization Required)  
  - *Acceptance Criteria:* Maintain `docs/SEC-CRED-01_RETENTION_APPROVAL.md`. Do not implement automated deletion or retention cron jobs until formal institutional sign-off is granted by the Project Owner.

---

### Workstream: HNX-UIUX (Design System & Route Audit)
- [x] **HNX-UIUX-01: Full 32-Route Visual Hierarchy & Component Audit**  
  - *Assignee:* UI/UX Designer (`0f216b7e-9bdf-4f93-b256-9c63dfcf3be6`)  
  - *Priority:* High  
  - *Status:* Completed  
  - *Acceptance Criteria:* Systematic review of all 32 pages. Audit typography, spacing, contrast, colors, and layout consistency. Flag decorative mockups and cyberpunk aesthetic artifacts.  
  - *Evidence:* Published authoritative audit report in `docs/UIUX_DESIGN_SYSTEM_AUDIT.md`. Fixed double `<AppLayout>` wrapping in `src/app/symptom-checker/page.tsx`, purged "My Intelligence" and "intelligence payload" jargon in `src/app/community-reports/`, and replaced "access key" jargon and browser alerts in `src/app/register/page.tsx`. All 21 test files (302 tests) passing.

- [ ] **HNX-UIUX-02: Landing Page Trust & Provenance Clean-up**  
  - *Assignee:* UI/UX Designer (`0de0894c-9673-4702-84ff-e626b7b98b17`)  
  - *Priority:* High  
  - *Status:* Todo  
  - *Acceptance Criteria:* Remove fake interactive mockups (e.g. mock outbreak maps with fake resolve buttons), unsourced metrics, and ensure live institutional stats render truthfully.

- [ ] **HNX-UIUX-03: Community Reports Submission UX & Coordinate Handling**  
  - *Assignee:* UI/UX Designer (`0de0894c-9673-4702-84ff-e626b7b98b17`)  
  - *Priority:* Medium  
  - *Status:* Todo  
  - *Acceptance Criteria:* Prevent silent default to `0,0` coordinates; provide explicit manual map pin placement and clear GPS permission feedback.

- [ ] **HNX-UIUX-04: Design System Token Harmonization**  
  - *Assignee:* UI/UX Designer (`0de0894c-9673-4702-84ff-e626b7b98b17`)  
  - *Priority:* Medium  
  - *Status:* Todo  
  - *Acceptance Criteria:* Consolidate colors into Tailwind palette; remove non-standard rainbow gradients from navigation; standardize card headers and modal dialogs.

---

### Workstream: HNX-FRONTEND (Interactive Verification)
- [ ] **HNX-FE-01: Public User Journey (Auth, Profile, Onboarding, Reports)**  
  - *Assignee:* Frontend Engineer (`ec1df24f-ecf8-4fb2-a623-3425c1db2888`)  
  - *Priority:* High  
  - *Status:* Todo  
  - *Acceptance Criteria:* Test login, register, profile update, report submission with attachments, and error states.

- [ ] **HNX-FE-02: Health Worker Journey (Role Upgrade, Verification State)**  
  - *Assignee:* Frontend Engineer (`ec1df24f-ecf8-4fb2-a623-3425c1db2888`)  
  - *Priority:* Medium  
  - *Status:* Todo  
  - *Acceptance Criteria:* Test credential document upload, `/pending-approval` route redirection, and verification badge rendering.

- [ ] **HNX-FE-03: Admin Portal Controls (User Management, Audit Logs, Moderation)**  
  - *Assignee:* Frontend Engineer (`ec1df24f-ecf8-4fb2-a623-3425c1db2888`)  
  - *Priority:* High  
  - *Status:* Todo  
  - *Acceptance Criteria:* Test user role promotion/demotion, credential viewing via secure proxy, report status updates, and audit log pagination.

- [ ] **HNX-FE-04: Nonfunctional / Mock Controls Purge**  
  - *Assignee:* Frontend Engineer (`ec1df24f-ecf8-4fb2-a623-3425c1db2888`)  
  - *Priority:* Medium  
  - *Status:* Todo  
  - *Acceptance Criteria:* Review all buttons across dashboard and detail pages; wire real actions or replace with honest informational readouts.

---

### Workstream: HNX-BACKEND (Convex & APIs)
- [x] **HNX-BE-01: Convex Function Authorization Hardening**  
  - *Assignee:* Backend Engineer (`52214e0b-2bfd-44a3-82db-cb92009c26e2`)  
  - *Priority:* High  
  - *Status:* Completed  
  - *Acceptance Criteria:* Verify `withAuth.ts` and `jwt.ts` token extraction across all mutations and queries requiring authentication.  
  - *Evidence:* Tested in `src/phase1f.test.ts` and `src/rbac.test.ts`.

- [ ] **HNX-BE-02: External Scraper Error Handling (WHO, disease.sh, Open-Meteo)**  
  - *Assignee:* Backend Engineer (`52214e0b-2bfd-44a3-82db-cb92009c26e2`)  
  - *Priority:* Medium  
  - *Status:* Todo  
  - *Acceptance Criteria:* Ensure scheduled actions fail gracefully on third-party API rate-limits without wiping existing data.

- [ ] **HNX-BE-03: Storage Cleanup Durable Worker Verification**  
  - *Assignee:* Backend Engineer (`52214e0b-2bfd-44a3-82db-cb92009c26e2`)  
  - *Priority:* Medium  
  - *Status:* Todo  
  - *Acceptance Criteria:* Verify cron or internal mutation executing pending deletions in `pendingStorageDeletions`.

---

### Workstream: HNX-AI (Reliability & Safety)
- [x] **HNX-AI-01: Elimination of Fabricated Diagnoses & Fallback Scores**  
  - *Assignee:* Product & Research Analyst (`c2ff25a2-a70d-4630-968a-d281f8e1d992`)  
  - *Priority:* Critical  
  - *Status:* Completed  
  - *Acceptance Criteria:* Verify analyze-symptoms and predict endpoints never fabricate 85% confidence scores or synthetic disease cases when LLM providers fail.  
  - *Evidence:* Verified in `src/phase1d.test.ts` (Phase 1D tests pass).

- [ ] **HNX-AI-02: Medical Disclaimer & Risk Framing**  
  - *Assignee:* Product & Research Analyst (`c2ff25a2-a70d-4630-968a-d281f8e1d992`)  
  - *Priority:* High  
  - *Status:* Todo  
  - *Acceptance Criteria:* Ensure all AI responses in `/chatbot`, `/symptom-checker`, and `/ai-features` include mandatory disclaimers that output is informational and not medical advice.

- [ ] **HNX-AI-03: Prompt Injection Defenses & Request Size Bounds**  
  - *Assignee:* Security Engineer (`5a899ed3-852d-485c-8227-6e1791aa2b66`)  
  - *Priority:* High  
  - *Status:* Todo  
  - *Acceptance Criteria:* Enforce token length and character bounds on user messages to prevent prompt injection or excessive API charges.

---

### Workstream: HNX-PWA (Service Worker & Offline)
- [x] **HNX-PWA-01: Serwist Service Worker API Cache Bypass (Rule 0)**  
  - *Assignee:* Frontend Engineer (`ec1df24f-ecf8-4fb2-a623-3425c1db2888`)  
  - *Priority:* High  
  - *Status:* Completed  
  - *Acceptance Criteria:* `NetworkOnly` strategy enforced on `/api/*` to guarantee zero caching of sensitive health, auth, and credential responses.  
  - *Evidence:* Tested in `src/phase2b.test.ts` (42 tests passing).

- [ ] **HNX-PWA-02: Offline Experience & Cache Purging on Logout**  
  - *Assignee:* Frontend Engineer (`ec1df24f-ecf8-4fb2-a623-3425c1db2888`)  
  - *Priority:* Medium  
  - *Status:* Todo  
  - *Acceptance Criteria:* Test offline fallback page in browser; ensure complete cache wipe of user data when calling `/api/auth/logout`.

---

### Workstream: HNX-QA (Quality & Testing)
- [x] **HNX-QA-01: Regression Test Suite Verification**  
  - *Assignee:* QA Engineer (`652f6379-9418-49e4-bb43-b61504515af5`)  
  - *Priority:* Critical  
  - *Status:* Completed  
  - *Acceptance Criteria:* Execute 272 unit and integration tests across 18 test files.  
  - *Evidence:* 18/18 test files passed in 16.45s.

- [ ] **HNX-QA-02: 29-Scenario End-to-End User Journey Verification**  
  - *Assignee:* QA Engineer (`652f6379-9418-49e4-bb43-b61504515af5`)  
  - *Priority:* High  
  - *Status:* In Progress  
  - *Acceptance Criteria:* Verify the 29 specified core user journeys (citizen, health worker, admin, support, AI fallbacks, PWA).

- [ ] **HNX-QA-03: Responsive & Cross-Browser Verification**  
  - *Assignee:* QA Engineer (`652f6379-9418-49e4-bb43-b61504515af5`)  
  - *Priority:* Medium  
  - *Status:* Todo  
  - *Acceptance Criteria:* Test application at 375px (mobile), 768px (tablet), and 1280px (desktop) viewports.

---

### Workstream: HNX-DOCUMENTATION (Authoritative Baseline)
- [x] **HNX-DOC-01: Master Plan & Master TODO**  
  - *Assignee:* Documentation Engineer (`2495c04e-f7b8-4922-8ed2-57320fb6b2b5`)  
  - *Priority:* High  
  - *Status:* Completed  
  - *Acceptance Criteria:* Publish `docs/PROJECT_MASTER_PLAN.md` and `docs/MASTER_TODO.md`.

- [ ] **HNX-DOC-02: Project Status & Issue Register**  
  - *Assignee:* Documentation Engineer (`2495c04e-f7b8-4922-8ed2-57320fb6b2b5`)  
  - *Priority:* High  
  - *Status:* In Progress  
  - *Acceptance Criteria:* Publish `docs/PROJECT_STATUS.md` and `docs/ISSUE_REGISTER.md`.

- [ ] **HNX-DOC-03: Architecture & Testing Strategy**  
  - *Assignee:* Documentation Engineer (`2495c04e-f7b8-4922-8ed2-57320fb6b2b5`)  
  - *Priority:* High  
  - *Status:* In Progress  
  - *Acceptance Criteria:* Publish `docs/ARCHITECTURE.md` and `docs/TESTING_STRATEGY.md`.

---

### Workstream: HNX-STAGING & RELEASE (Deployment Gates)
- [ ] **HNX-STG-01: Isolated Staging Environment Provisioning**  
  - *Assignee:* DevOps Engineer (`bab49769-4e43-43f8-8476-e4e01f424273`)  
  - *Priority:* High  
  - *Status:* Blocked (Requires Approval & Cloud Credentials)  
  - *Acceptance Criteria:* Isolated Convex deployment + Vercel staging preview with isolated database, storage, and secrets.

- [ ] **HNX-STG-02: 38-Step Staging Rehearsal Execution**  
  - *Assignee:* QA Engineer (`652f6379-9418-49e4-bb43-b61504515af5`)  
  - *Priority:* High  
  - *Status:* Blocked (Awaiting Staging Provisioning)  
  - *Acceptance Criteria:* Execute all 38 checks in `docs/STAGING_REHEARSAL_CHECKLIST.md` against live staging.

- [ ] **HNX-REL-01: Release Readiness Certification**  
  - *Assignee:* CEO (`6c1240a6-66f2-4b42-8614-66ec10dc3a74`)  
  - *Priority:* Critical  
  - *Status:* Blocked (Pending Prior Phases & Owner Sign-Off)  
  - *Acceptance Criteria:* All critical tasks completed, security residual risks accepted, staging rehearsal passed, rollback documented.
