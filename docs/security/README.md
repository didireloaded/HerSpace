# Security architecture

This folder holds the security deliverables from the fourth spec, "Security and application logic" (received 2026-12-06). Each document says what is built and tested, what is designed but not built, and what is not started. Nothing here certifies Her Space as secure. Production security still needs an independent review and a penetration test before public release.

## Documents

| # | Deliverable | File | State |
|---|---|---|---|
| 1 | Security architecture | this file | Current for Phase 1 |
| 2 | Threat model | [threat-model.md](threat-model.md) | Phase 1 threats assessed; later modules listed |
| 3 | Data classification register | [data-classification.md](data-classification.md) and `private.data_classification` | Every table classified, enforced by a test |
| 4 | Permission and role matrix | [permissions.md](permissions.md) | Phase 1 roles |
| 5 | RLS policy inventory | [rls-inventory.md](rls-inventory.md) | Generated from the migrations |
| 6 | API authorisation matrix | [permissions.md](permissions.md#api-authorisation-matrix) | Every callable function |
| 7 | Business logic specification | [business-logic.md](business-logic.md) | Phase 1 operations specified; later modules not yet |
| 8 | State transition diagrams | [state-machines.md](state-machines.md) | Machines that exist today; later ones listed |
| 9 | Data retention and deletion | [retention-deletion.md](retention-deletion.md) | Draft, needs your decisions on periods |
| 10 | Encryption and secrets | [encryption-secrets.md](encryption-secrets.md) | Current |
| 11 | Third-party integration register | [third-party-register.md](third-party-register.md) | No integration is live |
| 12 | Security testing checklist | [testing-checklist.md](testing-checklist.md) | 14 release tests with status |
| 13 | Incident response plan | [incident-response.md](incident-response.md) | Draft, needs named owners |
| 14 | Backup and disaster recovery | [backup-recovery.md](backup-recovery.md) | Draft, no production environment yet |
| 15 | Implementation and verification tracker | [tracker.md](tracker.md) | Current |

## Where Her Space is today

There are two halves, and they are at different stages.

1. **The phone app** (apps/mobile) is a single-person, offline app. All records live in an SQLCipher-encrypted SQLite database on the phone. There is no account, no server call and no analytics. App lock uses the phone's own Face ID, Touch ID or passcode.
2. **The backend** (supabase/) is migrations plus tests. It has never been deployed. The tests run on an embedded Postgres (PGlite) with stand-ins for Supabase's auth and storage schemas. pgTAP tests exist for a real stack but have not run.

The app is not connected to the backend. Accounts, sync, sharing and every Phase 2 to 4 module wait on a Supabase project, which needs your approval.

## Request path (target design)

Every consequential operation follows the lifecycle in spec section 9:

1. **Validate input** on the phone for fast feedback (packages/validation). This is a convenience, never a control.
2. **Authenticate**: Supabase Auth issues a short-lived JWT. Requests without one get the `anon` role, which has no table access and no RPC access.
3. **Authorise** in the database: Row Level Security on every table, forced so the table owner gets no bypass. Policies compare `owner_id` with `auth.uid()`. Shared access goes through `private.has_grant()`, never through a widened policy.
4. **Business rules** in the database or an Edge Function: check constraints, composite foreign keys that stop cross-account references, state-machine triggers and RPCs for every status change.
5. **Transaction**: each RPC is one transaction. Concurrency uses `revision` (optimistic) and unique constraints (idempotency keys, one live grant, one open deletion).
6. **Audit**: RPCs that change access, export or deletion write to `audit_events`. People can read their own audit trail; nobody but server functions can write it.
7. **Confirm**: the app shows success only after the server confirms. Today that means after the local database write succeeds; once sync exists it means after the server responds.

The mobile interface is never the only boundary. Every test in `supabase/tests` calls the database directly as a signed-in or anonymous role, bypassing the app.

## Principles

1. **Private by default.** New accounts start with sensitive modules off. Nothing is shared until the owner invites a specific person for a specific scope and that person accepts.
2. **A connection is not a permission.** Partners, friends and household members get nothing from being connected. Each scope is its own grant with optional expiry, and either side can end it.
3. **Least data.** A shared calendar returns time and title only, through a function, so notes and locations stay private even when a calendar is shared.
4. **Sensitive classes never leave by accident.** Journal, mood and progress photos are `highly_sensitive`. They cannot be granted, and must never go to analytics, crash reports, notification previews, image processing or AI.
5. **Secrets stay on servers.** The app bundle has no secrets. The Supabase anon key is public by design and only works with RLS. Service-role keys live only in Edge Function secrets or Vault.
6. **Honest claims.** No end-to-end encryption is claimed. Revocation stops new access; it cannot recall copies someone already saved, and the UI must say so.
7. **Feature flags gate anything unreviewed.** Sharing (`sharing.calendar`), Apple and Google sign-in, push, background removal and purchases are all off.

## Standards

The target standards are OWASP MASVS (mobile), OWASP ASVS (backend), the OWASP API Security Top 10, Apple's App Privacy requirements and Google Play's data policies. No formal assessment against any of them has been done. [testing-checklist.md](testing-checklist.md) maps what is tested today.
