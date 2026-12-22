# HealthNex Audit: Status Report (updated 2026-12-22)

Pass 1 (below) found 19 issues. Phases 2 to 4 fixed or answered all of them and found more along the way.
Everything marked FIXED is merged to `main` (pull requests #4 to #9, #19 to #28) or is in the Phase 4 finish pull request.

**Numbers:** 375 unit tests (was 325) and 12 browser tests run on every pull request, together with lint, typecheck, production build, CodeQL, secret scan and dependency audit. Production dependency vulnerabilities went from 28 (3 critical, 14 high) to 8 (0 critical, 1 high).

## Pass 1 findings

| # | Finding | Status | Where |
|---|---------|--------|-------|
| 1 | Hardcoded `admin@test.com` admin login | FIXED | #4 |
| 2 | Convex falls back to a public signing key | FIXED (set `JWT_SECRET` on production Convex) | #5 |
| 3 | Anyone could create accounts straight in Convex | FIXED | #6 |
| 4 | Password guessing bypassed the login limit | FIXED, plus a per-account limit | #6, #8 |
| 5 | Disabled users could still act | FIXED on login and on every Convex call; sessions end on password change | #6, #9, #20 |
| 6 | Per-instance, spoofable rate limits | FIXED for login, sign-up, public AI and every AI route (shared, per user, daily cap). Other routes keep the per-instance limit | #8, #22 |
| 7 | Middleware crashed on a bad `Origin` | FIXED | #7 |
| 8 | Emails not lowercased | FIXED; migration ready (dev: 0 to change; run the dry run on production) | #6, #27 |
| 9 | Weak sign-up checks | FIXED | #6 |
| 10 | Weather key exposed as `NEXT_PUBLIC_`, unchecked coordinates | FIXED in code (rename the env var, see below) | #9 |
| 11 | Fragile cron scraper | FIXED | #9, #27 |
| 12 | CI did not protect `main` | FIXED: branch rules, 4 required checks, browser tests, Dependabot | #3, #10 to #13, #26 |
| 13 | Tests did not cover the risky paths | MUCH BETTER: every fix has a test that fails on the old code. Convex rules are still tested with mocked databases | all |
| 14 | Three copies of the token check | PARTLY: middleware now shares the Convex verifier. Route handlers still use `jsonwebtoken` (Node only) | Phase 4 finish |
| 15 | Login hid its own errors | FIXED | Phase 4 finish |
| 16 | Cookie and token lifetimes disagreed | FIXED (both 1 day) | #6 |
| 17 | Loose CSP, headers only on `/api` | PARTLY: headers and a CSP now cover every page, no eval in production. `unsafe-inline` scripts remain (needs nonces) | #26 |
| 18 | `digest.txt` clutter | DONE | direct |
| 19 | Convex guidelines file missing | DONE (Convex wrote its agent rules into `CLAUDE.md`) | #3 |

## Found and fixed after pass 1

- Password change needed only a session token, not the current password; old sessions stayed alive (#20)
- `/api/health/seed-idsp` ran a forced re-seed on a plain GET, open to cross-site attacks (#20)
- Any user could delete other people's credential and health-vault files through `cleanupOrphanedStorage` (#25)
- Unverified outbreak reports were public; reporter ids were public; a public sync action had no caller (#19)
- Every AI route could be drained by a free account; the chatbot and `/api/predict` had no limit at all (#22, #24)
- Uploads were fully buffered before the size check; the declared file type was trusted (#23)
- `/api/hospitals` accepted a whole-planet radius; several routes leaked raw error text (#21, #24)
- Health records, reports and alerts had no size limits when called directly (#25)
- Public `/api/health` called the paid AI API on every hit (#26)
- Public landing stats re-read up to 5,000 documents per visitor per write and capped counts at 1,000 (Phase 4 finish)
- A route served invented health trends as real data; removed with 3 other dead methods (#24)
- Rate-limit rows grew forever (#27); 36 unused packages (#28)
- Unit tests depended on the network and on developer environment variables (#3, #28)

## Still open

- **You must do:** rotate `JWT_SECRET` and `CRON_SECRET` (they were shared in chat); set `SERVER_API_SECRET` and check `JWT_SECRET` on production Convex; run `npx convex deploy`, then `npx convex run stats:refreshSiteStats` once; run the email dry run on production; rename `NEXT_PUBLIC_OPENWEATHER_API_KEY` to `OPENWEATHER_API_KEY`; delete the unused GitHub secret `CONVEX_DEPLOY_KEY`.
- **Decisions waiting on you:** delete the Docker and nginx files and other clutter; two teammate branches are unreviewed (`copilot/fix-b1f337d1...`, `fix/local-setup-and-modal-close`); Dependabot #14 (56 small updates).
- **Engineering:** CSP nonces (remove `unsafe-inline`); upgrade Next.js to clear the last high (`postcss`); the login token is still returned in the response body because the browser sends it to Convex directly (moving to cookie-only needs a Convex auth integration); other routes still use per-instance rate limits; a deploy workflow (deploys are paused on purpose); the branch rule requires 0 approvals until a second reviewer exists.
- **Not checked:** the UI components, the landing page content, the service worker and i18n files, and anything on a real production deployment.

## How to re-check

- `npm test` (unit), `npm run test:e2e` (browser, needs `npm run build` first), `node scripts/pentest-convex.mjs` (attacks the Convex backend with no credentials; every probe must be refused).

---

# Original report: Pass 1 (2026-12-21)


Branch: `audit/full-report`. Date: 2026-12-21. No code was changed. This file is the only addition.

**What this repo does:** HealthNex is a public-health web app (Next.js 15 frontend, Convex backend, Groq and Gemini AI). It has disease tracking, community reports, water quality, a symptom checker and role-based dashboards for public users, health workers and admins.
**Load assumed:** many real users at once, on serverless hosting (Vercel). That means several server instances, and users who want to attack it.

**Ground truth I ran:** `vitest` gives 325 of 325 tests passing across 23 files. `tsc --noEmit` printed no errors. I did not run lint, build or any live test.

---

## Must fix

1. **Hardcoded admin backdoor** (`src/app/api/auth/login/route.ts:L38-50`, `src/app/api/auth/me/route.ts:L27-37`, `src/app/login/page.tsx:L17-18`)
   - **What this is:** A "test user" shortcut in the login code.
   - **Problem:** Anyone who sends `admin@test.com` / `password` gets a real signed admin token. Next.js `/api/admin/*` and the admin pages trust the role in that token. The login form even pre-fills these values.
   - **Fix:** Delete both branches and the pre-filled values. Make test admins through `scripts/seed-admin.ts` only.
   - **If we skip it:** Anyone on the internet is an admin in production.

2. **Convex accepts a public fallback signing key** (`convex/lib/jwt.ts:L1-11`)
   - **What this is:** The Convex side re-checks the login token with `JWT_SECRET`.
   - **Problem:** If that variable is missing in the Convex deployment, it falls back to a string that is in the repo. It only throws when `NODE_ENV === 'production'`, and Convex may not set that. Convex has its own env vars, separate from Next.js. Anyone could then forge a token for any `userId`.
   - **Fix:** Always throw when the variable is missing. Confirm it is set on the prod Convex deployment (`npx convex env list --prod`).
   - **If we skip it:** One missed setting lets attackers act as any user, including admins.

3. **Anyone can create accounts directly in Convex** (`convex/users.ts:L12-61`)
   - **What this is:** `createUser` is a public `mutation` that takes a ready-made `passwordHash`.
   - **Problem:** The Convex URL is public (`NEXT_PUBLIC_CONVEX_URL`). A script can call it directly, so the register route's rate limit (3 per minute) and password rules never run. It can mass-create accounts, including pending health-worker requests that flood the admin queue.
   - **Fix:** Make it an `internalMutation`, called through a server-side secret. Or do the checks inside Convex.
   - **If we skip it:** Spam accounts and a junk approval queue that you can't throttle.

4. **Password guessing has no limit** (`convex/users.ts:L418-437`)
   - **What this is:** `verifyCredentials` is a public action that checks passwords.
   - **Problem:** The 5-per-minute limit lives only in the Next login route. Calling Convex directly skips it. There is no lockout.
   - **Fix:** Count failures per email inside Convex and lock after N tries, or make this internal and keep only the server route.
   - **If we skip it:** Unlimited password guessing against every account.

5. **Disabled users can still log in** (`src/app/api/auth/login/route.ts:L55-62`; `convex/lib/withAuth.ts`)
   - **What this is:** The user record has `isActive` and `verificationStatus`.
   - **Problem:** Login never checks `isActive`. The Convex auth wrapper doesn't either. The role is baked into the token (valid 1 day, no revocation), and the middleware trusts that role. A demoted or banned admin keeps full access to Next.js `/api/admin/*` until the token expires.
   - **Fix:** Reject `isActive === false` at login and in `withAuth`. Re-read the role from the database for admin routes.
   - **If we skip it:** You can't remove a bad actor quickly.

6. **Rate limits are per-instance and easy to fake** (`src/lib/rateLimit.ts`, used by login, register and the AI routes)
   - **What this is:** A `Map` in memory, keyed by the `x-forwarded-for` header.
   - **Problem:** Each serverless instance has its own map, so the real limit is several times higher. A caller can also send a different `x-forwarded-for` on every request. `/api/ai/symptom-checker` is public and calls Groq, so this is your paid-API bill.
   - **Fix:** Use a shared store (Upstash Redis or a Convex table). Take the IP from the platform's trusted header, not from the client.
   - **If we skip it:** Brute force and AI-cost abuse go through.

7. **Middleware crashes on a bad `Origin` header** (`src/middleware.ts:L81-96`)
   - **What this is:** The CSRF check (blocks forged cross-site requests).
   - **Problem:** `new URL(origin)` throws when the header is `null`, which browsers send from sandboxed pages. The throw isn't caught, so every such request returns a 500 instead of a clean 403.
   - **Fix:** Wrap the parse in try/catch and return 403.
   - **If we skip it:** Noisy 500s, and the check isn't reliable.

## Should fix

8. **Emails aren't normalised** (`convex/users.ts:L12-30`, `register/route.ts`, `login/route.ts`)
   - **What this is:** Register and login use the email as typed.
   - **Problem:** `A@x.com` and `a@x.com` become two accounts, and a user who types the other case can't log in.
   - **Fix:** `email.trim().toLowerCase()` at register and login, plus a one-time clean-up of existing rows.
   - **If we skip it:** Duplicate accounts and "can't log in" tickets.

9. **Weak password and input checks on register** (`src/app/api/auth/register/route.ts:L44-50`)
   - **What this is:** Sign-up.
   - **Problem:** Only `length >= 8` is checked, although `src/lib/passwordValidation.ts` already exists. Email format and the size of `name` and `verificationDoc` are not checked.
   - **Fix:** Call the existing validator and cap field sizes (zod is already a dependency).
   - **If we skip it:** Weak passwords and oversized junk in the database.

10. **Weather API key is named as public** (`src/app/api/weather/route.ts:L81`)
    - **What this is:** The key is read from `NEXT_PUBLIC_OPENWEATHER_API_KEY`.
    - **Problem:** `NEXT_PUBLIC_` values are exposed to browsers. `latitude` and `longitude` also go into the upstream URL without being checked as numbers.
    - **Fix:** Rename to `OPENWEATHER_API_KEY` and reject non-numeric coordinates.
    - **If we skip it:** The key can leak and be used up by others.

11. **Cron scraper is fragile** (`src/app/api/cron/scrape-diseases/route.ts`)
    - **What this is:** A scheduled job that scrapes news feeds.
    - **Problem:** It makes four sequential `fetch` calls with no timeout. It compares the secret with `===`. A GET request changes data. It reads XML with a regex.
    - **Fix:** Use `AbortSignal.timeout(8000)`, run the fetches in parallel with `Promise.allSettled`, use a constant-time compare, and switch the job to POST.
    - **If we skip it:** One slow feed makes the job time out and stops disease data from updating.

12. **CI doesn't protect `main`** (`.github/workflows/ci.yml`)
    - **What this is:** The only pipeline: lint, typecheck, test, build.
    - **Problem:** `npm audit ... || true` can never fail. There is no secret scan, no CodeQL, no Dependabot and no preview deploy. Nothing in the repo enforces that CI passes before merge. That is set in GitHub branch protection, which I can't see. Env values are placeholders, so a missing prod variable is never caught.
    - **Fix:** In GitHub, require the checks, a PR review and no direct pushes to `main`. Make the audit fail on high issues. Add gitleaks and CodeQL.
    - **If we skip it:** A teammate's bad commit can still reach `main`.

13. **Security rules are tested with mocks, not for real** (`src/*.test.ts`)
    - **What this is:** 325 tests pass, but they are named by phase (`phase2b.test.ts`), not by feature.
    - **Problem:** Convex rules (who can call what) are checked against fake contexts. Nothing tests the login route (backdoor, disabled user), the middleware origin crash, or each `/api` route's auth. Passing tests gave false comfort here: finding 1 passes every test.
    - **Fix:** Add one test per risky route: login (dummy login rejected, inactive rejected), `/api/admin/*` as non-admin, and each public route. Then add Playwright smoke tests for the main flows.
    - **If we skip it:** Teammates' features can break silently.

14. **Three copies of token checking** (`src/middleware.ts`, `src/lib/jwt.ts`, `convex/lib/jwt.ts`)
    - **What this is:** The same job in three styles.
    - **Problem:** They already disagree. The middleware ignores `iat`, Convex checks it, and Convex has a fallback secret.
    - **Fix:** Keep one Web Crypto implementation and import it in the middleware and Convex.
    - **If we skip it:** The next fix lands in one copy and misses the others.

15. **Login hides its own errors** (`src/app/api/auth/login/route.ts` catch block)
    - **What this is:** The catch returns "Internal server error".
    - **Problem:** It never logs the error. If Convex is down, you can't see why.
    - **Fix:** `console.error` the error, without the password.
    - **If we skip it:** Outages are hard to diagnose.

16. **Cookie and token lifetimes disagree** (`login/route.ts:L83-92`)
    - **What this is:** The token expires in 1 day, but the cookie lives for 7.
    - **Problem:** Days 2 to 7 send a dead token. The token is also returned in the JSON body, so scripts and extensions can read it.
    - **Fix:** Match the lifetimes and drop `token` from the body if the front end doesn't need it.
    - **If we skip it:** Surprise logouts and a wider theft surface.

## Nice to have

17. **Loose Content-Security-Policy** (`next.config.ts:L58`): `'unsafe-inline' 'unsafe-eval'` for scripts removes most of the CSP's protection. Use nonces if the framework allows it. `dangerouslySetInnerHTML` is used only in `components/ui/chart.tsx`, which is the standard shadcn chart code.
18. **Clean up the repo root:** `digest.txt` (a roughly 20k-line copy of the code) sits untracked. Delete it or add it to `.gitignore`. It already shows up in searches and could leak into a commit.
19. **Missing guide file:** `CLAUDE.md` says to read `convex/_generated/ai/guidelines.md`, but the file doesn't exist. Run `npx convex ai-files install` or fix the instruction.

**Lean:** about -25 lines (the dummy branches and one duplicate JWT check), 0 dependencies confirmed removable. I have not yet checked the dependency list for unused packages such as `@babel/parser`.

**Verdict:** Not safe for production yet. Fix 1 to 5 first, in that order, then add the CI gates in 12.

## Not checked (next passes)

- The rest of `convex/` (alerts, communityReports, diseases, healthData, healthAssessments, support, storageCleanup, stats, usage, schema indexes). I only read `users.ts` and `lib/`.
- 18 of the 21 API routes (ai/*, chatbot, community-reports, hospitals, predict, water-quality, user/*, support, suggestions, health-forecast).
- All UI pages and components, the landing page, the service worker and PWA, i18n, and the `Dockerfile`, `nginx.conf` and `docker-compose.yml`.
- `npm run lint` and `npm run build`, dependency vulnerabilities (`npm audit`), unused packages, and accessibility.
- Nothing was run against a live Convex deployment, so findings 2 to 5 are from reading the code. They should be confirmed against the real environment.

## Plan for the next phases (your order)

1. Fix Must-fix items 1 to 7, one branch and PR each, each with a test.
2. Audit the remaining Convex files and API routes feature by feature (health data, alerts, community reports, water quality, AI, support, admin).
3. Backend and auth hardening (rate limit store, token revocation, role checks in the database).
4. UI polish, then the landing page.
5. CI/CD: required checks, branch protection, CodeQL, secret scan, Dependabot, preview deploys, then deploy from `main` only.
