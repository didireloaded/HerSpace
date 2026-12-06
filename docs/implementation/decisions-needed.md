# Decisions and approvals needed

Nothing below has been created, bought, connected or published. Each item waits for an explicit yes.

## Blocking Phase 1

| # | Decision | Why it matters | Options |
|---|---|---|---|
| 1 | Create a Supabase project (or Supabase branch) | Auth, the migrations and storage need a real project. Creating one may cost money. | Free-tier project for development; paid plan later for staging and production. |
| 2 | Install Docker Desktop and the Supabase CLI | Runs the full local stack (`supabase start`, `supabase test db`, type generation) without a hosted project. | Optional if you prefer option 1. |
| 3 | Install Xcode | Needed for the iOS Simulator, development builds and native modules (Skia, Reanimated, SecureStore). | Or use EAS development builds on your iPhone. |

Decided: icon set (2026-12-06). Prototype icons stay; Lucide fills the gaps in the same stroke.

Decided: local data stays on this phone (2026-12-06). The database key is kept for this device only and is never backed up. Export is how someone moves to a new phone until sync exists.

## Before later phases

| Phase | Item |
|---|---|
| 1 | Apple Developer account and Google Cloud OAuth client for Sign in with Apple and Google (feature flags `auth.apple`, `auth.google` are off). |
| 1 | Resend domain for verification and invitation email. |
| 1 | Sentry project (DSN is client-safe; auth token is server-only). |
| 2 | HealthKit and Health Connect privacy review before any health integration. |
| 2 | Safety check-ins rely on server scheduling and push; Twilio two-way SMS is unsupported in Namibia, so SMS replies cannot be part of the flow. |
| 3 | Payment provider for Namibia (PayToday, DPO Pay or PayPulse): confirm payouts, split payments, refunds and mobile SDKs before any integration. Her Space must not hold customer funds. |
| 4 | RevenueCat with App Store and Google Play products; OpenAI for the optional assistant (server-side only, per-module permission). |

## Decided: public GitHub repository (2026-12-06)

The code is at https://github.com/didireloaded/HerSpace, public. Commits use the GitHub no-reply address. Because the repository is public, never commit real keys, user data or `.env` files; Gitleaks in CI is the next guard.
