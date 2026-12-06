# Security testing checklist

A requirement is marked PASS only after a test proves it. "PGlite" means `supabase/tests` on embedded Postgres, not a real Supabase stack.

## Release acceptance tests (spec section 21)

| # | Requirement | Status | Evidence |
|---|---|---|---|
| 1 | User A cannot retrieve User B's private records | PASS (PGlite) | rls.test.ts cross-account isolation; security.test.ts "no grant, no calendar" |
| 2 | Revoked members cannot retrieve new shared records | PASS (PGlite) | security.test.ts "revoked members cannot retrieve new shared records" |
| 3 | Expired invitations cannot grant access | PASS (PGlite) | security.test.ts "expired invitations cannot grant access", "accepted grant stops working when it expires" |
| 4 | Blocked users cannot send prohibited messages | NOT RUN | Messaging is Phase 3 |
| 5 | Ordinary users cannot execute administrative operations | PARTLY (PGlite) | Users cannot write notifications, job status, audit or grants directly. No admin role exists yet |
| 6 | Duplicate payments cannot create duplicate orders | NOT RUN | Payments are later phases |
| 7 | Two users cannot confirm the same booking slot | NOT RUN | Bookings are Phase 3 |
| 8 | Forged webhooks are rejected | NOT RUN | No webhooks yet |
| 9 | Private images are not reachable through public bucket URLs | PARTLY (PGlite) | All buckets private; owner-folder policies tested. Real storage URLs untested |
| 10 | Signed media URLs expire as intended | NOT RUN | Needs a real Supabase stack |
| 11 | Sensitive information never appears in analytics or crash reports | PASS by absence | The app has no analytics or crash reporting. Must be retested when either is added |
| 12 | Location sharing stops when consent expires | NOT RUN | Safety is Phase 2 |
| 13 | AI cannot access disabled modules | NOT RUN | Assistant is Phase 4 |
| 14 | Account deletion revokes sessions and schedules removal | PARTLY (PGlite) | Scheduling and cancel tested; session revocation needs Supabase Auth |

## Other tests in place

- RLS enabled and forced on every public table; every table classified.
- Anonymous role has no table or RPC access.
- Owner cannot be reassigned; outfits cannot reference another account's clothing.
- Stale writes change nothing; repeated `client_op_id` rejected.
- Grants: only the grantee can accept; grants are read-only; third parties see nothing; scope, grantee and expiry cannot be widened; revoked grants cannot be reactivated; highly sensitive scopes cannot be granted; every change audited; sharing refused while the flag is off.

Run: `pnpm --filter @her-space/supabase-tests test` (39 tests, all passing on 2026-12-06).

## Not set up yet

Dependabot, CodeQL, Semgrep, Gitleaks (need the GitHub repository); OWASP ZAP and MobSF (need a deployed API and a device build); pgTAP on a real stack; Supabase Security Advisor (needs a project); independent penetration test before release.
