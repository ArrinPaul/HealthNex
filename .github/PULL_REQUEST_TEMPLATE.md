## What and why
<!-- One or two sentences. Link the AUDIT.md finding number if it fixes one. -->

## Checklist
- [ ] Branch is not `main`; one topic per PR
- [ ] `npm run lint`, `npm run typecheck`, `npm test` pass locally
- [ ] New or changed logic has a test that fails when it breaks
- [ ] No secrets, tokens or real user data in the diff
- [ ] Auth/role checks added or kept for every new route or Convex function
- [ ] Input from users is validated (type, size, format)
- [ ] UI changes checked on mobile and with keyboard only

## How I tested it
