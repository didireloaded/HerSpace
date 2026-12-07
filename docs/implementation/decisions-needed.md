# Decisions and approvals needed

Nothing below has been created, bought, connected or published. Each item waits for an explicit yes.

## Blocking Phase 1

| # | Decision | Why it matters | Options |
|---|---|---|---|
| 3 | Install Xcode | Needed for the iOS Simulator, development builds and native modules (Skia, Reanimated, SecureStore). | Or use EAS development builds on your iPhone. |

Decided: icon set (2026-12-06). Prototype icons stay; Lucide fills the gaps in the same stroke.

Decided: local data stays on this phone (2026-12-06). The database key is kept for this device only and is never backed up. Export is how someone moves to a new phone until sync exists.

Decided: Appwrite is the backend (2026-12-07). It replaces Supabase. Project "Her Space", ID `6b1693c20008feaf4210`, endpoint `https://fra.cloud.appwrite.io/v1`. The Supabase migrations and tests in `supabase/` are retired and kept only as a record of the data rules; see `supabase/README.md`. Accounts and the assistant function come first; her data stays on the phone until sync is decided separately.

Decided: the assistant uses Claude (2026-12-07). The key lives only as a secret on an Appwrite Function. It is never in the app, the repository or a `.env` file that ships.

Still open for the backend: the sign-in method (email code is proposed) and what the assistant may read (tasks, plans, outfits and goals are proposed).

## Before later phases

| Phase | Item |
|---|---|
| 1 | Apple Developer account and Google Cloud OAuth client for Sign in with Apple and Google (feature flags `auth.apple`, `auth.google` are off). |
| 1 | Email sender for sign-in codes and invitation email (Appwrite Messaging provider or SMTP on a domain you control). |
| 1 | Sentry project (DSN is client-safe; auth token is server-only). |
| 2 | HealthKit and Health Connect privacy review before any health integration. |
| 2 | Safety check-ins rely on server scheduling and push; Twilio two-way SMS is unsupported in Namibia, so SMS replies cannot be part of the flow. |
| 3 | Payment provider for Namibia (PayToday, DPO Pay or PayPulse): confirm payouts, split payments, refunds and mobile SDKs before any integration. Her Space must not hold customer funds. |
| 4 | RevenueCat with App Store and Google Play products; Claude for the optional assistant (server-side only in an Appwrite Function, per-module permission). |

## Decided: public GitHub repository (2026-12-06)

The code is at https://github.com/didireloaded/HerSpace, public. Commits use the GitHub no-reply address. Because the repository is public, never commit real keys, user data or `.env` files; Gitleaks in CI is the next guard.
