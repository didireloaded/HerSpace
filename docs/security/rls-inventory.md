# RLS policy inventory

Generated from the migrations by `supabase/tests/inventory.ts`. Do not edit by hand; rerun after any migration.

## Tables

| Table | Class | RLS on | RLS forced | Policies |
|---|---|---|---|---|
| audit_events | internal | yes | yes | 1 |
| beauty_products | private | yes | yes | 4 |
| beauty_progress | highly_sensitive | yes | yes | 4 |
| consent_events | private | yes | yes | 2 |
| deletion_jobs | private | yes | yes | 1 |
| events | private | yes | yes | 4 |
| export_jobs | private | yes | yes | 1 |
| feature_flags | internal | yes | yes | 1 |
| goal_milestones | private | yes | yes | 4 |
| goals | private | yes | yes | 4 |
| hair_logs | private | yes | yes | 4 |
| hair_styles | private | yes | yes | 4 |
| home_widgets | private | yes | yes | 1 |
| item_status_events | private | yes | yes | 4 |
| item_tags | private | yes | yes | 4 |
| journal_entries | highly_sensitive | yes | yes | 4 |
| media | private | yes | yes | 4 |
| media_derivatives | private | yes | yes | 4 |
| modules | internal | yes | yes | 1 |
| mood_logs | highly_sensitive | yes | yes | 4 |
| notification_preferences | private | yes | yes | 4 |
| notifications | private | yes | yes | 2 |
| onboarding_answers | private | yes | yes | 1 |
| outfit_items | private | yes | yes | 4 |
| outfit_plans | private | yes | yes | 4 |
| outfits | private | yes | yes | 4 |
| preferences | private | yes | yes | 2 |
| profiles | private | yes | yes | 2 |
| push_devices | restricted | yes | yes | 4 |
| recurrence_rules | private | yes | yes | 4 |
| reminders | private | yes | yes | 4 |
| routine_logs | private | yes | yes | 4 |
| routine_steps | private | yes | yes | 4 |
| routines | private | yes | yes | 4 |
| share_grants | private | yes | yes | 1 |
| support_tickets | private | yes | yes | 2 |
| tasks | private | yes | yes | 4 |
| user_modules | private | yes | yes | 2 |
| wardrobe_items | private | yes | yes | 4 |
| wear_logs | private | yes | yes | 4 |
| wishlist_items | private | yes | yes | 4 |

A table with RLS on and no policies is readable and writable only through server functions.

## Policies

| Table | Policy | Command | Roles | Using | With check |
|---|---|---|---|---|---|
| audit_events | audit_events: read own | SELECT | authenticated | `(owner_id = ( SELECT auth.uid() AS uid))` |  |
| beauty_products | beauty_products: delete own | DELETE | authenticated | `(owner_id = ( SELECT auth.uid() AS uid))` |  |
| beauty_products | beauty_products: insert own | INSERT | authenticated |  | `(owner_id = ( SELECT auth.uid() AS uid))` |
| beauty_products | beauty_products: read own | SELECT | authenticated | `(owner_id = ( SELECT auth.uid() AS uid))` |  |
| beauty_products | beauty_products: update own | UPDATE | authenticated | `(owner_id = ( SELECT auth.uid() AS uid))` | `(owner_id = ( SELECT auth.uid() AS uid))` |
| beauty_progress | beauty_progress: delete own | DELETE | authenticated | `(owner_id = ( SELECT auth.uid() AS uid))` |  |
| beauty_progress | beauty_progress: insert own | INSERT | authenticated |  | `(owner_id = ( SELECT auth.uid() AS uid))` |
| beauty_progress | beauty_progress: read own | SELECT | authenticated | `(owner_id = ( SELECT auth.uid() AS uid))` |  |
| beauty_progress | beauty_progress: update own | UPDATE | authenticated | `(owner_id = ( SELECT auth.uid() AS uid))` | `(owner_id = ( SELECT auth.uid() AS uid))` |
| consent_events | consent_events: record own | INSERT | authenticated |  | `(owner_id = ( SELECT auth.uid() AS uid))` |
| consent_events | consent_events: read own | SELECT | authenticated | `(owner_id = ( SELECT auth.uid() AS uid))` |  |
| deletion_jobs | deletion_jobs: read own | SELECT | authenticated | `(owner_id = ( SELECT auth.uid() AS uid))` |  |
| events | events: delete own | DELETE | authenticated | `(owner_id = ( SELECT auth.uid() AS uid))` |  |
| events | events: insert own | INSERT | authenticated |  | `(owner_id = ( SELECT auth.uid() AS uid))` |
| events | events: read own | SELECT | authenticated | `(owner_id = ( SELECT auth.uid() AS uid))` |  |
| events | events: update own | UPDATE | authenticated | `(owner_id = ( SELECT auth.uid() AS uid))` | `(owner_id = ( SELECT auth.uid() AS uid))` |
| export_jobs | export_jobs: read own | SELECT | authenticated | `(owner_id = ( SELECT auth.uid() AS uid))` |  |
| feature_flags | feature_flags: readable | SELECT | authenticated | `true` |  |
| goal_milestones | goal_milestones: delete own | DELETE | authenticated | `(owner_id = ( SELECT auth.uid() AS uid))` |  |
| goal_milestones | goal_milestones: insert own | INSERT | authenticated |  | `(owner_id = ( SELECT auth.uid() AS uid))` |
| goal_milestones | goal_milestones: read own | SELECT | authenticated | `(owner_id = ( SELECT auth.uid() AS uid))` |  |
| goal_milestones | goal_milestones: update own | UPDATE | authenticated | `(owner_id = ( SELECT auth.uid() AS uid))` | `(owner_id = ( SELECT auth.uid() AS uid))` |
| goals | goals: delete own | DELETE | authenticated | `(owner_id = ( SELECT auth.uid() AS uid))` |  |
| goals | goals: insert own | INSERT | authenticated |  | `(owner_id = ( SELECT auth.uid() AS uid))` |
| goals | goals: read own | SELECT | authenticated | `(owner_id = ( SELECT auth.uid() AS uid))` |  |
| goals | goals: update own | UPDATE | authenticated | `(owner_id = ( SELECT auth.uid() AS uid))` | `(owner_id = ( SELECT auth.uid() AS uid))` |
| hair_logs | hair_logs: delete own | DELETE | authenticated | `(owner_id = ( SELECT auth.uid() AS uid))` |  |
| hair_logs | hair_logs: insert own | INSERT | authenticated |  | `(owner_id = ( SELECT auth.uid() AS uid))` |
| hair_logs | hair_logs: read own | SELECT | authenticated | `(owner_id = ( SELECT auth.uid() AS uid))` |  |
| hair_logs | hair_logs: update own | UPDATE | authenticated | `(owner_id = ( SELECT auth.uid() AS uid))` | `(owner_id = ( SELECT auth.uid() AS uid))` |
| hair_styles | hair_styles: delete own | DELETE | authenticated | `(owner_id = ( SELECT auth.uid() AS uid))` |  |
| hair_styles | hair_styles: insert own | INSERT | authenticated |  | `(owner_id = ( SELECT auth.uid() AS uid))` |
| hair_styles | hair_styles: read own | SELECT | authenticated | `(owner_id = ( SELECT auth.uid() AS uid))` |  |
| hair_styles | hair_styles: update own | UPDATE | authenticated | `(owner_id = ( SELECT auth.uid() AS uid))` | `(owner_id = ( SELECT auth.uid() AS uid))` |
| home_widgets | home_widgets: own | ALL | authenticated | `(owner_id = ( SELECT auth.uid() AS uid))` | `(owner_id = ( SELECT auth.uid() AS uid))` |
| item_status_events | item_status_events: delete own | DELETE | authenticated | `(owner_id = ( SELECT auth.uid() AS uid))` |  |
| item_status_events | item_status_events: insert own | INSERT | authenticated |  | `(owner_id = ( SELECT auth.uid() AS uid))` |
| item_status_events | item_status_events: read own | SELECT | authenticated | `(owner_id = ( SELECT auth.uid() AS uid))` |  |
| item_status_events | item_status_events: update own | UPDATE | authenticated | `(owner_id = ( SELECT auth.uid() AS uid))` | `(owner_id = ( SELECT auth.uid() AS uid))` |
| item_tags | item_tags: delete own | DELETE | authenticated | `(owner_id = ( SELECT auth.uid() AS uid))` |  |
| item_tags | item_tags: insert own | INSERT | authenticated |  | `(owner_id = ( SELECT auth.uid() AS uid))` |
| item_tags | item_tags: read own | SELECT | authenticated | `(owner_id = ( SELECT auth.uid() AS uid))` |  |
| item_tags | item_tags: update own | UPDATE | authenticated | `(owner_id = ( SELECT auth.uid() AS uid))` | `(owner_id = ( SELECT auth.uid() AS uid))` |
| journal_entries | journal_entries: delete own | DELETE | authenticated | `(owner_id = ( SELECT auth.uid() AS uid))` |  |
| journal_entries | journal_entries: insert own | INSERT | authenticated |  | `(owner_id = ( SELECT auth.uid() AS uid))` |
| journal_entries | journal_entries: read own | SELECT | authenticated | `(owner_id = ( SELECT auth.uid() AS uid))` |  |
| journal_entries | journal_entries: update own | UPDATE | authenticated | `(owner_id = ( SELECT auth.uid() AS uid))` | `(owner_id = ( SELECT auth.uid() AS uid))` |
| media | media: delete own | DELETE | authenticated | `(owner_id = ( SELECT auth.uid() AS uid))` |  |
| media | media: insert own | INSERT | authenticated |  | `(owner_id = ( SELECT auth.uid() AS uid))` |
| media | media: read own | SELECT | authenticated | `(owner_id = ( SELECT auth.uid() AS uid))` |  |
| media | media: update own | UPDATE | authenticated | `(owner_id = ( SELECT auth.uid() AS uid))` | `(owner_id = ( SELECT auth.uid() AS uid))` |
| media_derivatives | media_derivatives: delete own | DELETE | authenticated | `(owner_id = ( SELECT auth.uid() AS uid))` |  |
| media_derivatives | media_derivatives: insert own | INSERT | authenticated |  | `(owner_id = ( SELECT auth.uid() AS uid))` |
| media_derivatives | media_derivatives: read own | SELECT | authenticated | `(owner_id = ( SELECT auth.uid() AS uid))` |  |
| media_derivatives | media_derivatives: update own | UPDATE | authenticated | `(owner_id = ( SELECT auth.uid() AS uid))` | `(owner_id = ( SELECT auth.uid() AS uid))` |
| modules | modules are readable by signed-in users | SELECT | authenticated | `true` |  |
| mood_logs | mood_logs: delete own | DELETE | authenticated | `(owner_id = ( SELECT auth.uid() AS uid))` |  |
| mood_logs | mood_logs: insert own | INSERT | authenticated |  | `(owner_id = ( SELECT auth.uid() AS uid))` |
| mood_logs | mood_logs: read own | SELECT | authenticated | `(owner_id = ( SELECT auth.uid() AS uid))` |  |
| mood_logs | mood_logs: update own | UPDATE | authenticated | `(owner_id = ( SELECT auth.uid() AS uid))` | `(owner_id = ( SELECT auth.uid() AS uid))` |
| notification_preferences | notification_preferences: delete own | DELETE | authenticated | `(owner_id = ( SELECT auth.uid() AS uid))` |  |
| notification_preferences | notification_preferences: insert own | INSERT | authenticated |  | `(owner_id = ( SELECT auth.uid() AS uid))` |
| notification_preferences | notification_preferences: read own | SELECT | authenticated | `(owner_id = ( SELECT auth.uid() AS uid))` |  |
| notification_preferences | notification_preferences: update own | UPDATE | authenticated | `(owner_id = ( SELECT auth.uid() AS uid))` | `(owner_id = ( SELECT auth.uid() AS uid))` |
| notifications | notifications: delete own | DELETE | authenticated | `(owner_id = ( SELECT auth.uid() AS uid))` |  |
| notifications | notifications: read own | SELECT | authenticated | `(owner_id = ( SELECT auth.uid() AS uid))` |  |
| onboarding_answers | onboarding_answers: own | ALL | authenticated | `(owner_id = ( SELECT auth.uid() AS uid))` | `(owner_id = ( SELECT auth.uid() AS uid))` |
| outfit_items | outfit_items: delete own | DELETE | authenticated | `(owner_id = ( SELECT auth.uid() AS uid))` |  |
| outfit_items | outfit_items: insert own | INSERT | authenticated |  | `(owner_id = ( SELECT auth.uid() AS uid))` |
| outfit_items | outfit_items: read own | SELECT | authenticated | `(owner_id = ( SELECT auth.uid() AS uid))` |  |
| outfit_items | outfit_items: update own | UPDATE | authenticated | `(owner_id = ( SELECT auth.uid() AS uid))` | `(owner_id = ( SELECT auth.uid() AS uid))` |
| outfit_plans | outfit_plans: delete own | DELETE | authenticated | `(owner_id = ( SELECT auth.uid() AS uid))` |  |
| outfit_plans | outfit_plans: insert own | INSERT | authenticated |  | `(owner_id = ( SELECT auth.uid() AS uid))` |
| outfit_plans | outfit_plans: read own | SELECT | authenticated | `(owner_id = ( SELECT auth.uid() AS uid))` |  |
| outfit_plans | outfit_plans: update own | UPDATE | authenticated | `(owner_id = ( SELECT auth.uid() AS uid))` | `(owner_id = ( SELECT auth.uid() AS uid))` |
| outfits | outfits: delete own | DELETE | authenticated | `(owner_id = ( SELECT auth.uid() AS uid))` |  |
| outfits | outfits: insert own | INSERT | authenticated |  | `(owner_id = ( SELECT auth.uid() AS uid))` |
| outfits | outfits: read own | SELECT | authenticated | `(owner_id = ( SELECT auth.uid() AS uid))` |  |
| outfits | outfits: update own | UPDATE | authenticated | `(owner_id = ( SELECT auth.uid() AS uid))` | `(owner_id = ( SELECT auth.uid() AS uid))` |
| preferences | preferences: read own | SELECT | authenticated | `(owner_id = ( SELECT auth.uid() AS uid))` |  |
| preferences | preferences: update own | UPDATE | authenticated | `(owner_id = ( SELECT auth.uid() AS uid))` | `(owner_id = ( SELECT auth.uid() AS uid))` |
| profiles | profiles: read own | SELECT | authenticated | `(id = ( SELECT auth.uid() AS uid))` |  |
| profiles | profiles: update own | UPDATE | authenticated | `(id = ( SELECT auth.uid() AS uid))` | `(id = ( SELECT auth.uid() AS uid))` |
| push_devices | push_devices: delete own | DELETE | authenticated | `(owner_id = ( SELECT auth.uid() AS uid))` |  |
| push_devices | push_devices: insert own | INSERT | authenticated |  | `(owner_id = ( SELECT auth.uid() AS uid))` |
| push_devices | push_devices: read own | SELECT | authenticated | `(owner_id = ( SELECT auth.uid() AS uid))` |  |
| push_devices | push_devices: update own | UPDATE | authenticated | `(owner_id = ( SELECT auth.uid() AS uid))` | `(owner_id = ( SELECT auth.uid() AS uid))` |
| recurrence_rules | recurrence_rules: delete own | DELETE | authenticated | `(owner_id = ( SELECT auth.uid() AS uid))` |  |
| recurrence_rules | recurrence_rules: insert own | INSERT | authenticated |  | `(owner_id = ( SELECT auth.uid() AS uid))` |
| recurrence_rules | recurrence_rules: read own | SELECT | authenticated | `(owner_id = ( SELECT auth.uid() AS uid))` |  |
| recurrence_rules | recurrence_rules: update own | UPDATE | authenticated | `(owner_id = ( SELECT auth.uid() AS uid))` | `(owner_id = ( SELECT auth.uid() AS uid))` |
| reminders | reminders: delete own | DELETE | authenticated | `(owner_id = ( SELECT auth.uid() AS uid))` |  |
| reminders | reminders: insert own | INSERT | authenticated |  | `(owner_id = ( SELECT auth.uid() AS uid))` |
| reminders | reminders: read own | SELECT | authenticated | `(owner_id = ( SELECT auth.uid() AS uid))` |  |
| reminders | reminders: update own | UPDATE | authenticated | `(owner_id = ( SELECT auth.uid() AS uid))` | `(owner_id = ( SELECT auth.uid() AS uid))` |
| routine_logs | routine_logs: delete own | DELETE | authenticated | `(owner_id = ( SELECT auth.uid() AS uid))` |  |
| routine_logs | routine_logs: insert own | INSERT | authenticated |  | `(owner_id = ( SELECT auth.uid() AS uid))` |
| routine_logs | routine_logs: read own | SELECT | authenticated | `(owner_id = ( SELECT auth.uid() AS uid))` |  |
| routine_logs | routine_logs: update own | UPDATE | authenticated | `(owner_id = ( SELECT auth.uid() AS uid))` | `(owner_id = ( SELECT auth.uid() AS uid))` |
| routine_steps | routine_steps: delete own | DELETE | authenticated | `(owner_id = ( SELECT auth.uid() AS uid))` |  |
| routine_steps | routine_steps: insert own | INSERT | authenticated |  | `(owner_id = ( SELECT auth.uid() AS uid))` |
| routine_steps | routine_steps: read own | SELECT | authenticated | `(owner_id = ( SELECT auth.uid() AS uid))` |  |
| routine_steps | routine_steps: update own | UPDATE | authenticated | `(owner_id = ( SELECT auth.uid() AS uid))` | `(owner_id = ( SELECT auth.uid() AS uid))` |
| routines | routines: delete own | DELETE | authenticated | `(owner_id = ( SELECT auth.uid() AS uid))` |  |
| routines | routines: insert own | INSERT | authenticated |  | `(owner_id = ( SELECT auth.uid() AS uid))` |
| routines | routines: read own | SELECT | authenticated | `(owner_id = ( SELECT auth.uid() AS uid))` |  |
| routines | routines: update own | UPDATE | authenticated | `(owner_id = ( SELECT auth.uid() AS uid))` | `(owner_id = ( SELECT auth.uid() AS uid))` |
| share_grants | share_grants: owner or grantee reads | SELECT | authenticated | `((owner_id = ( SELECT auth.uid() AS uid)) OR (grantee_id = ( SELECT auth.uid() AS uid)))` |  |
| support_tickets | support_tickets: open own | INSERT | authenticated |  | `((owner_id = ( SELECT auth.uid() AS uid)) AND (status = 'open'::text))` |
| support_tickets | support_tickets: read own | SELECT | authenticated | `(owner_id = ( SELECT auth.uid() AS uid))` |  |
| tasks | tasks: delete own | DELETE | authenticated | `(owner_id = ( SELECT auth.uid() AS uid))` |  |
| tasks | tasks: insert own | INSERT | authenticated |  | `(owner_id = ( SELECT auth.uid() AS uid))` |
| tasks | tasks: read own | SELECT | authenticated | `(owner_id = ( SELECT auth.uid() AS uid))` |  |
| tasks | tasks: update own | UPDATE | authenticated | `(owner_id = ( SELECT auth.uid() AS uid))` | `(owner_id = ( SELECT auth.uid() AS uid))` |
| user_modules | user_modules: read own | SELECT | authenticated | `(owner_id = ( SELECT auth.uid() AS uid))` |  |
| user_modules | user_modules: update own | UPDATE | authenticated | `(owner_id = ( SELECT auth.uid() AS uid))` | `(owner_id = ( SELECT auth.uid() AS uid))` |
| wardrobe_items | wardrobe_items: delete own | DELETE | authenticated | `(owner_id = ( SELECT auth.uid() AS uid))` |  |
| wardrobe_items | wardrobe_items: insert own | INSERT | authenticated |  | `(owner_id = ( SELECT auth.uid() AS uid))` |
| wardrobe_items | wardrobe_items: read own | SELECT | authenticated | `(owner_id = ( SELECT auth.uid() AS uid))` |  |
| wardrobe_items | wardrobe_items: update own | UPDATE | authenticated | `(owner_id = ( SELECT auth.uid() AS uid))` | `(owner_id = ( SELECT auth.uid() AS uid))` |
| wear_logs | wear_logs: delete own | DELETE | authenticated | `(owner_id = ( SELECT auth.uid() AS uid))` |  |
| wear_logs | wear_logs: insert own | INSERT | authenticated |  | `(owner_id = ( SELECT auth.uid() AS uid))` |
| wear_logs | wear_logs: read own | SELECT | authenticated | `(owner_id = ( SELECT auth.uid() AS uid))` |  |
| wear_logs | wear_logs: update own | UPDATE | authenticated | `(owner_id = ( SELECT auth.uid() AS uid))` | `(owner_id = ( SELECT auth.uid() AS uid))` |
| wishlist_items | wishlist_items: delete own | DELETE | authenticated | `(owner_id = ( SELECT auth.uid() AS uid))` |  |
| wishlist_items | wishlist_items: insert own | INSERT | authenticated |  | `(owner_id = ( SELECT auth.uid() AS uid))` |
| wishlist_items | wishlist_items: read own | SELECT | authenticated | `(owner_id = ( SELECT auth.uid() AS uid))` |  |
| wishlist_items | wishlist_items: update own | UPDATE | authenticated | `(owner_id = ( SELECT auth.uid() AS uid))` | `(owner_id = ( SELECT auth.uid() AS uid))` |
| objects | personal buckets: owner deletes | DELETE | authenticated | `((bucket_id = ANY (ARRAY['wardrobe-originals'::text, 'wardrobe-cutouts'::text, 'outfit-previews'::text, 'beauty-progress'::text, 'private-journals'::text, 'avatars'::text])) AND ((storage.foldername(name))[1] = (( SELECT auth.uid() AS uid))::text))` |  |
| objects | personal buckets: owner uploads | INSERT | authenticated |  | `((bucket_id = ANY (ARRAY['wardrobe-originals'::text, 'outfit-previews'::text, 'beauty-progress'::text, 'private-journals'::text, 'avatars'::text])) AND ((storage.foldername(name))[1] = (( SELECT auth.uid() AS uid))::text))` |
| objects | personal buckets: owner reads | SELECT | authenticated | `((bucket_id = ANY (ARRAY['wardrobe-originals'::text, 'wardrobe-cutouts'::text, 'outfit-previews'::text, 'beauty-progress'::text, 'private-journals'::text, 'avatars'::text, 'data-exports'::text])) AND ((storage.foldername(name))[1] = (( SELECT auth.uid() AS uid))::text))` |  |

## Callable functions in public

| Function | Runs as owner | Anonymous can call | Signed-in can call |
|---|---|---|---|
| cancel_account_deletion() | yes | no | yes |
| invite_share(p_grantee uuid, p_scope text, p_expires_at timestamp with time zone) | yes | no | yes |
| mark_notification_read(p_id uuid) | yes | no | yes |
| request_account_deletion() | yes | no | yes |
| request_data_export() | yes | no | yes |
| respond_share(p_id uuid, p_accept boolean) | yes | no | yes |
| revoke_share(p_id uuid) | yes | no | yes |
| shared_calendar(p_owner uuid, p_from timestamp with time zone, p_to timestamp with time zone) | yes | no | yes |
