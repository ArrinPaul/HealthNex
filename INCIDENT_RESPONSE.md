# If something goes wrong

HealthNex holds health information, so treat any leak or loss as serious. This is a short plan to follow. Fill in the names and numbers once, and keep a printed copy.

**Owner on call:** ______  **Backup:** ______  **Privacy contact (same as the privacy policy):** ______

## 1. Stop the damage (first hour)
- Rotate the secret you suspect: `JWT_SECRET` (signs everyone out), `SERVER_API_SECRET`, `CRON_SECRET`, `SUPPORT_TICKET_SECRET`, AI keys. Change it on Convex and on the web host together, then redeploy.
- If one account is involved: set it inactive from Admin → Users. It is blocked on its next request.
- If the site itself is attacked: turn on the host's or Cloudflare's "under attack" mode and rate rules for `/api/auth/*`, `/api/ai/*`, `/api/support/ticket`.
- If a bad release is the cause: roll back to the previous deployment on the host. Convex functions: redeploy the previous commit.

## 2. Find out what happened
- Write down times as you go. Do not delete logs.
- Admin → Activity log shows role changes, alerts and verifications.
- Convex dashboard → Logs for function errors; host logs for page and API errors.
- Decide: what data, whose, since when, still happening?

## 3. Tell people
- If personal data may have been exposed, India's DPDP Act expects the Data Protection Board and the affected people to be told. Ask your lawyer for the current deadline and wording the day you find out, not later.
- Tell affected users plainly: what happened, what data, what you did, what they should do (for example, change their password).

## 4. Fix and learn
- Fix the cause, add a test that would have caught it, and write three lines in AUDIT.md: what, why, what changed.
- Review this plan.

## Backups and recovery
- Convex dashboard → Settings → Backups: turn on daily backups for production and keep at least 7 days. Practise one restore into a spare deployment before you need it.
- Files (health worker documents, report photos) live in Convex storage and are included in backups.
- Secrets: keep them in a password manager, not in chat or email.

## Watching for problems
- No error-monitoring service is connected yet. Pick one (for example Sentry, which has a free plan) and add its key on the host; until then, check host logs and Convex logs daily.
- Turn on spend alerts for Convex, the host, Google AI and Groq.
- Watch `/api/ready` with any free uptime checker.
