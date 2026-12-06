# Security implementation and verification tracker

Updated 2026-12-06. Verification is PASS, FAIL or NOT RUN, with where it ran.

## Foundations

| Item | Built | Verified |
|---|---|---|
| RLS enabled and forced on every public table | Yes | PASS (PGlite) |
| Data classification register, enforced | Yes | PASS (PGlite) |
| Anonymous role has no table or RPC access | Yes | PASS (PGlite) |
| Owner lock and cross-account foreign keys | Yes | PASS (PGlite) |
| Optimistic concurrency and idempotency keys | Yes | PASS (PGlite) |
| Explicit, scoped, expiring, revocable sharing | Yes, flag off | PASS (PGlite) |
| Least-data shared calendar | Yes, flag off | PASS (PGlite) |
| Audit of access, export and deletion changes | Yes | PASS (PGlite) |
| Private storage buckets with owner folders | Yes | PASS (PGlite stand-in); real storage NOT RUN |
| Encrypted local database (SQLCipher, Keychain key) | Yes | NOT RUN (no device build) |
| Secure delete on erase | Yes | NOT RUN (no device build) |
| Export file removed after sharing | Yes | NOT RUN (no device build) |
| App lock with phone biometrics or passcode | Yes | NOT RUN on a device |
| No console logging, analytics or crash reporting in the app | Yes | PASS (code search) |
| Export screen warns that phone backups don't carry Her Space data | Yes | PASS (web preview) |

## Waiting on a decision or a service

| Item | Blocked by |
|---|---|
| Sign-up, email verification, password reset, MFA, session and device management, reauthentication, login rate limits | Supabase project |
| pgTAP on a real stack, Security Advisor, signed URL expiry | Supabase project |
| Dependabot, CodeQL, Semgrep, Gitleaks in CI | CI workflow not written yet (repository exists, public) |
| MobSF scan, device tests of encryption and app lock | Xcode or an EAS development build |
| Export and deletion workers | Supabase project |
| Sharing invitation screens | Design and the sharing flag review |
| Retention periods, incident roles | Your decisions |

## Deliverables

All 15 documents exist in this folder. Drafts: retention, incident response, backup and recovery. Later-phase sections of the threat model, business logic and state machines are listed but not designed.
