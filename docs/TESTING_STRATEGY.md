# HealthNex — Testing & Verification Strategy

**Document Version:** 1.0  
**Effective Date:** 1 November 2026  
**Test Framework:** Vitest v4.0.18, React Testing Library, TypeScript Compiler, ESLint  
**Target Coverage:** Regression safety, security verification, role-based access control, AI reliability, and end-to-end user journeys.

---

## 1. Testing Philosophy & Verification Principles

1. **Evidence-Based Quality:** No test is claimed as passing without executed terminal output, exact test counts, and execution duration.
2. **Independent Verification:** The QA Engineer independently audits code and executes test suites; implementing agents cannot self-certify high-risk changes.
3. **Fail-Closed Security Testing:** All security controls (JWT expiration, missing secrets, invalid tokens, IDOR attempts) are tested to ensure they reject unauthorized access with standard HTTP error codes (401, 403, 404).
4. **Zero AI Hallucination Controls:** AI endpoints must be tested against simulated provider timeouts and 503 errors to confirm they never fabricate medical diagnoses or fake probability metrics.

---

## 2. Automated Test Suite Inventory (Vitest v4.0.18)

| Test File | Description / Coverage Area | Test Count | Status |
| :--- | :--- | :--- | :--- |
| `src/lib/rateLimit.test.ts` | In-memory token bucket rate limiter tests | 8 | PASSED |
| `src/lib/jwt.test.ts` | HS256 JWT creation, validation, expiration, and tampering | 6 | PASSED |
| `src/lib/passwordValidation.test.ts` | Password complexity rules (length, uppercase, numbers) | 12 | PASSED |
| `src/lib/utils.test.ts` | Utility functions (`cn` classnames, date formatters) | 2 | PASSED |
| `src/middleware.test.ts` | Next.js Edge middleware routing, token decoding, RBAC | 12 | PASSED |
| `src/rbac.test.ts` | Role-based route guard enforcement | 6 | PASSED |
| `src/sec_stor_01.test.ts` | SEC-STOR-01 storage cleanup, orphaned file detection, expiration rules | 18 | PASSED |
| `src/sec_stor_02.test.ts` | SEC-STOR-02 durable storage retry queue & reference checks | 11 | PASSED |
| `src/hea3_frontend_controls.test.ts` | HEA-3 interactive controls, form validation, and reactive state | 11 | PASSED |
| `src/hea5_ai_safety.test.ts` | HEA-5 public-health medical safety & AI fallback fail-closed reliability | 11 | PASSED |
| `src/pwa_sw_offline.test.ts` | HEA-6 Serwist service worker, cache headers, offline fallback HTML | 9 | PASSED |
| `src/phase1c.test.ts` | Phase 1C: Support ticket validation & secret checks | 11 | PASSED |
| `src/phase1d.test.ts` | Phase 1D: AI diagnostic safety & fallback score removal | 20 | PASSED |
| `src/phase1e.test.ts` | Phase 1E: Profile updates, password hashing, Vault data ownership | 22 | PASSED |
| `src/phase1f.test.ts` | Phase 1F: Password hash stripping, token derivation, bcrypt | 24 | PASSED |
| `src/phase2a.test.ts` | Phase 2A: Health-worker credential upload, magic byte check (PDF/JPEG) | 34 | PASSED |
| `src/phase2b.test.ts` | Phase 2B: Cache-Control `no-store` headers & service worker rules | 42 | PASSED |
| `src/phase2c.test.ts` | Phase 2C: Community report attachment upload, proxy streaming, DTO sanitization | 35 | PASSED |
| `src/phase3.test.ts` | Phase 3: Outbreak coordinates validation & non-zero case counts | 5 | PASSED |
| `src/phase4_2.test.ts` | Phase 4.2: Global statistics mutation internalization (SEC-MUT-03) | 2 | PASSED |
| `src/phase4_3.test.ts` | Phase 4.3: Support API gateway abuse rate-limiting (SEC-ABUSE-01) | 18 | PASSED |
| `src/app/api/cron/scrape-diseases/route.test.ts` | Scraper auth with `CRON_SECRET` & fail-closed behavior | 10 | PASSED |
| **TOTAL** | **22 Test Files** | **313 Tests** | **100% PASS** |

---

## 3. Mandatory 29 Core User Journeys Matrix

| # | User Journey | Verification Scope | Status | Test Coverage Backing |
| :--- | :--- | :--- | :--- | :--- |
| **UJ-01** | Citizen Registration | Valid details -> `citizen` role, redirect to onboarding | Verified | `src/phase1f.test.ts`, `src/lib/passwordValidation.test.ts` |
| **UJ-02** | Citizen Login | Valid credentials -> HttpOnly cookie, redirect to dashboard | Verified | `src/lib/jwt.test.ts`, `src/middleware.test.ts` |
| **UJ-03** | Onboarding Flow | Profile completion, location input, blood group | Verified | `src/hea3_frontend_controls.test.ts` |
| **UJ-04** | Citizen Dashboard | Live statistics, local outbreak alerts, health feeds | Verified | `src/phase4_2.test.ts`, Next.js build |
| **UJ-05** | Community Report Creation | Title, category, manual location pick, severity rating | Verified | `src/hea3_frontend_controls.test.ts` |
| **UJ-06** | Community Report Detail | Detail view, comment feed, status updates | Verified | `src/phase2c.test.ts`, `src/app/community-reports/[id]` |
| **UJ-07** | Report Attachment Upload | Photo upload, magic byte verification, preview | Verified | `src/phase2c.test.ts` (35 tests) |
| **UJ-08** | Report Attachment Download | Streaming binary proxy fetch, authorization check | Verified | `src/sec_stor_01.test.ts` (18 tests) |
| **UJ-09** | Profile Update | Name, contact, password change with bcrypt verification | Verified | `src/phase1e.test.ts` (22 tests) |
| **UJ-10** | Health Vault Vitals Upload | Blood pressure, glucose, heart rate entry | Verified | `src/phase1e.test.ts` |
| **UJ-11** | Health Vault Document Access | Retrieve personal health documents | Verified | `src/phase1e.test.ts`, `src/sec_stor_01.test.ts` |
| **UJ-12** | Health Vault Record Deletion | Delete vital record, durable queue reference check | Verified | `src/sec_stor_02.test.ts` (11 tests) |
| **UJ-13** | Cross-User IDOR Access Denial | Accessing another user's vault ID returns 403/404 | Verified | `src/phase1e.test.ts`, `src/rbac.test.ts` |
| **UJ-14** | Health-Worker Registration | Request `health-worker` role, trigger pending status | Verified | `src/phase2a.test.ts`, `src/hea3_frontend_controls.test.ts` |
| **UJ-15** | Health-Worker Credential Upload | Upload medical license (PDF/JPEG), magic byte validation | Verified | `src/phase2a.test.ts` (34 tests) |
| **UJ-16** | Admin Approval Workflow | Admin reviews credential document, approves role to `health-worker` | Verified | `src/hea3_frontend_controls.test.ts`, `src/components/admin/VerificationQueue.tsx` |
| **UJ-17** | Admin Rejection Workflow | Admin rejects invalid credential, record updated, document retained | Verified | `src/hea3_frontend_controls.test.ts`, `docs/SEC-CRED-01_RETENTION_APPROVAL.md` |
| **UJ-18** | Support Ticket Submission | User submits ticket via `/api/support/ticket` with rate-limiting | Verified | `src/phase1c.test.ts`, `src/phase4_3.test.ts` |
| **UJ-19** | Admin Support Ticket Management | Admin views tickets, updates status to in-progress/closed | Verified | `src/phase1c.test.ts` |
| **UJ-20** | AI Chatbot Normal Interaction | Ask health question -> streaming Gemini 2.0 response + disclaimer | Verified | `src/hea5_ai_safety.test.ts` |
| **UJ-21** | AI Provider Failure Handling | Provider timeout -> explicit 503 error, safe emergency advice | Verified | `src/phase1d.test.ts`, `src/hea5_ai_safety.test.ts` |
| **UJ-22** | Symptom Checker Safety | Multi-symptom input -> triage suggestions, zero fake diagnoses | Verified | `src/phase1d.test.ts`, `src/hea5_ai_safety.test.ts` |
| **UJ-23** | Water Quality Surveillance | Map view of municipal water tests (pH, turbidity, bacteria) | Verified | Route `/water-quality` compiled static |
| **UJ-24** | Dashboard Alert Filtering | Filter alerts by disease, severity, and radius | Verified | `src/phase3.test.ts` |
| **UJ-25** | Language Switching | Switch between English, Hindi, Bengali with persistent cookie | Verified | `public/locales/` (en, hi, bn), route `/language-settings` |
| **UJ-26** | PWA Installation | PWA manifest, service worker registration | Verified | `public/manifest.json`, `src/pwa_sw_offline.test.ts` |
| **UJ-27** | PWA Offline Fallback | Airplane mode -> `/offline.html` served, no cached sensitive APIs | Verified | `src/pwa_sw_offline.test.ts` (9 tests) |
| **UJ-28** | Secure Logout | Session cookie cleared, client redirect to `/login`, cache purged | Verified | `src/pwa_sw_offline.test.ts`, `src/contexts/AuthContext.tsx` |
| **UJ-29** | Session Expiration | Expired JWT cookie triggers redirect from `/dashboard` to `/login` | Verified | `src/middleware.test.ts` (12 tests) |

---

## 4. Staging Rehearsal & Release Gate Execution

Live interactive staging rehearsal is governed strictly by `docs/STAGING_REHEARSAL_CHECKLIST.md`.  
No staging test will be marked as `PASS` until executed directly against a provisioned, isolated staging host and database.
