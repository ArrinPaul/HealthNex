# HealthNex — Deployment Rollback & Disaster Recovery Runbook

**Document Version:** 1.0  
**Effective Date:** 1 November 2026  
**Governance:** Paperclip AI Engineering Organization  
**Workstream:** HNX-DEVOPS-01 (`HEA-8`)  
**Scope:** Staging & Production Incident Recovery  
**Authoritative References:** `docs/STAGING_DEPLOYMENT_SPECIFICATION.md`, `docs/ARCHITECTURE.md`, `docs/ISSUE_REGISTER.md`

---

## 1. Executive Purpose & Operating Principles

This Runbook defines the step-by-step procedures for safely executing rollbacks of HealthNex web host deployments, Convex backend functions, database schemas, and shared secrets.

### Core Operating Principles:
1. **Safety First:** Data integrity of patient records in the Health Vault and epidemiological metrics takes absolute precedence over uptime. If data corruption is detected, traffic must be halted or redirected immediately.
2. **Deterministic Reversibility:** Every deployment must have a verified, immutable predecessor deployment hash identified prior to release.
3. **No Unilateral Destructive Operations:** Rolling back code or deployments must never drop tables or delete production/staging data without explicit CTO/Owner authorization.
4. **Audit Immutability:** All rollback actions, secret rotations, and database restores must be recorded in the incident register.

---

## 2. Incident Classification & Rollback Trigger Matrix

| Severity Level | Definition & Criteria | Rollback Decision Authority | Target Rollback Time (MTTR) |
| :--- | :--- | :--- | :--- |
| **P0 — Critical** | - Widespread user authentication failure (login/registration broken).<br>- Health Vault data leakage or IDOR vulnerability (`SEC-STOR-01` regression).<br>- Data corruption in Convex database.<br>- Total application unavailability (HTTP 500/503 across core routes). | CTO / Project Owner / DevOps on-call | < 10 minutes |
| **P1 — Major** | - AI symptom checker and chatbot hard-failing without safe 503/fallback.<br>- Community outbreak report submission failing or corrupting attachments.<br>- Support ticket rate-limiter bypass or `SEC-ABUSE-01` gate failure.<br>- Critical PWA offline caching failure leaking sensitive patient tokens. | CTO / Engineering Lead | < 30 minutes |
| **P2 — Moderate** | - Non-breaking visual design regression across secondary pages.<br>- Isolated third-party API scraper error (e.g. WHO GHO / Open-Meteo down).<br>- Performance degradation on non-critical surveillance charts. | Engineering Team (Hotfix preferred; rollback optional) | < 2 hours |

---

## 3. Rollback Decision Flowchart

```mermaid
flowchart TD
    Alert[Incident Detected / Alert Fired] --> Assess[Assess Severity: P0 / P1 / P2]
    Assess -->|P0 or Severe P1| StopDeploy[Halt Active Deployments / Pipelines]
    
    StopDeploy --> RootCause{Identify Failure Domain}
    
    RootCause -->|Frontend / Next.js Regression| WebRollback[Execute Web Host Rollback]
    RootCause -->|Convex Schema / Function Bug| ConvexRollback[Execute Convex Backend Rollback]
    RootCause -->|Compromised Secret / Auth Leak| SecretRollback[Execute Emergency Secret Invalidation]
    RootCause -->|Data Corruption / Catastrophic| DataRestore[Execute Convex Backup Restore]

    WebRollback --> InvalidateCaches[Purge Edge CDN & Service Worker Caches]
    ConvexRollback --> InvalidateCaches
    SecretRollback --> InvalidateCaches
    DataRestore --> InvalidateCaches

    InvalidateCaches --> VerifySanity[Run Post-Rollback Health & Sanity Tests]
    VerifySanity -->|Pass| ResumeOps[Resume Normal Operations & Notify Stakeholders]
    VerifySanity -->|Fail| ActivateMaintenance[Activate HTTP 503 Maintenance Mode]
    
    ResumeOps --> PostMortem[Author Incident Retrospective]
```

---

## 4. Web Host Rollback Procedure (Next.js / Vercel)

When the incident is isolated to frontend rendering, Next.js API routes, or client-side React 19 components:

### 4.1 Instant Rollback via Vercel Dashboard / CLI
1. **Identify Previous Known Good Deployment:**
   ```bash
   vercel list
   # Locate the deployment hash prior to the incident commit
   ```
2. **Promote Previous Deployment Instantly:**
   ```bash
   # Assign production/staging domain to the previous stable deployment alias:
   vercel promote <stable-deployment-url-or-id>
   ```
   *Note:* Vercel deployment promotion executes in < 30 seconds with zero build step.

### 4.2 Git-Level Code Revert (Ensuring CI/CD Consistency)
1. **Create Revert Commit:**
   ```bash
   # Create a clean revert of the offending commit
   git revert <bad-commit-hash> -m 1 --no-edit
   ```
2. **Run Verification Before Pushing:**
   ```bash
   npm run typecheck
   npm test
   ```
3. **Push to Deployment Branch:**
   ```bash
   git push origin <branch-name>
   ```

### 4.3 Client-Side Service Worker Cache Evacuation
Because the Serwist PWA service worker caches static assets, a rollback requires client-side cache busting:
- Ensure the newly promoted deployment increments or modifies the build hash in Next.js.
- Serwist service worker automatically detects the new `sw.js` on subsequent page navigation.
- If necessary, emergency cache busting can be forced by having client components call:
  ```javascript
  if ('caches' in window) {
    caches.keys().then(names => names.forEach(name => caches.delete(name)));
  }
  ```

---

## 5. Convex Backend Rollback Procedure

### 5.1 Backward-Compatible Schema Strategy (Prevention First)
To ensure Convex backend rollbacks are seamless and non-destructive:
- **Never drop fields or tables in the same deployment as code changes.** Follow the expand-and-contract pattern:
  1. *Expand:* Add new optional fields or new tables.
  2. *Migrate:* Dual-write and populate.
  3. *Contract:* Safely deprecate old fields only after all deployments have rolled forward.
- This guarantees that rolling back Convex functions to a previous release does not crash due to missing schema fields.

### 5.2 Pre-Deployment Snapshot & Backup Procedure
Before initiating any deployment to staging or production, create an authoritative data snapshot:
```bash
# Export full snapshot of the target Convex deployment
npx convex export --deployment <deployment-name> --path ./backups/convex-pre-deploy-$(date +%Y%m%d%H%M%S).zip
```

### 5.3 Function / Code Rollback
If a Convex mutation or query contains a critical bug:
1. Checkout the previous known-good commit:
   ```bash
   git checkout <stable-commit-hash> -- convex/
   ```
2. Re-deploy the verified backend functions to the deployment:
   ```bash
   npx convex deploy --deployment <target-deployment>
   ```
3. Verify that functions are compiled and active in the Convex dashboard.

### 5.4 Emergency Data Restore Procedure
If data corruption occurred in Convex tables:
1. **Notify CTO & Security Lead immediately.**
2. **Put Web Host into Maintenance Mode** (see Section 7) to prevent active writes.
3. **Clear Corrupted Records / Re-import Snapshot:**
   ```bash
   # Import previously verified clean backup into target deployment
   npx convex import --deployment <target-deployment> --path ./backups/<verified-backup-file>.zip
   ```
4. **Inspect `pendingStorageDeletions`:**
   Verify that the storage deletion queue was not running rogue deletes during the corrupted window. If necessary, pause the deletion worker by clearing unverified pending entries.

---

## 6. Secrets Invalidation & Emergency Session Revocation

If a secret is leaked, compromised, or mistakenly exposed in client bundles:

### 6.1 Emergency JWT Secret Rotation (Instant Session Revocation)
Rotating `JWT_SECRET` instantly invalidates all active user sessions across the platform, immediately mitigating any stolen or hijacked tokens:
1. Generate a new 256-bit secret:
   ```bash
   NEW_JWT_SECRET=$(node -e "console.log(require('crypto').randomBytes(32).toString('hex'))")
   ```
2. Update web host environment variables:
   - In Vercel: Update `JWT_SECRET` and trigger immediate redeployment.
3. Update Convex deployment environment variables:
   ```bash
   npx convex env set JWT_SECRET $NEW_JWT_SECRET --deployment <target-deployment>
   ```
4. All existing client cookies will fail verification and redirect to `/login` safely.

### 6.2 Service Secret Rotation (`SUPPORT_TICKET_SECRET` & `CRON_SECRET`)
To prevent unauthorized mutation calls (`SEC-ABUSE-01` and `SEC-MUT-03`):
1. Generate new secrets.
2. Synchronously update both the web host and Convex deployment.
3. Verify that requests without the new secret fail closed with HTTP 403 / 500.

---

## 7. Emergency Maintenance Mode Procedure

When a catastrophic failure requires halting all user traffic while investigation proceeds:

### 7.1 Activating Maintenance Page
1. Route edge traffic to `/503.html` or static Maintenance Page.
2. Ensure the response returns HTTP status code `503 Service Temporarily Unavailable` with header:
   ```http
   Retry-After: 300
   Cache-Control: no-cache, no-store, must-revalidate
   ```
3. This prevents search engines from indexing error pages and informs citizens that the platform is undergoing maintenance.

---

## 8. Post-Rollback Verification & Smoke Testing Checklist

Following any rollback execution, DevOps and QA must run the following smoke tests before reopening traffic:

- [ ] **Health Endpoint:** `GET /api/health` returns HTTP 200.
- [ ] **Authentication Flow:** User registration and login successfully issue valid cookies.
- [ ] **Health Vault IDOR Check:** Vault records are accessible only by their verified owner.
- [ ] **Community Reports Streaming Proxy:** `/api/community-reports/[id]/attachment` streams binary without exposing raw storage URLs (`SEC-STOR-01`).
- [ ] **Support Ticket Rate Limiting:** Invalid tickets or missing secret requests fail closed (`SEC-ABUSE-01`).
- [ ] **Global Stats Mutation Protection:** Public mutation calls to disease stats are rejected (`SEC-MUT-03`).
- [ ] **Durable Storage Queue:** `pendingStorageDeletions` table is in consistent state (`SEC-STOR-02`).
- [ ] **Service Worker Rule 0:** `/api/*` routes are confirmed un-cached in browser storage.

---

## 9. Incident Retrospective Template

Within 24 hours of any P0 or P1 rollback, the on-call DevOps Engineer must submit an incident retrospective:

```markdown
# Incident Retrospective — [INC-XXXX] [Brief Description]

**Date & Time:** [YYYY-MM-DD HH:MM UTC]  
**Incident Commander:** [Name / Role]  
**Severity:** [P0 / P1 / P2]  
**Impact Duration:** [e.g. 18 minutes]  

### 1. Executive Summary
[High-level description of what occurred and user impact]

### 2. Timeline (UTC)
- **HH:MM:** Deployment initiated.
- **HH:MM:** Anomaly detected by [monitoring / test / user report].
- **HH:MM:** Incident declared; rollback initiated.
- **HH:MM:** Previous deployment restored and verified.
- **HH:MM:** Traffic normalized; incident resolved.

### 3. Root Cause Analysis
[Detailed 5-Whys analysis of the failure]

### 4. What Went Well
- [Quick rollback execution, clear runbook steps]

### 5. What Needs Improvement
- [Gap in pre-deployment tests or monitoring]

### 6. Corrective Action Items
- [ ] [Ticket-ID] Add automated test for edge case.
- [ ] [Ticket-ID] Refine staging deployment pre-check.
```
