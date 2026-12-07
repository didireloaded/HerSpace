# Her Space architecture

> Backend change, 2026-12-07: Appwrite replaces Supabase. The Supabase sections below describe the retired design and have not been rewritten yet. The on-device layers are current.

Sources: `Her_Space_Product_Bible.pdf` (what to build), the Master Technical Implementation Prompt (how to engineer it) and the Backend and Integrations brief. The approved visual direction is the Figma Make prototype; its tokens live in `packages/design-tokens`.

## Repository

```
apps/mobile          Expo SDK 58 app (Expo Router, React Native 0.88, strict TypeScript)
packages/design-tokens  Colour, spacing, radius, type and motion tokens (light and dark)
packages/domain      Module registry, money in minor units, time zone helpers
packages/validation  Zod input schemas that mirror database CHECK constraints
supabase/migrations  Postgres schema, RLS policies, RPCs, storage buckets
supabase/tests       RLS and integrity tests (PGlite runner + pgTAP for a real stack)
docs/                Architecture, security, product inventory, implementation tracker
```

Tooling: pnpm 10 workspaces with `node-linker=hoisted` (React Native needs a flat `node_modules`), Turborepo for `typecheck`, `lint` and `test`.

Not created yet, on purpose: `apps/admin` and `apps/website` (Phase 4 per the bible), `packages/ui` (the mobile component set still lives in `apps/mobile/src/ui.tsx` and moves once a second app needs it), `packages/database-types` (generated with `supabase gen types` once a Supabase project exists, so it is never hand-written).

## Layers in the mobile app

| Layer | Library | Notes |
|---|---|---|
| Server state | TanStack Query | To add with the Supabase client. One query key per table and owner. |
| Local UI state | Zustand | Only for transient UI (sheet state, filters). |
| Forms | React Hook Form + `@her-space/validation` | The same schema validates on device and is mirrored by DB constraints. |
| Offline | expo-sqlite outbox | Every write gets a `client_op_id`; the database rejects a repeated op (unique `(owner_id, client_op_id)`). Updates send the expected `revision`; a stale write changes zero rows and becomes a sync conflict (Z18). |
| Secrets on device | expo-secure-store | Supabase session only. Journal, health, money and location are not cached until encrypted storage is validated. |

The current app still stores data in on-device SQLite through `apps/mobile/src/db.ts`. Moving each screen to Supabase is tracked per screen in `docs/implementation/screen-tracker.md`.

## Database conventions

- uuid primary keys, `owner_id` defaulting to `auth.uid()`, `created_at`/`updated_at` in UTC, `revision` bumped by trigger.
- `private.own_table()` applies the same RLS policies, triggers and index to every personal table, so policy text cannot drift between tables.
- Child rows carry `owner_id` and reference parents through composite keys `(id, owner_id)`. A row can never point at another account's record, even when the id is known.
- Money is `bigint` minor units plus a `currency` code. Calendar days are `date`; instants are `timestamptz`; display uses `profiles.time_zone` (default `Africa/Windhoek`).
- Server-owned state (notifications, export and deletion jobs, audit events) has no client write policy. Changes go through `security definer` RPCs that check `auth.uid()`.

## Phase 1 schema (41 tables)

Identity and settings: `modules`, `profiles`, `preferences`, `user_modules`, `consent_events` (+ view `current_consents`), `onboarding_answers`, `home_widgets`, `audit_events`, `notification_preferences`, `push_devices`, `notifications`, `export_jobs`, `deletion_jobs`, `support_tickets`, `feature_flags`.

Organisation and journal: `recurrence_rules`, `events`, `tasks`, `reminders`, `goals`, `goal_milestones`, `journal_entries`, `mood_logs`.

Wardrobe: `media`, `media_derivatives`, `wardrobe_items`, `item_tags`, `item_status_events`, `outfits`, `outfit_items` (canvas x/y/scale/rotation/layer), `outfit_plans`, `wear_logs`, `wishlist_items`.

Beauty and hair: `routines`, `routine_steps`, `routine_logs`, `beauty_products`, `beauty_progress`, `hair_styles`, `hair_logs`.

Phase 2 to 4 domains (health, money, safety, social, bookings, marketplace, business, assistant, operations) are not in the schema yet. Each gets its own migration with its own tests before any screen uses it.

## Dependency compatibility notes

Checked against the installed Expo SDK 58 on 2026-12-06:

| Spec item | Decision |
|---|---|
| Expo Router, SQLite, Image, Haptics, SecureStore, Image Picker | Installed through `expo install` (SDK-matched). |
| Reanimated 4, Gesture Handler 3 | Installed for the outfit canvas (W07): drag, pinch and two-finger rotate, with toolbar buttons as the non-gesture route. Gestures are not yet tested on a device. |
| Skia, Gorhom Bottom Sheet | Not installed. Not needed by any Phase 1 screen so far. |
| Lucide React Native | Installed for gaps only. The prototype's line icons stay the signature; `src/icons.tsx` maps each missing name to a Lucide icon drawn at the same 1.65 stroke. Decided 2026-12-06. |
| SQLCipher | Not added. Requires a config plugin and a development build; decided per sensitive module in Phase 2. |
| HealthKit / Health Connect | Phase 2, behind a feature flag, after permission and privacy review. |
| Turborepo, pnpm | turbo 2.11.13, pnpm 10.34.9 (pnpm 11/12 exist but React Native tooling is documented against 10). |
