# Threat model

Scope: Phase 1 (on-phone app plus the undeployed Supabase schema) and the designed sharing model. Threats for later modules are listed with the controls the spec requires; they are not assessed until those modules are designed.

Status key: **Built** (in code and tested), **Partly** (some controls in place), **Designed** (agreed, not built), **Open** (no control yet).

## Assets

1. Private writing: journal entries, voice notes, moods.
2. Images: wardrobe photos, face and body progress photos.
3. Daily life: calendar, appointments, routines, tasks, goals and who items were lent to.
4. Account access: sessions, the phone's app lock, the local database key.
5. Relationships between accounts: who shares what with whom.

## Actors

- Someone holding or borrowing the phone, including a partner or family member.
- Another Her Space user, including one the owner shares with.
- An attacker on the network.
- A malicious or compromised third party (provider, library, CI).
- Her Space staff (Phase 4 operations).

## Phase 1 threats

| Threat | Example | Controls | Status |
|---|---|---|---|
| Another user reads my records | Guessing an event id through the API | Forced RLS on every table, composite foreign keys, owner lock, tests for read, update, delete and insert across accounts | Built (schema), not deployed |
| A grantee sees more than granted | Partner with calendar access reads appointment notes | Grants are per scope; `shared_calendar()` returns time and title only; journal and mood scopes do not exist | Built, behind flag |
| Access continues after it should end | Revoked or expired grant keeps working | `has_grant()` checks status and expiry on every call; state machine forbids reactivation; tests | Built |
| Intimate partner surveillance | Partner pressures a shared login or reads the phone | Private defaults, app lock on launch and on return, no sharing without an accepted grant, either side can end a grant. Discreet revocation UI not built | Partly |
| Stolen or borrowed phone | Someone opens the app | App lock (Face ID, Touch ID or passcode); SQLCipher database with a key in the Keychain for this device only; session revocation once accounts exist | Partly (no accounts yet) |
| Device backup or forensic copy | Copy of the app container | Database encrypted at rest with a key that is not backed up. Photos and voice notes rely on iOS Data Protection only | Partly |
| Export file left behind | Export JSON sits in the cache | File deleted from the cache after the share sheet closes | Built, not tested on a device |
| Sensitive text on the lock screen | Reminder shows private details | Journal and moods have no reminders. Task and event titles do appear; a "hide previews" option exists in the schema but not in the app | Partly |
| Account takeover | Password reuse, phishing | Supabase Auth, MFA, rate limits, reauthentication for sensitive changes, security-change emails | Designed |
| Anonymous abuse of RPCs | Script calls export or sharing functions | EXECUTE revoked from `public` and `anon`, functions check `auth.uid()`; export rate limit | Built |
| Replay or duplicate writes | Offline queue resends an operation | `client_op_id` unique per owner; `revision` for stale writes | Built (schema) |
| Leaked secrets | Service key in the app bundle | No secrets in the app; only `EXPO_PUBLIC_` client-safe values; Gitleaks in CI planned | Partly (CI not set up) |
| Data leakage through analytics or crash reports | Journal text in a Sentry breadcrumb | No analytics or crash reporting in the app at all today. When added: redaction and a deny list by data class | Designed |
| Malicious upload | Oversized or disguised file | Bucket size limits and MIME allow-lists; malware scanning and quarantine not built | Partly |
| Staff abuse | Support agent reads a journal | No admin access to highly sensitive data by default; MFA and immutable audit planned | Designed |

## Later modules (from spec section 8)

| Threat | Required protection | Module |
|---|---|---|
| Unauthorised location tracking | Optional, time-limited, visible, revocable location grants; server-side deadlines | Safety (Phase 2) |
| Fake payment confirmation | Verified provider webhooks, signature and replay checks, deduplicated events | Marketplace, bookings, membership |
| Double bookings | Server-generated holds with expiry, transactions, exclusion constraints | Bookings (Phase 3) |
| Marketplace scams | Seller verification, reporting, fraud controls | Marketplace (Phase 3) |
| Harassment | Blocking, moderation, messaging restrictions | Connect (Phase 3) |
| AI prompt injection | Scoped retrieval, untrusted content handling, validated structured output, confirmation before actions | Assistant (Phase 4) |
| Automated spam | Rate limits, challenges, abuse detection | Connect, marketplace |

## Review triggers

Update this file when a new module is designed, a scope is added to `share_grants`, a third party is connected, or an incident happens.
