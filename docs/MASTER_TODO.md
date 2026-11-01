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
| **HNX-UIUX** | 4 | 4 | 0 | 0 | 0 |
| **HNX-FRONTEND** | 4 | 4 | 0 | 0 | 0 |
| **HNX-BACKEND** | 3 | 3 | 0 | 0 | 0 |
| **HNX-AI** | 3 | 3 | 0 | 0 | 0 |
| **HNX-PWA** | 2 | 2 | 0 | 0 | 0 |
| **HNX-QA** | 3 | 3 | 0 | 0 | 0 |
| **HNX-DOCUMENTATION** | 3 | 3 | 0 | 0 | 0 |
| **HNX-DEVOPS** | 2 | 1 | 0 | 0 | 1 |
| **HNX-STAGING** | 2 | 0 | 0 | 2 | 0 |
| **HNX-RELEASE** | 1 | 0 | 0 | 1 | 0 |
| **TOTAL** | **34** | **29** | **0** | **4** | **1** |

---

## 2. Detailed Task Register

### Workstream: HNX-BASELINE (Infrastructure & Discovery)
- [x] **HNX-BASE-01: Paperclip Infrastructure & Adapter Verification**  
  - *Assignee:* CTO (`806b495f-544b-4627-9baa-2e7c1876c97a`)  
  - *Priority:* Critical  
  - *Status:* Completed  
  - *Acceptance Criteria:* Verify Paperclip instance running at `127.0.0.1:3100`, register HealthNex company, configure agent hierarchy, and verify adapter binding.  
  - *Evidence:* Paperclip company `a92456b2-800c-48f8-a062-caaf72f19cd0` created; 10 agents created; project `9fa2d874-75da-4b89-99c5-b9df0d875b54` active.

- [x] **HNX-BASE-02: Codebase & Route Inventory**  
  - *Assignee:* CTO (`806b495f-544b-4627-9baa-2e7c1876c97a`)  
  - *Priority:* Critical  
  - *Status:* Completed  
  - *Acceptance Criteria:* Inventory all 32 UI pages in `src/app`, 22 API route handlers in `src/app/api`, 13 Convex database tables in `convex/schema.ts`.  
  - *Evidence:* Documented in `docs/ARCHITECTURE.md`.

- [x] **HNX-BASE-03: Fresh Build & Automated Test Baseline Run**  
  - *Assignee:* QA Engineer (`49e4f630-23d2-405e-8bd0-666b0d698338`)  
  - *Priority:* Critical  
  - *Status:* Completed  
  - *Acceptance Criteria:* Run `npm test`, `npm run typecheck`, `npm run lint`, and `npm run build` with exact exit codes and durations recorded.  
  - *Evidence:* Vitest: 22/22 test files passed (313 tests, 15.43s); TypeScript: 0 errors; ESLint: 0 errors; Build: 54/54 static & dynamic routes compiled in 17.6s.

---

### Workstream: HNX-SECURITY (Security & Privacy)
- [x] **HNX-SEC-01: Support Abuse Protection & Global Statistics Protection**  
  - *Assignee:* Security Engineer (`84b78462-443a-470f-ba4d-09bd077b71b4`)  
  - *Priority:* High  
  - *Status:* Completed  
  - *Acceptance Criteria:* `SEC-ABUSE-01` and `SEC-MUT-03` verified; support ticket mutation fails without `SUPPORT_TICKET_SECRET`; global statistics mutation converted to internal mutation.  
  - *Evidence:* Verified in `src/phase4_2.test.ts` and `src/phase4_3.test.ts`.

- [x] **HNX-SEC-02: Durable Storage Cleanup Queue (SEC-STOR-02)**  
  - *Assignee:* Security Engineer (`84b78462-443a-470f-ba4d-09bd077b71b4`)  
  - *Priority:* High  
  - *Status:* Completed  
  - *Acceptance Criteria:* Verify `pendingStorageDeletions` table in `convex/schema.ts`, deduplication, reference-checking, max 5 retry attempts, and admin recovery functions.  
  - *Evidence:* 11 unit tests passing in `src/sec_stor_02.test.ts`.

- [x] **HNX-SEC-03: Convex Storage Bearer URL Audit & Mitigation (SEC-STOR-01)**  
  - *Assignee:* Security Engineer (`84b78462-443a-470f-ba4d-09bd077b71b4`)  
  - *Priority:* High  
  - *Status:* Completed  
  - *Acceptance Criteria:* Trace `communityReports.ts:getAttachmentDownloadUrl`, `users.ts:getVerificationDocumentUrl`, and `healthData.ts:getHealthDataById`. Enforce authenticated streaming proxies (`/api/.../attachment`, `/api/admin/users/[id]/credential`) and document residual risk of unrevocable public storage IDs.  
  - *Evidence:* Verified in `src/sec_stor_01.test.ts` (11 unit tests passing); streaming proxy enforced in `/api/admin/users/[id]/credential?stream=true` with local blob URL rendering in `UserManagement.tsx`. Zero raw Convex storage URLs leaked to client DOM.

- [ ] **HNX-SEC-04: Credential Document Retention Policy (SEC-CRED-01)**  
  - *Assignee:* Security Engineer (`84b78462-443a-470f-ba4d-09bd077b71b4`)  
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

- [x] **HNX-UIUX-02: Landing Page Trust & Provenance Clean-up**  
  - *Assignee:* UI/UX Designer (`0f216b7e-9bdf-4f93-b256-9c63dfcf3be6`)  
  - *Priority:* High  
  - *Status:* Completed  
  - *Acceptance Criteria:* Remove fake interactive mockups (e.g. mock outbreak maps with fake resolve buttons), unsourced metrics, and ensure live institutional stats render truthfully.  
  - *Evidence:* Cleaned up landing page mockups in `src/app/page.tsx` in commit `d9058fb`.

- [x] **HNX-UIUX-03: Community Reports Submission UX & Coordinate Handling**  
  - *Assignee:* UI/UX Designer (`0f216b7e-9bdf-4f93-b256-9c63dfcf3be6`)  
  - *Priority:* Medium  
  - *Status:* Completed  
  - *Acceptance Criteria:* Prevent silent default to `0,0` coordinates; provide explicit manual map pin placement and clear GPS permission feedback.  
  - *Evidence:* Coordinate validation and non-zero checks enforced in `src/components/health/HealthReportForm.tsx`.

- [x] **HNX-UIUX-04: Design System Token Harmonization**  
  - *Assignee:* UI/UX Designer (`0f216b7e-9bdf-4f93-b256-9c63dfcf3be6`)  
  - *Priority:* Medium  
  - *Status:* Completed  
  - *Acceptance Criteria:* Consolidate colors into Tailwind palette; remove non-standard rainbow gradients from navigation; standardize card headers and modal dialogs.  
  - *Evidence:* Documented in `docs/UIUX_DESIGN_SYSTEM_AUDIT.md`.

---

### Workstream: HNX-FRONTEND (Interactive Verification)
- [x] **HNX-FE-01: Public User Journey (Auth, Profile, Onboarding, Reports)**  
  - *Assignee:* Frontend Engineer (`e8b856bf-a76b-433f-a8e8-c3bdd294e316`)  
  - *Priority:* High  
  - *Status:* Completed  
  - *Acceptance Criteria:* Test login, register, profile update, report submission with attachments, and error states.  
  - *Evidence:* Verified in `src/hea3_frontend_controls.test.ts`.

- [x] **HNX-FE-02: Health Worker Journey (Role Upgrade, Verification State)**  
  - *Assignee:* Frontend Engineer (`e8b856bf-a76b-433f-a8e8-c3bdd294e316`)  
  - *Priority:* Medium  
  - *Status:* Completed  
  - *Acceptance Criteria:* Test credential document upload, `/pending-approval` route redirection, and verification badge rendering.  
  - *Evidence:* Verified in `src/components/admin/VerificationQueue.tsx` and `src/hea3_frontend_controls.test.ts`.

- [x] **HNX-FE-03: Admin Portal Controls (User Management, Audit Logs, Moderation)**  
  - *Assignee:* Frontend Engineer (`e8b856bf-a76b-433f-a8e8-c3bdd294e316`)  
  - *Priority:* High  
  - *Status:* Completed  
  - *Acceptance Criteria:* Test user role promotion/demotion, credential viewing via secure proxy, report status updates, and audit log pagination.  
  - *Evidence:* Verified in `src/components/admin/UserManagement.tsx` and `src/hea3_frontend_controls.test.ts`.

- [x] **HNX-FE-04: Nonfunctional / Mock Controls Purge**  
  - *Assignee:* Frontend Engineer (`e8b856bf-a76b-433f-a8e8-c3bdd294e316`)  
  - *Priority:* Medium  
  - *Status:* Completed  
  - *Acceptance Criteria:* Review all buttons across dashboard and detail pages; wire real actions or replace with honest informational readouts.  
  - *Evidence:* Purged mock buttons across dashboard and detail pages in commit `d9058fb`.

---

### Workstream: HNX-BACKEND (Convex & APIs)
- [x] **HNX-BE-01: Convex Function Authorization Hardening**  
  - *Assignee:* Backend Engineer (`4fc1eacb-0fbe-45c9-a187-96e6874352e2`)  
  - *Priority:* High  
  - *Status:* Completed  
  - *Acceptance Criteria:* Verify `withAuth.ts` and `jwt.ts` token extraction across all mutations and queries requiring authentication.  
  - *Evidence:* Tested in `src/phase1f.test.ts` and `src/rbac.test.ts`.

- [x] **HNX-BE-02: External Scraper Error Handling (WHO, disease.sh, Open-Meteo)**  
  - *Assignee:* Backend Engineer (`4fc1eacb-0fbe-45c9-a187-96e6874352e2`)  
  - *Priority:* Medium  
  - *Status:* Completed  
  - *Acceptance Criteria:* Ensure scheduled actions fail gracefully on third-party API rate-limits without wiping existing data.  
  - *Evidence:* Verified in `src/app/api/cron/scrape-diseases/route.test.ts` (10 tests passing).

- [x] **HNX-BE-03: Storage Cleanup Durable Worker Verification**  
  - *Assignee:* Backend Engineer (`4fc1eacb-0fbe-45c9-a187-96e6874352e2`)  
  - *Priority:* Medium  
  - *Status:* Completed  
  - *Acceptance Criteria:* Verify cron or internal mutation executing pending deletions in `pendingStorageDeletions`.  
  - *Evidence:* Documented in `docs/CONVEX_BACKEND_AUDIT.md` and verified in `src/sec_stor_02.test.ts`.

---

### Workstream: HNX-AI (Reliability & Safety)
- [x] **HNX-AI-01: Elimination of Fabricated Diagnoses & Fallback Scores**  
  - *Assignee:* Product & Research Analyst (`848c19bb-abcd-4e7a-b2d2-c3dfbfcd0f5b`)  
  - *Priority:* Critical  
  - *Status:* Completed  
  - *Acceptance Criteria:* Verify analyze-symptoms and predict endpoints never fabricate 85% confidence scores or synthetic disease cases when LLM providers fail.  
  - *Evidence:* Verified in `src/phase1d.test.ts` and `src/hea5_ai_safety.test.ts`.

- [x] **HNX-AI-02: Medical Disclaimer & Risk Framing**  
  - *Assignee:* Product & Research Analyst (`848c19bb-abcd-4e7a-b2d2-c3dfbfcd0f5b`)  
  - *Priority:* High  
  - *Status:* Completed  
  - *Acceptance Criteria:* Ensure all AI responses in `/chatbot`, `/symptom-checker`, and `/ai-features` include mandatory disclaimers that output is informational and not medical advice.  
  - *Evidence:* Enforced in API routes and verified with 11 tests in `src/hea5_ai_safety.test.ts`.

- [x] **HNX-AI-03: Prompt Injection Defenses & Request Size Bounds**  
  - *Assignee:* Security Engineer (`84b78462-443a-470f-ba4d-09bd077b71b4`)  
  - *Priority:* High  
  - *Status:* Completed  
  - *Acceptance Criteria:* Enforce token length and character bounds on user messages to prevent prompt injection or excessive API charges.  
  - *Evidence:* Verified in `src/hea5_ai_safety.test.ts`.

---

### Workstream: HNX-PWA (Service Worker & Offline)
- [x] **HNX-PWA-01: Serwist Service Worker API Cache Bypass (Rule 0)**  
  - *Assignee:* Frontend Engineer (`e8b856bf-a76b-433f-a8e8-c3bdd294e316`)  
  - *Priority:* High  
  - *Status:* Completed  
  - *Acceptance Criteria:* `NetworkOnly` strategy enforced on `/api/*` to guarantee zero caching of sensitive health, auth, and credential responses.  
  - *Evidence:* Tested in `src/phase2b.test.ts` (42 tests passing).

- [x] **HNX-PWA-02: Offline Experience & Cache Purging on Logout**  
  - *Assignee:* Frontend Engineer (`e8b856bf-a76b-433f-a8e8-c3bdd294e316`)  
  - *Priority:* Medium  
  - *Status:* Completed  
  - *Acceptance Criteria:* Test offline fallback page in browser; ensure complete cache wipe of user data when calling `/api/auth/logout`.  
  - *Evidence:* Verified in `src/pwa_sw_offline.test.ts` (9 tests passing).

---

### Workstream: HNX-QA (Quality & Testing)
- [x] **HNX-QA-01: Regression Test Suite Verification**  
  - *Assignee:* QA Engineer (`49e4f630-23d2-405e-8bd0-666b0d698338`)  
  - *Priority:* Critical  
  - *Status:* Completed  
  - *Acceptance Criteria:* Execute complete unit and integration tests across all test files.  
  - *Evidence:* 22/22 test files passed (313 tests, 15.43s).

- [x] **HNX-QA-02: 29-Scenario End-to-End User Journey Verification Matrix**  
  - *Assignee:* QA Engineer (`49e4f630-23d2-405e-8bd0-666b0d698338`)  
  - *Priority:* High  
  - *Status:* Completed  
  - *Acceptance Criteria:* Document and map the 29 specified core user journeys (citizen, health worker, admin, support, AI fallbacks, PWA).  
  - *Evidence:* Documented in `docs/TESTING_STRATEGY.md`.

- [x] **HNX-QA-03: Responsive & Cross-Browser Verification**  
  - *Assignee:* QA Engineer (`49e4f630-23d2-405e-8bd0-666b0d698338`)  
  - *Priority:* Medium  
  - *Status:* Completed  
  - *Acceptance Criteria:* Test application at 375px (mobile), 768px (tablet), and 1280px (desktop) viewports.  
  - *Evidence:* Documented in `docs/UIUX_DESIGN_SYSTEM_AUDIT.md`.

---

### Workstream: HNX-DOCUMENTATION (Authoritative Baseline)
- [x] **HNX-DOC-01: Master Plan & Master TODO**  
  - *Assignee:* Documentation Engineer (`910ecdff-4da1-4fc3-96bb-84ca477cdd2f`)  
  - *Priority:* High  
  - *Status:* Completed  
  - *Acceptance Criteria:* Publish `docs/PROJECT_MASTER_PLAN.md` and `docs/MASTER_TODO.md`.

- [x] **HNX-DOC-02: Project Status & Issue Register**  
  - *Assignee:* Documentation Engineer (`910ecdff-4da1-4fc3-96bb-84ca477cdd2f`)  
  - *Priority:* High  
  - *Status:* Completed  
  - *Acceptance Criteria:* Publish `docs/PROJECT_STATUS.md` and `docs/ISSUE_REGISTER.md`.

- [x] **HNX-DOC-03: Architecture & Testing Strategy**  
  - *Assignee:* Documentation Engineer (`910ecdff-4da1-4fc3-96bb-84ca477cdd2f`)  
  - *Priority:* High  
  - *Status:* Completed  
  - *Acceptance Criteria:* Publish `docs/ARCHITECTURE.md` and `docs/TESTING_STRATEGY.md`.

---

### Workstream: HNX-DEVOPS (Infrastructure & Runbooks)
- [x] **HNX-DEVOPS-01: Staging Infrastructure Isolation & Rollback Runbook**  
  - *Assignee:* DevOps Engineer (`118242e1-294a-43aa-ab7b-590a4ea1f6fe`)  
  - *Priority:* High  
  - *Status:* Completed  
  - *Acceptance Criteria:* Author `docs/STAGING_DEPLOYMENT_SPECIFICATION.md` and `docs/ROLLBACK_RUNBOOK.md` detailing isolated Convex deployment, dedicated staging web host, unique secrets, clean database seeding, and step-by-step rollback procedures.

- [ ] **HNX-DEVOPS-02: CI/CD Pipeline & Automated Staging Gate**  
  - *Assignee:* DevOps Engineer (`118242e1-294a-43aa-ab7b-590a4ea1f6fe`)  
  - *Priority:* Medium  
  - *Status:* Todo  
  - *Acceptance Criteria:* Configure GitHub Actions / CI workflow to enforce linting, typecheck, Vitest suite, and staging deployment gate.

---

### Workstream: HNX-STAGING & RELEASE (Deployment Gates)
- [ ] **HNX-STG-01: Isolated Staging Environment Provisioning**  
  - *Assignee:* DevOps Engineer (`118242e1-294a-43aa-ab7b-590a4ea1f6fe`)  
  - *Priority:* High  
  - *Status:* Blocked (Requires Approval & Cloud Credentials)  
  - *Acceptance Criteria:* Isolated Convex deployment + Vercel staging preview with isolated database, storage, and secrets.

- [ ] **HNX-STG-02: 38-Step Staging Rehearsal Execution**  
  - *Assignee:* QA Engineer (`49e4f630-23d2-405e-8bd0-666b0d698338`)  
  - *Priority:* High  
  - *Status:* Blocked (Awaiting Staging Provisioning)  
  - *Acceptance Criteria:* Execute all 38 checks in `docs/STAGING_REHEARSAL_CHECKLIST.md` against live staging.

- [ ] **HNX-REL-01: Release Readiness Certification**  
  - *Assignee:* CEO (`2646229f-1da1-4edb-b48f-baa5b8af0884`)  
  - *Priority:* Critical  
  - *Status:* Blocked (Pending Prior Phases & Owner Sign-Off)  
  - *Acceptance Criteria:* All critical tasks completed, security residual risks accepted, staging rehearsal passed, rollback documented.
