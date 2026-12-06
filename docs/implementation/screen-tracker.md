# Implementation tracker

Generated from the Product Bible UI atlas (docs/product-bible/screens.json) and supabase/migrations.
Regenerate after schema or screen changes. A screen is **Done** only when every column in the
definition of done passes (design, navigation, actions, persistence, permissions, states, a11y, tests).

Legend for **Schema**: tables the screen needs that exist in a migration / tables it needs in total.

Legend for **Status**: `Not started`, `Blocked` (waits on a decision or service), `Local UI` (screen exists in apps/mobile but reads on-device SQLite, not Supabase), `Done`.
**Totals:** 251 screens. Done: 0. Local UI: 78. Blocked: 6. Not started: 167.


## Phase 1 / AUTH

| ID | Screen | Route | Data contract | Schema | Status | Notes |
|---|---|---|---|---|---|---|
| A01 | Welcome | `/welcome` | profiles, auth.users | 2/2 | Local UI | welcome.tsx |
| A02 | Create account | `/auth/register` | auth.users, terms_acceptances | 2/2 | Blocked | Needs Supabase Auth |
| A03 | Verify email | `/auth/verify` | auth.users, auth_events | 2/2 | Blocked | Needs Supabase Auth |
| A04 | Sign in | `/auth/sign-in` | auth.users, sessions | 2/2 | Blocked | Needs Supabase Auth |
| A05 | Your profile | `/onboarding/profile` | profiles, preferences | 2/2 | Local UI | onboarding/profile |
| A06 | Choose your spaces | `/onboarding/spaces` | user_modules | 1/1 | Local UI | onboarding/spaces |
| A07 | What matters to you? | `/onboarding/goals` | goals, onboarding_answers | 2/2 | Local UI | onboarding/goals |
| A08 | Privacy first | `/onboarding/privacy` | consents, privacy_settings | 1/2 | Local UI | onboarding/privacy |
| A09 | Make it yours | `/onboarding/home` | home_widgets, user_modules | 2/2 | Local UI | onboarding/home (shared WidgetEditor) |
| A10 | You're ready | `/onboarding/complete` | profiles, onboarding_progress | 2/2 | Local UI | onboarding/complete, one write |
| A11 | Reset password | `/auth/reset` | auth.users, auth_events | 2/2 | Blocked | Needs Supabase Auth |
| A12 | Unlock Her Space | `/auth/unlock` | device_security, sessions | 1/2 | Local UI | lock.tsx Unlock, phone passcode or Face ID |
| A13 | Two-step verification | `/auth/mfa` | auth.users, auth_factors | 2/2 | Blocked | Needs Supabase Auth MFA |
| A14 | Set up two-step verification | `/settings/security/mfa` | auth_factors, audit_events | 2/2 | Blocked | Needs Supabase Auth MFA |

## Phase 1 / TOD

| ID | Screen | Route | Data contract | Schema | Status | Notes |
|---|---|---|---|---|---|---|
| T01 | Today | `/today` | events, tasks, routines, home_widgets | 4/4 | Local UI | today/index |
| T02 | My calendar | `/today/calendar` | events, recurrence_rules | 2/2 | Local UI | planner/calendar |
| T03 | Quick add | `/today/add` | user_modules, events, tasks | 3/3 | Local UI | add.tsx sheet |
| T04 | Create event | `/today/calendar/new` | events, event_links, reminders | 2/3 | Local UI | plan.tsx sheet |
| T05 | Day agenda | `/today/calendar/day` | events, tasks, routine_logs | 3/3 | Local UI | planner/day |
| T06 | Tasks and habits | `/today/tasks` | tasks, task_occurrences, habit_logs | 1/3 | Local UI | planner/tasks, habits by day |
| T07 | Task editor | `/today/tasks/edit` | tasks, recurrence_rules, reminders | 3/3 | Local UI | task.tsx sheet, undo on check-off |
| T08 | Notifications | `/today/inbox` | notifications, notification_reads | 1/2 | Local UI | today/inbox, built from local records |
| T09 | Global search | `/search` | search_index, user_modules | 1/2 | Local UI | search.tsx sheet |
| T10 | Customise Today | `/today/customise` | home_widgets | 1/1 | Local UI | today/customise |
| T11 | Daily note | `/today/reflection` | journal_entries | 1/1 | Local UI | entry.tsx with a prompt |

## Phase 1 / LIFE

| ID | Screen | Route | Data contract | Schema | Status | Notes |
|---|---|---|---|---|---|---|
| L01 | My Life | `/life` | user_modules, privacy_settings | 1/2 | Local UI | planner/index (Plan tab) |
| L02 | Manage spaces | `/life/spaces` | user_modules, consent_events | 2/2 | Local UI | spaces.tsx sheet |
| J01 | Journal | `/life/journal` | journal_entries, media | 2/2 | Local UI | journal/index (Journal tab) |
| J02 | Write entry | `/life/journal/edit` | journal_entries, journal_attachments | 1/2 | Local UI | entry.tsx (no draft autosave yet) |
| J03 | Entry detail | `/life/journal/:id` | journal_entries, journal_attachments | 1/2 | Local UI | journal/[id] |
| J04 | Voice journal | `/life/journal/record` | journal_attachments, media_jobs | 0/2 | Local UI | record.tsx, expo-audio |
| J05 | Mood history | `/life/journal/moods` | journal_entries, mood_logs | 2/2 | Local UI | journal/moods |
| L03 | Personal goals | `/life/goals` | goals, goal_milestones | 2/2 | Local UI | planner/goals |
| L04 | Goal editor | `/life/goals/edit` | goals, goal_milestones, reminders | 3/3 | Local UI | project.tsx sheet |

## Phase 1 / STYLE

| ID | Screen | Route | Data contract | Schema | Status | Notes |
|---|---|---|---|---|---|---|
| W01 | Wardrobe | `/style/wardrobe` | wardrobe_items, item_tags, media | 3/3 | Local UI | style/wardrobe |
| W02 | Add clothing | `/style/wardrobe/add` | media, media_jobs, wardrobe_items | 2/3 | Local UI | garment-add.tsx |
| W03 | Review and crop | `/style/wardrobe/review` | media, media_derivatives | 2/2 | Local UI | garment-review.tsx, rotate and centred crop |
| W04 | Clothing details | `/style/wardrobe/edit` | wardrobe_items, item_tags | 2/2 | Local UI | garment.tsx |
| W05 | Clothing item | `/style/wardrobe/:id` | wardrobe_items, outfit_items, wear_logs | 3/3 | Local UI | style/wardrobe/[id] |
| W06 | Wardrobe filters | `/style/wardrobe/filters` | wardrobe_items, item_tags | 2/2 | Local UI | filters.tsx |
| W07 | Outfit builder | `/style/outfits/new` | outfits, outfit_items | 2/2 | Local UI | outfit.tsx canvas (gestures untested on device) |
| W08 | Saved outfits | `/style/outfits` | outfits, outfit_items, media | 3/3 | Local UI | style/outfits |
| W09 | Outfit detail | `/style/outfits/:id` | outfits, outfit_items, wear_logs | 3/3 | Local UI | style/outfits/[id] |
| W10 | Outfit calendar | `/style/outfits/calendar` | outfit_plans, events, outfit_items | 3/3 | Local UI | style/outfits/calendar + outfit-plan.tsx |
| W11 | What can I wear? | `/style/outfits/suggest` | wardrobe_items, outfits, recommendation_events | 2/3 | Local UI | style/outfits/suggest, rule based |
| W12 | Wear history | `/style/wardrobe/insights` | wear_logs, wardrobe_items | 2/2 | Local UI | style/wardrobe/insights |
| W13 | Wishlist | `/style/wishlist` | wishlist_items, budgets | 1/2 | Local UI | style/wishlist |
| W14 | Wishlist editor | `/style/wishlist/edit` | wishlist_items, wardrobe_items | 2/2 | Local UI | wish.tsx sheet |
| W15 | Laundry and lending | `/style/wardrobe/availability` | wardrobe_items, item_status_events, reminders | 3/3 | Local UI | style/wardrobe/availability + availability.tsx |

## Phase 1 / BEAUTY

| ID | Screen | Route | Data contract | Schema | Status | Notes |
|---|---|---|---|---|---|---|
| B01 | Style | `/style` | user_modules, wardrobe_items, routines | 3/3 | Local UI | style/index |
| B02 | Beauty routines | `/style/beauty` | routines, routine_steps, routine_logs | 3/3 | Local UI | style/beauty |
| B03 | Routine editor | `/style/beauty/routines/edit` | routines, routine_steps, reminders | 3/3 | Local UI | routine.tsx sheet |
| B04 | Product shelf | `/style/beauty/products` | beauty_products, media | 2/2 | Local UI | style/beauty/products |
| B05 | Add product | `/style/beauty/products/edit` | beauty_products, media, reminders | 3/3 | Local UI | product.tsx sheet |
| B06 | Product detail | `/style/beauty/products/:id` | beauty_products, routine_steps | 2/2 | Local UI | style/beauty/products/[id] |
| B07 | Progress gallery | `/style/beauty/progress` | beauty_progress, media | 2/2 | Local UI | style/beauty/progress |
| B08 | Progress photo | `/style/beauty/progress/add` | beauty_progress, media | 2/2 | Local UI | progress-photo.tsx |
| B09 | Hair journey | `/style/hair` | hair_logs, hair_styles | 2/2 | Local UI | style/hair |
| B10 | Hair activity | `/style/hair/log` | hair_logs, beauty_products, reminders | 3/3 | Local UI | hair-log.tsx |
| B11 | Hairstyle inspiration | `/style/hair/inspiration` | hair_styles, media, saved_links | 2/3 | Local UI | style/hair/inspiration + hair-style.tsx |
| B12 | Beauty appointments | `/style/beauty/appointments` | events, bookings | 1/2 | Local UI | style/beauty/appointments |

## Phase 1 / SETTINGS

| ID | Screen | Route | Data contract | Schema | Status | Notes |
|---|---|---|---|---|---|---|
| Z01 | Profile and settings | `/settings` | profiles, preferences | 2/2 | Local UI | settings/index |
| Z02 | Account profile | `/settings/profile` | profiles, preferences, auth.users | 3/3 | Local UI | settings/profile |
| Z03 | Appearance and accessibility | `/settings/appearance` | preferences, device_preferences | 1/2 | Local UI | settings/appearance |
| Z04 | Notifications settings | `/settings/notifications` | notification_preferences, push_devices | 2/2 | Local UI | settings/notifications |
| Z05 | Security | `/settings/security` | sessions, device_security | 1/2 | Local UI | settings/security (app lock only) |
| Z06 | Active devices | `/settings/devices` | auth_sessions, device_registrations | 2/2 | Local UI | settings/devices, this phone only |
| Z07 | Privacy and consent | `/settings/privacy` | consents, privacy_settings, share_grants | 2/3 | Local UI | settings/privacy |
| Z08 | Shared access | `/settings/sharing` | share_grants, space_members, trusted_contacts | 1/3 | Local UI | settings/sharing, nothing shared yet |
| Z09 | Export my data | `/settings/export` | export_jobs, audit_events | 2/2 | Local UI | settings/export, JSON via share sheet |
| Z10 | Export status | `/settings/export/:id` | export_jobs, media | 2/2 | Local UI | settings/export/[id] |
| Z11 | Delete account | `/settings/delete` | deletion_jobs, audit_events | 2/2 | Local UI | settings/delete, erases this phone |
| Z12 | Deletion status | `/settings/deletion` | deletion_jobs, retention_events | 1/2 | Local UI | settings/deletion |
| Z13 | Membership | `/settings/membership` | entitlements, subscriptions | 0/2 | Local UI | settings/membership, nothing on sale |
| Z14 | Premium plans | `/settings/membership/plans` | subscriptions, entitlements, purchase_events | 0/3 | Local UI | settings/membership, no prices shown |
| Z15 | Help and support | `/settings/help` | help_content, support_tickets | 1/2 | Local UI | settings/help |
| Z16 | Support request | `/settings/help/contact` | support_tickets, support_attachments | 1/2 | Local UI | settings/contact |
| Z17 | Offline state | `/state/offline` | local_outbox, sync_conflicts | 0/2 | Local UI | Shared component OfflineState (ui.tsx) |
| Z18 | Sync conflict | `/state/conflict` | sync_conflicts, audit_events | 1/2 | Local UI | Shared component ConflictState (ui.tsx) |
| Z19 | Permission unavailable | `/state/permission` | device_permissions | 0/1 | Local UI | Shared component PermissionState (ui.tsx) |
| Z20 | Not available | `/state/not-found` | audit_events | 1/1 | Local UI | Shared component NotFoundState (ui.tsx) |
| Z21 | Empty content | `/state/empty` | user_modules | 1/1 | Local UI | Shared component Empty (ui.tsx) |
| Z22 | Loading content | `/state/loading` | query_cache | 0/1 | Local UI | Shared component LoadingState (ui.tsx) |
| Z23 | Something went wrong | `/state/error` | local_outbox, support_tickets | 1/2 | Local UI | Shared component ErrorState (ui.tsx) |

## Phase 2 / HEALTH

| ID | Screen | Route | Data contract | Schema | Status | Notes |
|---|---|---|---|---|---|---|
| H01 | Wellbeing overview | `/life/wellbeing` | user_modules, health_consents, health_logs | 1/3 | Not started |  |
| H02 | Health setup | `/life/wellbeing/setup` | health_consents, user_modules | 1/2 | Not started |  |
| H03 | Cycle overview | `/life/wellbeing/cycle` | cycle_records, cycle_predictions | 0/2 | Not started |  |
| H04 | Log period | `/life/wellbeing/cycle/log` | cycle_records, health_logs | 0/2 | Not started |  |
| H05 | Cycle calendar | `/life/wellbeing/cycle/calendar` | cycle_records, cycle_predictions, health_logs | 0/3 | Not started |  |
| H06 | Symptoms and mood | `/life/wellbeing/log` | health_logs, symptom_entries | 0/2 | Not started |  |
| H07 | Health history | `/life/wellbeing/history` | health_logs, cycle_records | 0/2 | Not started |  |
| H08 | Health record | `/life/wellbeing/record/:id` | health_logs, symptom_entries | 0/2 | Not started |  |
| H09 | Sleep journal | `/life/wellbeing/sleep` | sleep_logs | 0/1 | Not started |  |
| H10 | Sleep entry | `/life/wellbeing/sleep/log` | sleep_logs | 0/1 | Not started |  |
| H11 | Appointments and documents | `/life/wellbeing/records` | health_documents, health_appointments, media | 1/3 | Not started |  |
| H12 | Health appointment editor | `/life/wellbeing/appointments/edit` | health_appointments, reminders, health_documents | 1/3 | Not started |  |
| H13 | Menopause companion | `/life/wellbeing/menopause` | health_consents, health_logs, education_content | 0/3 | Not started |  |
| H14 | Health education | `/life/wellbeing/education` | education_content, content_versions | 0/2 | Not started |  |
| H15 | Education article | `/life/wellbeing/education/:id` | education_content, saved_content | 0/2 | Not started |  |

## Phase 2 / FIT

| ID | Screen | Route | Data contract | Schema | Status | Notes |
|---|---|---|---|---|---|---|
| F01 | Movement | `/life/movement` | workout_plans, workouts, recovery_logs | 0/3 | Not started |  |
| F02 | Plan movement | `/life/movement/plan/edit` | workout_plans, events | 1/2 | Not started |  |
| F03 | Session detail | `/life/movement/session/:id` | workout_plans, exercise_library | 0/2 | Not started |  |
| F04 | Active session | `/life/movement/active` | workout_sessions, session_intervals | 0/2 | Not started |  |
| F05 | Log activity | `/life/movement/log` | workout_sessions, workout_logs | 0/2 | Not started |  |
| F06 | Movement history | `/life/movement/history` | workout_logs, recovery_logs | 0/2 | Not started |  |
| F07 | Recovery check-in | `/life/movement/recovery` | recovery_logs | 0/1 | Not started |  |

## Phase 2 / MAT

| ID | Screen | Route | Data contract | Schema | Status | Notes |
|---|---|---|---|---|---|---|
| M01 | Motherhood setup | `/life/motherhood/setup` | family_members, health_consents, child_profiles | 0/3 | Not started |  |
| M02 | Pregnancy home | `/life/motherhood/pregnancy` | pregnancy_profiles, health_appointments | 0/2 | Not started |  |
| M03 | Pregnancy timeline | `/life/motherhood/pregnancy/timeline` | pregnancy_profiles, pregnancy_logs | 0/2 | Not started |  |
| M04 | Pregnancy entry | `/life/motherhood/pregnancy/log` | pregnancy_logs, media, share_grants | 2/3 | Not started |  |
| M05 | Baby preparation | `/life/motherhood/preparation` | checklists, checklist_items | 0/2 | Not started |  |
| M06 | Baby profile | `/life/motherhood/baby/edit` | child_profiles, family_members, media | 1/3 | Not started |  |
| M07 | Baby home | `/life/motherhood/baby/:id` | child_profiles, care_logs, baby_milestones | 0/3 | Not started |  |
| M08 | Baby care log | `/life/motherhood/baby/log` | care_logs, family_members | 0/2 | Not started |  |
| M09 | Milestone album | `/life/motherhood/baby/milestones` | baby_milestones, media, share_grants | 2/3 | Not started |  |
| M10 | Add milestone | `/life/motherhood/baby/milestones/edit` | baby_milestones, media, share_grants | 2/3 | Not started |  |
| M11 | Postpartum journal | `/life/motherhood/postpartum` | journal_entries, health_logs, health_consents | 1/3 | Not started |  |
| M12 | Life transition | `/life/motherhood/transition` | pregnancy_profiles, user_modules, reminders | 2/3 | Not started |  |

## Phase 2 / FAMILY

| ID | Screen | Route | Data contract | Schema | Status | Notes |
|---|---|---|---|---|---|---|
| Y01 | Family space | `/life/family` | spaces, space_members, shared_tasks | 0/3 | Not started |  |
| Y02 | Invite household member | `/life/family/invite` | space_invites, space_members | 0/2 | Not started |  |
| Y03 | Members and access | `/life/family/members` | spaces, space_members, share_grants | 1/3 | Not started |  |
| Y04 | Shared calendar | `/life/family/calendar` | events, space_members, event_links | 1/3 | Not started |  |
| Y05 | Household tasks | `/life/family/tasks` | shared_tasks, task_occurrences, space_members | 0/3 | Not started |  |
| Y06 | Assign a task | `/life/family/tasks/edit` | shared_tasks, reminders | 1/2 | Not started |  |
| Y07 | Shared shopping list | `/life/family/shopping` | checklists, checklist_items, space_members | 0/3 | Not started |  |
| Y08 | Shopping item editor | `/life/family/shopping/edit` | checklist_items | 0/1 | Not started |  |
| Y09 | Accept an invitation | `/join/:token` | space_invites, space_members | 0/2 | Not started |  |

## Phase 2 / REL

| ID | Screen | Route | Data contract | Schema | Status | Notes |
|---|---|---|---|---|---|---|
| R01 | Relationships | `/life/relationships` | spaces, space_members, relationship_settings | 0/3 | Not started |  |
| R02 | Partner connection | `/life/relationships/connect` | space_invites, space_members, share_grants | 1/3 | Not started |  |
| R03 | Relationship check-in | `/life/relationships/check-in` | relationship_checkins, share_grants | 1/2 | Not started |  |
| R04 | Check-in together | `/life/relationships/check-in/:id` | relationship_checkins, share_grants | 1/2 | Not started |  |
| R05 | Conversation prompts | `/life/relationships/prompts` | conversation_prompts, saved_content | 0/2 | Not started |  |
| R06 | Date planner | `/life/relationships/dates/new` | events, event_links, share_grants | 2/3 | Not started |  |
| R07 | Shared milestones | `/life/relationships/milestones` | relationship_milestones, media, share_grants | 2/3 | Not started |  |
| R08 | Shared goal editor | `/life/relationships/goals/edit` | goals, goal_milestones, space_members | 2/3 | Not started |  |

## Phase 2 / MONEY

| ID | Screen | Route | Data contract | Schema | Status | Notes |
|---|---|---|---|---|---|---|
| N01 | Money | `/life/money` | financial_accounts, transactions, budgets | 0/3 | Not started |  |
| N02 | Add transaction | `/life/money/transactions/edit` | transactions, financial_accounts, media | 1/3 | Not started |  |
| N03 | Transactions | `/life/money/transactions` | transactions | 0/1 | Not started |  |
| N04 | Transaction detail | `/life/money/transactions/:id` | transactions, media, order_links | 1/3 | Not started |  |
| N05 | Budgets | `/life/money/budgets` | budgets, transactions | 0/2 | Not started |  |
| N06 | Budget editor | `/life/money/budgets/edit` | budgets, budget_periods | 0/2 | Not started |  |
| N07 | Savings goals | `/life/money/savings` | savings_goals, savings_contributions | 0/2 | Not started |  |
| N08 | Savings goal editor | `/life/money/savings/edit` | savings_goals, savings_contributions | 0/2 | Not started |  |
| N09 | Subscriptions and bills | `/life/money/bills` | bills, reminders, transactions | 1/3 | Not started |  |
| N10 | Bill editor | `/life/money/bills/edit` | bills, bill_occurrences | 0/2 | Not started |  |
| N11 | Money insights | `/life/money/insights` | transactions, budgets | 0/2 | Not started |  |
| N12 | Financial learning | `/life/money/learn` | education_content, content_versions | 0/2 | Not started |  |

## Phase 2 / SAFETY

| ID | Screen | Route | Data contract | Schema | Status | Notes |
|---|---|---|---|---|---|---|
| S01 | Safety centre | `/safety` | trusted_contacts, safety_sessions, safety_settings | 0/3 | Not started |  |
| S02 | Trusted contacts | `/safety/contacts` | trusted_contacts, contact_invites | 0/2 | Not started |  |
| S03 | Start safety check-in | `/safety/check-in/start` | safety_sessions, trusted_contacts, alert_jobs | 0/3 | Not started |  |
| S04 | Active check-in | `/safety/check-in/active` | safety_sessions, safety_events, alert_jobs | 0/3 | Not started |  |
| S05 | Check-in complete | `/safety/check-in/complete` | safety_sessions, safety_events | 0/2 | Not started |  |
| S06 | Location sharing | `/safety/location` | location_sessions, location_points, share_grants | 1/3 | Not started |  |
| S07 | Invite trusted contact | `/safety/contacts/invite` | contact_invites, trusted_contacts | 0/2 | Not started |  |
| S08 | Missed check-in | `/safety/check-in/missed` | safety_sessions, alert_attempts, safety_events | 0/3 | Not started |  |
| S09 | Safety permissions | `/safety/settings` | safety_settings, location_sessions, consents | 1/3 | Not started |  |
| S10 | Trusted contact alert | `/safety/contact/:token` | safety_sessions, alert_attempts, trusted_contacts | 0/3 | Not started |  |
| S11 | Emergency resources | `/safety/resources` | regional_resources, safety_settings | 0/2 | Not started |  |
| S12 | Accept trusted contact | `/safety/contact-invite/:token` | contact_invites, trusted_contacts | 0/2 | Not started |  |

## Phase 3 / SOCIAL

| ID | Screen | Route | Data contract | Schema | Status | Notes |
|---|---|---|---|---|---|---|
| C01 | Connect | `/connect` | social_profiles, friendships, communities | 0/3 | Not started |  |
| C02 | Public profile editor | `/connect/profile/edit` | social_profiles, social_interests, media | 1/3 | Not started |  |
| C03 | Find friends | `/connect/discover` | social_profiles, discovery_preferences, blocks | 0/3 | Not started |  |
| C04 | Friend profile | `/connect/people/:id` | social_profiles, friend_requests, blocks | 0/3 | Not started |  |
| C05 | Friend requests | `/connect/requests` | friend_requests, friendships | 0/2 | Not started |  |
| C06 | My friends | `/connect/friends` | friendships, blocks | 0/2 | Not started |  |
| C07 | Messages | `/connect/messages` | conversations, conversation_members, messages | 0/3 | Not started |  |
| C08 | Conversation | `/connect/messages/:id` | conversations, messages, moderation_reports | 0/3 | Not started |  |
| C09 | Communities | `/connect/communities` | communities, community_members | 0/2 | Not started |  |
| C10 | Community detail | `/connect/communities/:id` | communities, community_members, posts | 0/3 | Not started |  |
| C11 | Create post | `/connect/posts/new` | posts, post_media, moderation_queue | 0/3 | Not started |  |
| C12 | Post and replies | `/connect/posts/:id` | posts, comments, reactions, reports | 0/4 | Not started |  |
| C13 | Report or block | `/connect/report` | reports, blocks, moderation_queue | 0/3 | Not started |  |
| C14 | Create community | `/connect/communities/new` | communities, community_members, moderation_queue | 0/3 | Not started |  |

## Phase 3 / TRIP

| ID | Screen | Route | Data contract | Schema | Status | Notes |
|---|---|---|---|---|---|---|
| P01 | My trips | `/life/trips` | trips, trip_members | 0/2 | Not started |  |
| P02 | Trip setup | `/life/trips/new` | trips, spaces, trip_members | 0/3 | Not started |  |
| P03 | Trip overview | `/life/trips/:id` | trips, trip_members, trip_sections | 0/3 | Not started |  |
| P04 | Itinerary | `/life/trips/:id/itinerary` | trip_activities, events | 1/2 | Not started |  |
| P05 | Trip activity editor | `/life/trips/:id/activity/edit` | trip_activities, events, event_links | 1/3 | Not started |  |
| P06 | Packing and outfits | `/life/trips/:id/packing` | checklists, checklist_items, outfit_plans | 1/3 | Not started |  |
| P07 | Trip expenses | `/life/trips/:id/expenses` | trip_expenses, expense_splits, settlements | 0/3 | Not started |  |
| P08 | Split expense editor | `/life/trips/:id/expenses/edit` | trip_expenses, expense_splits | 0/2 | Not started |  |
| P09 | Trip album | `/life/trips/:id/album` | trip_media, media, share_grants | 2/3 | Not started |  |
| P10 | Trip members | `/life/trips/:id/members` | trip_members, space_invites, share_grants | 1/3 | Not started |  |

## Phase 3 / EVENTS

| ID | Screen | Route | Data contract | Schema | Status | Notes |
|---|---|---|---|---|---|---|
| E01 | Occasions | `/life/occasions` | occasions, events | 1/2 | Not started |  |
| E02 | Create occasion | `/life/occasions/edit` | occasions, events, spaces | 1/3 | Not started |  |
| E03 | Occasion overview | `/life/occasions/:id` | occasions, guest_invites, occasion_tasks | 0/3 | Not started |  |
| E04 | Guest list | `/life/occasions/:id/guests` | guest_invites, rsvps | 0/2 | Not started |  |
| E05 | Invitation editor | `/life/occasions/:id/invite` | guest_invites, share_tokens | 0/2 | Not started |  |
| E06 | Invitation and RSVP | `/invite/:token` | guest_invites, rsvps | 0/2 | Not started |  |
| E07 | Occasion checklist | `/life/occasions/:id/tasks` | occasion_tasks, task_occurrences | 0/2 | Not started |  |
| E08 | Occasion budget | `/life/occasions/:id/budget` | occasion_budgets, transactions | 0/2 | Not started |  |
| E09 | Suppliers and inspiration | `/life/occasions/:id/suppliers` | supplier_saves, media, provider_profiles | 1/3 | Not started |  |

## Phase 3 / EXPLORE

| ID | Screen | Route | Data contract | Schema | Status | Notes |
|---|---|---|---|---|---|---|
| X01 | Explore | `/explore` | provider_profiles, listings, events, saved_content | 1/4 | Not started |  |
| X02 | Find beauty services | `/explore/beauty` | provider_profiles, services, reviews | 0/3 | Not started |  |
| X03 | Provider profile | `/explore/providers/:id` | provider_profiles, services, availability_rules, reviews | 0/4 | Not started |  |
| X04 | Service detail | `/explore/services/:id` | services, price_versions, provider_policies | 0/3 | Not started |  |
| X05 | Choose time | `/explore/booking/time` | availability_rules, booking_holds, bookings | 0/3 | Not started |  |
| X06 | Review booking | `/explore/booking/review` | bookings, booking_holds, payment_intents | 0/3 | Not started |  |
| X07 | Booking confirmation | `/explore/booking/complete` | bookings, event_links, notifications | 1/3 | Not started |  |
| X08 | Booking details | `/explore/bookings/:id` | bookings, booking_events, payments | 0/3 | Not started |  |
| X09 | My bookings | `/explore/bookings` | bookings, booking_events | 0/2 | Not started |  |
| X10 | Leave a review | `/explore/reviews/new` | reviews, bookings, reports | 0/3 | Not started |  |
| X11 | Local events | `/explore/events` | public_events, saved_content | 0/2 | Not started |  |
| X12 | Public event detail | `/explore/events/:id` | public_events, event_links | 0/2 | Not started |  |
| X13 | Cancel or reschedule | `/explore/bookings/:id/change` | booking_events, bookings, refunds | 0/3 | Not started |  |

## Phase 3 / MARKET

| ID | Screen | Route | Data contract | Schema | Status | Notes |
|---|---|---|---|---|---|---|
| K01 | Pre-loved marketplace | `/explore/market` | listings, listing_media, seller_profiles | 0/3 | Not started |  |
| K02 | Listing detail | `/explore/market/:id` | listings, listing_media, seller_profiles | 0/3 | Not started |  |
| K03 | Marketplace conversation | `/explore/market/chat/:id` | conversations, messages, listings | 0/3 | Not started |  |
| K04 | Create listing | `/explore/market/sell` | listings, listing_media, wardrobe_items | 1/3 | Not started |  |
| K05 | Preview listing | `/explore/market/preview` | listings, moderation_queue | 0/2 | Not started |  |
| K06 | My listings | `/explore/market/my-listings` | listings, listing_events | 0/2 | Not started |  |
| K07 | Order review | `/explore/market/order/review` | orders, order_items, payment_intents | 0/3 | Not started |  |
| K08 | Order and fulfilment | `/explore/market/orders/:id` | orders, order_events, disputes | 0/3 | Not started |  |
| K09 | My orders | `/explore/market/orders` | orders, order_events, disputes | 0/3 | Not started |  |
| K10 | Saved listings | `/explore/market/saved` | saved_listings, listings | 0/2 | Not started |  |
| K11 | Dispute or return | `/explore/market/orders/:id/dispute` | disputes, dispute_events, media | 1/3 | Not started |  |
| K12 | Rental or exchange terms | `/explore/market/terms` | orders, rental_reservations, order_terms | 0/3 | Not started |  |

## Phase 3 / CAREER

| ID | Screen | Route | Data contract | Schema | Status | Notes |
|---|---|---|---|---|---|---|
| D01 | Career space | `/life/career` | professional_profiles, career_goals | 0/2 | Not started |  |
| D02 | Professional profile | `/life/career/profile` | professional_profiles, skills, portfolios | 0/3 | Not started |  |
| D03 | Mentorship discovery | `/life/career/mentors` | professional_profiles, mentorship_preferences | 0/2 | Not started |  |
| D04 | Mentorship request | `/life/career/mentors/:id` | mentorship_requests, conversations | 0/2 | Not started |  |
| D05 | Opportunities | `/life/career/opportunities` | opportunity_posts, saved_content | 0/2 | Not started |  |
| D06 | Opportunity detail | `/life/career/opportunities/:id` | opportunity_posts, saved_content | 0/2 | Not started |  |

## Phase 4 / BUSINESS

| ID | Screen | Route | Data contract | Schema | Status | Notes |
|---|---|---|---|---|---|---|
| Q01 | Business home | `/business` | businesses, business_members, bookings, invoices | 0/4 | Not started |  |
| Q02 | Business setup | `/business/setup` | businesses, business_members, provider_profiles | 0/3 | Not started |  |
| Q03 | Business services | `/business/services` | services, price_versions, provider_profiles | 0/3 | Not started |  |
| Q04 | Business bookings | `/business/bookings` | bookings, booking_events, business_members | 0/3 | Not started |  |
| Q05 | Service editor | `/business/services/edit` | services, price_versions | 0/2 | Not started |  |
| Q06 | Availability editor | `/business/availability` | availability_rules, availability_exceptions | 0/2 | Not started |  |
| Q07 | Clients | `/business/clients` | business_clients, business_members | 0/2 | Not started |  |
| Q08 | Client record | `/business/clients/:id` | business_clients, bookings, invoices | 0/3 | Not started |  |
| Q09 | Invoices | `/business/invoices` | invoices, invoice_lines, payments | 0/3 | Not started |  |
| Q10 | Invoice editor | `/business/invoices/edit` | invoices, invoice_lines, tax_configs | 0/3 | Not started |  |
| Q11 | Invoice detail | `/business/invoices/:id` | invoices, invoice_versions, payments | 0/3 | Not started |  |
| Q12 | Inventory | `/business/inventory` | inventory_items, stock_movements | 0/2 | Not started |  |
| Q13 | Stock adjustment | `/business/inventory/edit` | inventory_items, stock_movements | 0/2 | Not started |  |
| Q14 | Business income | `/business/finance` | business_ledger, invoices, payments | 0/3 | Not started |  |
| Q15 | Business team and settings | `/business/settings` | business_members, business_invites, provider_profiles | 0/3 | Not started |  |

## Phase 4 / ASSIST

| ID | Screen | Route | Data contract | Schema | Status | Notes |
|---|---|---|---|---|---|---|
| I01 | Her Space assistant | `/assistant` | assistant_sessions, assistant_scopes | 0/2 | Not started |  |
| I02 | Assistant result | `/assistant/result/:id` | assistant_runs, assistant_proposals, wardrobe_items | 1/3 | Not started |  |
| I03 | Review assistant action | `/assistant/review/:id` | assistant_proposals, audit_events | 1/2 | Not started |  |
| I04 | Assistant privacy | `/assistant/privacy` | assistant_scopes, consents, assistant_sessions | 1/3 | Not started |  |

## Phase 4 / OPS

| ID | Screen | Route | Data contract | Schema | Status | Notes |
|---|---|---|---|---|---|---|
| O01 | Operations overview | `/ops` | ops_roles, moderation_queue, audit_events | 1/3 | Not started |  |
| O02 | Reports | `/ops/reports` | reports, moderation_queue, case_assignments | 0/3 | Not started |  |
| O03 | :id | `/ops/reports/:id` | moderation_actions, reports, appeals | 0/3 | Not started |  |
| O04 | Providers | `/ops/providers` | provider_verifications, provider_profiles | 0/2 | Not started |  |
| O05 | Listings | `/ops/listings` | listings, moderation_actions, appeals | 0/3 | Not started |  |
| O06 | Disputes | `/ops/disputes` | disputes, dispute_events, payments | 0/3 | Not started |  |
| O07 | Support | `/ops/support` | support_tickets, support_events, audit_events | 2/3 | Not started |  |
| O08 | Audit | `/ops/audit` | audit_events, job_runs, feature_flags | 2/3 | Not started |  |
| O09 | Appeals | `/ops/appeals` | appeals, moderation_actions, audit_events | 1/3 | Not started |  |
