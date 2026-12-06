# Data classification register

The machine-readable register is the table `private.data_classification`. A test (`supabase/tests/security.test.ts`, "every table in public has a data class") fails if any table in `public` is missing from it, so a new table cannot ship unclassified. [rls-inventory.md](rls-inventory.md) shows each table's class next to its policies.

## Classes and handling

| Class | Examples in Her Space | Who may access | Handling rules |
|---|---|---|---|
| Public | Published business listings, community posts (Phase 3) | Anyone the publisher chose | Only after the owner publishes. Moderation applies. |
| Internal | Module catalogue, feature flags, audit trail | Signed-in users read; staff manage | No personal content. Audit rows hold ids and actions, never record contents. |
| Private | Calendar, tasks, wardrobe, routines, goals, profile, preferences | Owner. Specific grantees for granted scopes only | Owner-only RLS. May appear in notification text on the owner's own phone. |
| Highly sensitive | Journal entries, moods, progress photos. Later: health, finances, children, relationships | Owner, or a specifically authorised caregiver (Phase 2) | Cannot be granted in Phase 1. Never in analytics, crash reports, notification previews, AI prompts or third-party processing. Private bucket only. |
| Restricted | Push tokens. Later: precise location, safety sessions, identity documents | Explicit, time-limited access | Server-side use only. Location and safety data must expire and show a visible sharing indicator (Phase 2). |
| Secrets | Service-role key, provider API keys, webhook secrets, encryption keys | Backend services only | Never in the app bundle, the repo, logs or tickets. See [encryption-secrets.md](encryption-secrets.md). |

## Phase 1 tables

| Table | Class | Why |
|---|---|---|
| modules, feature_flags | Internal | No personal data |
| audit_events | Internal | Security trail; the owner can read their own |
| profiles, preferences, onboarding_answers, home_widgets | Private | Account setup and layout. `profiles` is not a public profile |
| user_modules | Private | Which modules someone uses can hint at sensitive interests |
| consent_events | Private | What someone agreed to |
| recurrence_rules, events, tasks, reminders, goals, goal_milestones | Private | Planning |
| journal_entries, mood_logs | Highly sensitive | Private writing and wellbeing |
| media, media_derivatives | Private | Journal media inherits highly sensitive through its bucket |
| wardrobe_items, item_tags, item_status_events, outfits, outfit_items, outfit_plans, wear_logs, wishlist_items | Private | Wardrobe. Status events include who borrowed an item |
| routines, routine_steps, routine_logs, beauty_products, hair_styles, hair_logs | Private | Beauty and hair |
| beauty_progress | Highly sensitive | Face and body photos |
| notification_preferences, notifications | Private | Notice previews must not reveal sensitive content |
| push_devices | Restricted | A push token identifies a phone |
| export_jobs, deletion_jobs, support_tickets | Private | Account lifecycle and support |
| share_grants | Private | Reveals who shares with whom |

## Storage buckets

All buckets are private (`public = false`). Objects live under `<owner_id>/...`, and storage policies allow only the owner to read, upload or delete.

| Bucket | Class |
|---|---|
| wardrobe-originals, wardrobe-cutouts, outfit-previews, avatars | Private |
| beauty-progress, private-journals | Highly sensitive |
| data-exports | Highly sensitive (contains everything) |

## Public and private identity

`profiles` is the private account record, readable only by its owner. The public social profile (Phase 3, Connect) will be a separate table with its own fields and an explicit publish step. No private field may be copied into it automatically.

## On the phone

The local database holds the same data as Private and Highly sensitive tables. It is encrypted with SQLCipher. Photos and voice notes are files in the app's private documents folder, protected by iOS Data Protection but not by SQLCipher. See [encryption-secrets.md](encryption-secrets.md).
