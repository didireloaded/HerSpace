# Third-party integration register

No third-party service is connected. Every row below is planned, and each needs your approval before an account is created or a key is issued.

| Provider | Purpose | Data it would receive | Data it must never receive | Secret location | Required controls | Status |
|---|---|---|---|---|---|---|
| Supabase | Auth, database, storage, Edge Functions | All synced records | n/a (processor for everything) | Service key in Edge Function secrets | RLS, private buckets, region choice, DPA | Not created |
| Apple (Sign in with Apple, APNs) | Sign-in, push | Apple user id, push token, notification text | Journal, moods, photos in notification text | Supabase Auth config, Edge secrets | Flag `auth.apple`, `notifications.push` | Off |
| Google (Sign-In, FCM) | Sign-in, Android push | Google user id, push token | As above | As above | Flag `auth.google` | Off |
| Resend | Verification and security emails | Email address, message text | Record contents | Edge secrets | Domain verification, no tracking pixels | Not created |
| Sentry | Crash reports | Stack traces, device model | Any record content, names, emails | DSN client-safe; auth token server-only | Redaction, PII scrubbing, deny list by data class | Not created |
| Image processing provider | Background removal | One wardrobe photo | Face or body progress photos, journal media | Edge secrets | Flag `wardrobe.background_removal`, privacy review, no training on data | Not chosen |
| RevenueCat | Subscriptions | App user id, purchase receipts | Record contents | Edge secrets | Webhook signature checks, replay protection, flag `membership.purchases` | Not created |
| Payment provider (Namibia) | Marketplace and bookings | Order amount, payer reference | Card numbers (never stored by Her Space) | Edge secrets | Verified webhooks, idempotency, no holding customer funds | Not chosen |
| OpenAI (or another model provider) | Optional assistant | Minimum records for the enabled module, after consent | Highly sensitive data unless separately consented | Edge secrets | Scoped retrieval, output validation, confirmation before actions | Phase 4 |

Rules for every integration: keys only on the backend, verify webhook signatures and reject replays, deduplicate provider events, set timeouts and retries, and send the minimum data for the approved purpose.
