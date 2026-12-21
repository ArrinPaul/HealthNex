# HealthNex — Staging Deployment Specification

**Document Version:** 1.0  
**Effective Date:** 1 November 2026  
**Governance:** Paperclip AI Engineering Organization  
**Workstream:** HNX-DEVOPS-01 (`HEA-8`)  
**Target Environment:** Isolated Pre-Production Staging (`staging`)  
**Authoritative Reference:** `docs/STAGING_REHEARSAL_CHECKLIST.md`, `docs/ARCHITECTURE.md`

---

## 1. Purpose & Executive Scope

This specification defines the rigorous, isolated staging deployment environment required for HealthNex prior to production release rehearsal. 

To ensure complete safety of public health surveillance data, patient vitals in the Health Vault, and administrative credentials, **the staging environment must achieve zero data contamination, zero secret reuse, and complete operational parity with production.**

```mermaid
flowchart LR
    subgraph StagingEnv["Isolated Staging Environment"]
        VercelStg["Staging Web Host\n(https://staging.healthnex.app)"]
        ConvexStg["Isolated Convex Deployment\n(staging:healthnex-staging)"]
        SecretsStg["Dedicated Staging Secrets\n(JWT, Support, Cron, AI)"]
        SeedStg["Deterministic Staging Seed\n(Admin, Worker, Public User)"]
    end

    subgraph DevEnv["Local & Development"]
        DevLocal["Local Next.js :3000"]
        ConvexDev["Convex Dev\n(dev:enduring-crane-208)"]
    end

    subgraph ProdEnv["Production Environment (Locked)"]
        ProdHost["Production Web Host\n(https://healthnex.app)"]
        ConvexProd["Convex Production\n(prod:healthnex-prod)"]
    end

    DevLocal -.->|No Cross-Talk| StagingEnv
    StagingEnv -.->|Strict Isolation Gate| ProdEnv
    VercelStg <--> ConvexStg
    SecretsStg --> VercelStg
    SecretsStg --> ConvexStg
    SeedStg --> ConvexStg
```

---

## 2. Isolated Convex Deployment Specification

### 2.1 Deployment Topology & Naming
- **Staging Deployment Identifier:** `staging:healthnex-staging` (or project-scoped alias `healthnex-staging`).
- **Isolation Guarantee:** Strict separation from local development (`dev:enduring-crane-208`) and the locked production deployment (`prod:healthnex-prod`).
- **Physical Datacenter Region:** US West (Oregon) or closest compliant low-latency cloud region matching production.

### 2.2 Storage & Database Isolation
- **Document Database:** Completely separate database tables for all 13 Convex collections (`users`, `auditLogs`, `healthData`, `communityReports`, `diseaseOutbreaks`, `waterQuality`, `alerts`, `chatMessages`, `usageTracking`, `supportTickets`, `externalInstitutionalData`, `healthAssessments`, `pendingStorageDeletions`).
- **File Storage Bucket:** Dedicated isolated Convex storage bucket. Storage IDs generated in staging are partitioned from development and production blobs.
- **Durable Storage Cleanup Queue:** The `pendingStorageDeletions` worker runs independently in the staging deployment to verify `SEC-STOR-02` retry mechanics under realistic staging load without affecting any real user health records.

### 2.3 CLI & CI/CD Deployment Workflows
- **Manual Staging Deployment Command:**
  ```bash
  # Deploy backend schema, queries, mutations, and actions to staging deployment
  npx convex deploy --deployment staging:healthnex-staging
  ```
- **Targeted Run Execution via Scripts:**
  `scripts/_convexRun.ts` supports pointing to staging or production via environment variables:
  ```bash
  CONVEX_DEPLOYMENT=staging:healthnex-staging npx tsx scripts/seed-accounts.ts
  ```
- **Convex Code Generation:**
  Before building the web host, ensure staging types match schema:
  ```bash
  npx convex codegen
  ```

---

## 3. Dedicated Staging Web Host Specification

### 3.1 Hosting Platform & Domains
- **Platform:** Vercel (or AWS Amplify / Cloudflare Pages) configured with branch-locked preview/staging deployments.
- **Staging URL:** `https://staging.healthnex.app` (or deterministic immutable preview: `https://healthnex-staging.vercel.app`).
- **Branch Binding:** The `staging` Git branch automatically triggers deployments to the staging environment. Commits to `main` do not automatically touch staging without promotion.

### 3.2 Network, TLS & Security Headers
- **TLS Version:** TLS 1.3 mandatory with automated Let's Encrypt / Cloudflare SSL certificate provisioning.
- **Strict Transport Security:** `Strict-Transport-Security: max-age=63072000; includeSubDomains; preload`.
- **Frame & Content Boundaries:**
  - `X-Frame-Options: DENY`
  - `X-Content-Type-Options: nosniff`
  - `Referrer-Policy: strict-origin-when-cross-origin`
  - `Permissions-Policy: camera=(), microphone=(), geolocation=(self)`
- **Cache-Control Policy:**
  - Staging API routes (`/api/*`): `Cache-Control: private, no-store, no-cache, must-revalidate`.
  - Static assets (`/_next/static/*`): `Cache-Control: public, max-age=31536000, immutable`.

### 3.3 Serwist Service Worker Staging Behavior
- **Service Worker Scope:** Bound strictly to `/`.
- **API Cache Elimination (Rule 0):** As verified in `src/pwa_sw_offline.test.ts`, all `/api/*` requests bypass cache via `NetworkOnly`.
- **Session Purge Handling:** Logout triggers `caches.delete()` to ensure no staging health tokens or sensitive data persist across test user transitions.

---

## 4. Unique Secrets & Environment Variable Configuration

Under no circumstances may development or production keys be reused in staging. Every staging secret must be uniquely generated with cryptographic randomness.

### 4.1 Staging Environment Variables Matrix

| Variable Name | Required Scope | Entropy / Format | Purpose |
| :--- | :--- | :--- | :--- |
| `NODE_ENV` | Next.js Server & Client | `production` | Enables optimized React 19 production builds on staging host. |
| `CONVEX_DEPLOYMENT` | Next.js Server & CLI | `staging:healthnex-staging` | Binds Next.js server actions to the isolated staging Convex backend. |
| `NEXT_PUBLIC_CONVEX_URL` | Client & Server | `https://healthnex-staging.convex.cloud` | Public WebSocket & HTTP endpoint for Convex client subscriptions. |
| `NEXT_PUBLIC_APP_URL` | Client & Server | `https://staging.healthnex.app` | Canonical URL for metadata, sitemaps, and absolute redirects. |
| `NEXT_PUBLIC_API_BASE_URL` | Client & Server | `https://staging.healthnex.app/api` | Base URL for internal API proxies and streaming endpoints. |
| `JWT_SECRET` | Next.js & Convex Server | 64-char Hex (256-bit secure) | Signs HS256 authentication cookies. Strictly isolated to staging sessions. |
| `SUPPORT_TICKET_SECRET` | Next.js & Convex Server | 64-char Hex (256-bit secure) | Enforces `SEC-ABUSE-01` gate between `/api/support/ticket` and Convex backend. |
| `CRON_SECRET` | Next.js Server & Cron | 64-char Hex (256-bit secure) | Authorizes `/api/cron/scrape-diseases` executions for `SEC-MUT-03`. |
| `GOOGLE_AI_API_KEY` | Next.js Server | Staging Gemini API Key | Powers Gemini 2.0 Flash for symptom analysis and health assistant chatbot. |
| `GROQ_API_KEY` | Next.js Server | Staging Groq API Key | Secondary fallback LLM provider for symptom checker and disease scraper. |
| `TEST_ADMIN_EMAIL` | Staging Seed Script | `admin@healthnex.com` | Initial super-administrator email for staging bootstrap. |
| `TEST_ADMIN_PASSWORD` | Staging Seed Script | High-entropy / TestPass123! | Bootstrap admin credential for automated rehearsal. |
| `NEXT_PUBLIC_ENABLE_AI_FEATURES` | Client & Server | `true` | Enables AI chatbot, symptom checker, and prediction features. |
| `NEXT_PUBLIC_ENABLE_VOICE_CHAT` | Client & Server | `true` | Enables voice interface controls for accessibility testing. |
| `NEXT_PUBLIC_ENABLE_REALTIME` | Client & Server | `true` | Enables real-time reactive Convex subscriptions. |
| `NEXT_PUBLIC_ENABLE_DEBUG` | Client & Server | `false` | Suppresses verbose internal error logs and mock debug interfaces. |

### 4.2 Cryptographic Secret Generation Procedure
To generate unique staging secrets prior to provisioning:
```bash
# Generate 256-bit high-entropy secrets for Staging:
node -e "console.log('JWT_SECRET=' + require('crypto').randomBytes(32).toString('hex'))"
node -e "console.log('SUPPORT_TICKET_SECRET=' + require('crypto').randomBytes(32).toString('hex'))"
node -e "console.log('CRON_SECRET=' + require('crypto').randomBytes(32).toString('hex'))"
```

### 4.3 Secret Injection Mechanics
1. **Next.js Staging Host (Vercel):** Add all variables via Vercel Project Settings > Environment Variables, scoped exclusively to `Preview` (branch `staging`) or `Custom Environment: Staging`.
2. **Convex Backend:** Set backend secrets via the Convex Dashboard or CLI:
   ```bash
   npx convex env set JWT_SECRET <staging-jwt-secret> --deployment staging:healthnex-staging
   npx convex env set SUPPORT_TICKET_SECRET <staging-support-secret> --deployment staging:healthnex-staging
   npx convex env set CRON_SECRET <staging-cron-secret> --deployment staging:healthnex-staging
   ```

---

## 5. Clean Database Seeding & Test Fixtures Specification

To execute the 38-step rehearsal matrix in `docs/STAGING_REHEARSAL_CHECKLIST.md`, staging requires a deterministic, well-formed initial state.

### 5.1 Test Account Matrix

All rehearsal accounts use the standard test credential `TestPass123!` (bcrypt cost factor 12) during rehearsal:

| Role | Email | Display Name | Purpose in Rehearsal |
| :--- | :--- | :--- | :--- |
| **Super Admin** | `admin@healthnex.com` | Staging Admin | Verification queue audits, user role elevation, audit logs, system stats. |
| **Verified Health Worker**| `worker@healthnex.com`| Dr. Staging Worker | Clinical vault access, verified outbreak reporting, surveillance telemetry. |
| **Public User / Citizen** | `user@healthnex.com`  | Citizen Alex | Vault record creation, symptom assessment, citizen outbreak reports, profile. |

### 5.2 Seeding Execution Procedure

1. **Bootstrap Super Admin Account:**
   ```bash
   CONVEX_DEPLOYMENT=staging:healthnex-staging npx tsx scripts/seed-admin.ts
   ```
2. **Bootstrap Role-Segregated Test Accounts:**
   ```bash
   CONVEX_DEPLOYMENT=staging:healthnex-staging npx tsx scripts/seed-accounts.ts
   ```
3. **Verify Seed State:**
   Confirm that all 3 accounts are created and that password hashes in the `users` table are valid bcrypt strings starting with `$2a$12$` or `$2b$12$`.

### 5.3 SEC-CRED-01 Compliance Guard
- **Mandate:** In accordance with `SEC-CRED-01` and `docs/SEC-CRED-01_RETENTION_APPROVAL.md`, staging seed scripts and rehearsal tests **must not trigger unapproved automated deletion jobs** for health worker credential documents.
- All mock credential files (PDF/PNG) uploaded during staging rehearsal remain safely archived in Convex storage until formal institutional retention policy sign-off is granted by the Project Owner.

---

## 6. Pre-Rehearsal Verification Gate

Before QA commences live rehearsal execution of `docs/STAGING_REHEARSAL_CHECKLIST.md`:

- [ ] Isolated Convex deployment `staging:healthnex-staging` verified active.
- [ ] Dedicated web host `https://staging.healthnex.app` accessible over HTTPS.
- [ ] `JWT_SECRET`, `SUPPORT_TICKET_SECRET`, and `CRON_SECRET` verified unique to staging.
- [ ] Staging database seeded with Admin, Health Worker, and Public User accounts.
- [ ] Health check endpoint `GET /api/health` returns HTTP 200 OK.
- [ ] Security headers confirmed via `curl -I https://staging.healthnex.app`.
- [ ] Zero bearer URL leakage verified on staging streaming proxies.
