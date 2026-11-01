# HealthNex — Authoritative Issue Register

**Document Version:** 1.0  
**Effective Date:** 1 November 2026  
**Security & Defect Governance Registry**

---

## 1. Security Issues & Safeguards

### SEC-ABUSE-01: Support Ticket API Gateway Abuse & Spam
- **Severity:** High (CVSS 7.5)
- **Status:** RESOLVED
- **Description:** Direct public access to support ticket mutations could allow resource exhaustion and spamming of health-system administrators.
- **Remediation:**
  - Support ticket submission routed through Next.js API route (`/api/support/ticket`).
  - In-memory rate limiting per IP address.
  - Requires internal `SUPPORT_TICKET_SECRET` to execute underlying Convex mutation.
  - Direct calls to `convex/support.ts:createTicket` without the secret fail closed.
- **Verification Evidence:** `src/phase4_3.test.ts` passing.

---

### SEC-MUT-03: Direct Mutation of Global Disease Statistics
- **Severity:** High (CVSS 7.2)
- **Status:** RESOLVED
- **Description:** Previously exposed public mutation allowed unauthorized modification of global disease incidence metrics.
- **Remediation:**
  - Converted mutation in `convex/diseases.ts` to `internalMutation`.
  - Accessible only via verified server-side crons or admin-triggered background tasks.
- **Verification Evidence:** `src/phase4_2.test.ts` passing.

---

### SEC-STOR-02: Durable Storage Cleanup & Blob Orphan Risk
- **Severity:** Medium (CVSS 5.3)
- **Status:** RESOLVED
- **Description:** Deletion of user health data, community reports, or replaced credentials previously risked orphaned blobs or premature deletion of shared blobs.
- **Remediation:**
  - Implemented `pendingStorageDeletions` table in `convex/schema.ts`.
  - Retry queue tracks attempts, timestamps, and error messages (max 5 retries).
  - Explicit reference checks across all tables before executing physical storage blob deletion.
  - Admin recovery query and mutation for exhausted retries.
- **Verification Evidence:** `src/sec_stor_02.test.ts` (10 tests passing).

---

### SEC-STOR-01: Convex Storage Bearer URLs Residual Risk
- **Severity:** Medium (CVSS 6.1)
- **Status:** APPLICATION-LAYER MITIGATED & AUDITED (RESIDUAL RISK GOVERNED)
- **Description:** Convex storage URLs are signed bearer URLs. Once generated, anyone with the URL can access the blob until expiration.
- **Application Mitigation:**
  - Raw storage IDs are excluded from public DTOs (`communityReports.ts:sanitizeReport`).
  - Attachments and credentials are served exclusively through server-side authenticated streaming proxy routes (`/api/community-reports/[id]/attachment`, `/api/admin/users/[id]/credential?stream=true`).
  - Proxies validate user JWT and verify authorization before fetching binary data server-to-server.
  - Client components convert binary streams to local `URL.createObjectURL(blob)`, completely preventing raw `*.convex.site` or storage cloud URLs from reaching the browser DOM or link elements.
- **Residual Risk:** If a storage URL is intercepted during server-side transit between Convex and Next.js, it remains valid until token expiration. Mitigated by TLS 1.3 in transit and short URL lifespans.
- **Verification Evidence:** `src/sec_stor_01.test.ts` (11 unit tests passing); 100% compliance across all 32 UI routes.

---

### SEC-CRED-01: Health-Worker Credential Document Retention Policy
- **Severity:** High (Regulatory / Privacy Governance)
- **Status:** BLOCKED (GOVERNANCE GATE)
- **Description:** Automated deletion of health-worker verification credentials (medical licenses, hospital IDs) requires formal institutional policy approval.
- **Policy Position:**
  - Approved documents proposed for institutionally defined retention period.
  - Rejected documents proposed for deletion after 30 days.
  - However, no legal/institutional sign-off has been executed by the Project Owner.
- **Mandate:**
  - Strict preservation: Do NOT execute automatic deletion jobs.
  - Do NOT implement unapproved cron jobs.
  - Maintain `docs/SEC-CRED-01_RETENTION_APPROVAL.md` until institutional approval is granted.

---

## 2. Technical & UI/UX Issues Register

| Issue ID | Domain | Severity | Title / Summary | Status | Owner |
| :--- | :--- | :--- | :--- | :--- | :--- |
| **UI-01** | UI/UX | High | Remove fake interactive mockups on landing page (e.g. mock resolve buttons) | RESOLVED | Frontend |
| **UI-02** | UI/UX | Medium | Harmonize navigation styling; eliminate excessive rainbow gradients | RESOLVED | Designer |
| **UI-03** | UI/UX | High | Community report GPS coordinate handling; prevent silent `0,0` defaults | RESOLVED | Frontend |
| **FE-01** | Frontend | Medium | Verify all dashboard toolbar actions trigger real APIs or clear tooltips | RESOLVED | Frontend |
| **AI-01** | AI Safety | High | Verify persistent medical disclaimer across all chatbot & symptom views | RESOLVED | PM / Analyst |
| **PWA-01** | PWA | Medium | Verify cache purge on logout and offline page visual fidelity | RESOLVED | Frontend |
| **QA-01** | QA | High | Comprehensive 22-file, 313-test regression matrix and build verification | RESOLVED | QA |
| **STG-01** | DevOps | High | Provision isolated staging database and host before release rehearsal | Blocked | DevOps |
