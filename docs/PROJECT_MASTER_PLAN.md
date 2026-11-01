# HealthNex — Project Master Plan

**Document Version:** 1.0  
**Effective Date:** 1 November 2026  
**Governance:** Paperclip AI Engineering Organization  
**Execution Runtime:** Google Antigravity CLI (`agy`)  
**Backend:** Convex  
**Frontend:** Next.js 15.5.20, React 19, TypeScript, Tailwind CSS  
**Target State:** Fully audited, secure, functional, polished, tested, documented, and staging-ready public health intelligence platform.

---

## 1. Executive Mission & Operating Model

HealthNex is an AI-powered public health intelligence and surveillance platform delivering real-time outbreak monitoring, citizen health self-assessments, secure health record storage (Health Vault), water quality reporting, and community-driven epidemiological surveillance.

### 1.1 Organizational Division of Responsibility
- **Organizational Control Plane (Paperclip):** Manages organizational hierarchy, agent configuration, task ownership, priority registers, dependencies, progress accounting, and audit logging.
- **Engineering Execution Runtime (Antigravity CLI):** Performs repository inspection, surgical defect remediation, automated test execution, code review, browser QA, and document synthesis.
- **Implementation Truth:** The current HealthNex repository (`D:\ON Going Projects\HealthNex`) and independently verified execution evidence.
- **Authority Gate:** The project owner retains exclusive authority over production deployments, credential deletion, secret rotation, paid cloud provisioning, and public releases.

---

## 2. Agent Organizational Hierarchy

| Role / Title | Agent Name | Paperclip UUID | Reporting Line | Core Responsibilities |
| :--- | :--- | :--- | :--- | :--- |
| **CEO / Project Director** | CEO | `6c1240a6-66f2-4b42-8614-66ec10dc3a74` | Project Owner | Overall delivery, strategic priorities, milestone adherence, owner reporting. |
| **CTO / Chief Engineering Officer** | CTO | `6cf16a31-6e59-4e5d-819e-d18d08dd34ef` | CEO | Technical roadmap, architectural integrity, task assignment, review governance. |
| **Product & Research Analyst** | PM | `c2ff25a2-a70d-4630-968a-d281f8e1d992` | CEO | Epidemiological credibility, data source provenance, user journey validation. |
| **Security Engineer** | Security | `5a899ed3-852d-485c-8227-6e1791aa2b66` | CTO | Authentication, JWT, RBAC, storage bearer mitigation, rate limiting, audit logging. |
| **Backend Engineer** | Backend | `52214e0b-2bfd-44a3-82db-cb92009c26e2` | CTO | Convex schema, queries, mutations, actions, durable storage retry queue. |
| **Frontend Engineer** | Frontend | `ec1df24f-ecf8-4fb2-a623-3425c1db2888` | CTO | Next.js 15 App Router, React 19 components, forms, client state, Serwist PWA. |
| **UI/UX Designer** | Designer | `0de0894c-9673-4702-84ff-e626b7b98b17` | CTO | 32-route design audit, typography, color tokens, contrast, visual hierarchy. |
| **QA Engineer** | QA | `652f6379-9418-49e4-bb43-b61504515af5` | CTO | Vitest automated suite (272 tests), browser verification, regression testing. |
| **DevOps Engineer** | DevOps | `bab49769-4e43-43f8-8476-e4e01f424273` | CTO | Git hygiene, CI/CD, isolated staging prerequisites, rollback documentation. |
| **Documentation Engineer** | Docs | `2495c04e-f7b8-4922-8ed2-57320fb6b2b5` | CTO | Authoritative architectural records, API specifications, privacy policies. |

---

## 3. Project Phases & Workstream Roadmap

```mermaid
flowchart TD
    P0[Phase 0: Baseline & Infrastructure Validation] --> P1[Phase 1: Full UI/UX & Design Audit]
    P0 --> P2[Phase 2: Frontend Controls & Form Verification]
    P0 --> P3[Phase 3: Backend & Data Integrity Audit]
    P0 --> P4[Phase 4: AI Safety & Epidemiological Truth]
    P0 --> P5[Phase 5: Security & Privacy Reassessment]
    P1 & P2 & P3 & P4 & P5 --> P6[Phase 6: Performance & Reliability]
    P6 --> P7[Phase 7: Accessibility & Localization]
    P7 --> P8[Phase 8: PWA & Offline Readiness]
    P8 --> P9[Phase 9: Comprehensive QA & User Journeys]
    P9 --> P10[Phase 10: Documentation Reconciliation]
    P10 --> P11[Phase 11: Staging Infrastructure Provisioning Gate]
    P11 --> P12[Phase 12: Staging Rehearsal Matrix Execution]
    P12 --> P13[Phase 13: Release Readiness Certification]
```

---

## 4. Workstream Summary

1. **HNX-BASELINE (Phase 0):** Establish live Paperclip connection, verify execution runtime, record baseline metrics (Vitest: 272 passing; Typecheck: 0 errors; Lint: clean; Build: 54 routes compiled).
2. **HNX-SECURITY (Phase 5):** Verify JWT HS256 auth, RBAC middleware, internal mutation boundaries, support abuse rate-limiting, SEC-STOR-02 durable storage queue, and document SEC-STOR-01 bearer URL residual risk. Maintain SEC-CRED-01 blocked status until institutional authorization.
3. **HNX-UIUX (Phase 1):** Systematic audit across all 32 App Router pages. Elimination of cyberpunk/neon aesthetics, misleading mockups, and nonfunctional prototype buttons.
4. **HNX-FRONTEND (Phase 2):** Audit every interactive control, modal, form submission, and loading state across citizen, health worker, and admin interfaces.
5. **HNX-BACKEND (Phase 3):** Inspect all Convex queries, mutations, and actions in `convex/`. Enforce authorization boundaries via `withAuth.ts` and verify durable cleanup in `convex/storageCleanup.ts`.
6. **HNX-AI (Phase 4):** Verify Gemini 2.0 Flash and Groq handlers fail closed without fabricating medical diagnoses, case numbers, or fake confidence percentages. Ensure prominent medical disclaimers.
7. **HNX-PERFORMANCE (Phase 6):** Verify bundle footprints, dynamic imports, Leaflet map client boundaries, and Next.js static generation optimization.
8. **HNX-ACCESSIBILITY (Phase 7):** Ensure WCAG 2.1 AA compliance, keyboard focus rings, semantic landmark tags, and multilingual completeness (English, Hindi, Bengali).
9. **HNX-PWA (Phase 8):** Verify Serwist service worker Rule 0 (`NetworkOnly` for `/api/*`), cache invalidation upon user logout, and `/offline.html` fallback.
10. **HNX-QA (Phase 9):** Independent verification across 29 required user journeys and automated test suites.
11. **HNX-DOCS (Phase 10):** Synchronize all repository markdown records to mirror actual code and policy states.
12. **HNX-STAGING (Phase 11 & 12):** Enforce isolation prerequisites before running the 38-step staging rehearsal checklist (`docs/STAGING_REHEARSAL_CHECKLIST.md`).
13. **HNX-RELEASE (Phase 13):** Final sign-off gate by the Project Owner.

---

## 5. Permanent Project Safeguards
- **Protected File:** `digest.txt` is protected historical project context. It is strictly read-only and must never be modified, truncated, deleted, or overwritten.
- **Destructive Operations:** Never perform `git clean`, `git reset --hard`, file deletions, bulk refactors, or database purges without prior explicit authorization.
- **Surgical Changes:** All fixes must be targeted, minimal diffs with unit test coverage.
- **Health Data Integrity:** Never fabricate outbreak statistics, patient vitals, or AI confidence scores.
