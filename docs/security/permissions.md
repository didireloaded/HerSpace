# Permissions, roles and API authorisation

## Roles

| Role | How someone gets it | Exists today |
|---|---|---|
| Anonymous (`anon`) | No sign-in | Yes. No table or RPC access at all |
| Owner (`authenticated`, `auth.uid() = owner_id`) | Signs in | Yes |
| Grantee | Owner invites them to a scope; they accept | Yes in the database, behind the `sharing.calendar` flag |
| Caregiver | Owner authorises them for a child or health record | No, Phase 2 |
| Household member | Joins a household with a role | No, Phase 2 |
| Business staff | Added by a business owner with a role | No, Phase 4 |
| Moderator | Staff with MFA, scoped to reports | No, Phase 4 |
| Administrator | Staff with MFA, least privilege, every action audited | No, Phase 4. No default access to journals, health, finances or locations |
| Server (`service_role`, Edge Functions, workers) | Backend secret | Used only by jobs: reminders, derived media, exports, deletion |

## Phase 1 permission matrix

| Data | Owner | Grantee with an accepted grant | Any other signed-in user | Anonymous | Server |
|---|---|---|---|---|---|
| profiles, preferences, user_modules, home_widgets, onboarding_answers | read, update | none | none | none | create on sign-up |
| events | full CRUD | `calendar.view`: id, kind, title, start, end, all-day through `shared_calendar()`. No notes, location or recurrence. No writes | none | none | reminders |
| tasks, goals, wardrobe, beauty, hair | full CRUD | none | none | none | reminders, derived media |
| journal_entries, mood_logs, beauty_progress | full CRUD | none, and no scope exists to grant it | none | none | none |
| consent_events | read, append | none | none | none | none |
| share_grants | read own; invite, revoke through RPCs | read grants to them; accept, decline, leave through RPCs | none | none | none |
| notifications | read, delete, mark read through RPC | none | none | none | create |
| export_jobs, deletion_jobs | read; request through RPC | none | none | none | status changes |
| audit_events | read own | none | none | none | append only |
| support_tickets | read, open | none | none | none | status, replies |
| storage `<owner_id>/...` | read, upload, delete | none | none | none | cut-outs, thumbnails, exports |
| modules, feature_flags | read | read | read | none | manage |

Rules that apply everywhere:

- `owner_id` defaults to the caller and cannot be changed after insert (`private.lock_owner`).
- Child rows carry `owner_id` and use composite foreign keys `(id, owner_id)`, so a record cannot point at another account's record even with a guessed id.
- Grants are read-only in Phase 1. A grantee can never update or delete the owner's records.

## API authorisation matrix

Every callable function in `public`. "Runs as owner" means `security definer`: the function checks the caller itself, then acts with table-owner rights. All of them pin `search_path` to empty.

| Function | Anonymous | Signed-in | Checks inside | Audited |
|---|---|---|---|---|
| `mark_notification_read(id)` | denied | yes | only the caller's own notification | no |
| `request_data_export()` | denied | yes | one open export; at most one per hour | yes |
| `request_account_deletion()` | denied | yes | one scheduled deletion; 14-day grace | yes |
| `cancel_account_deletion()` | denied | yes | only the caller's own scheduled deletion | yes |
| `invite_share(grantee, scope, expires_at)` | denied | yes | flag on; scope allowed; expiry in the future; not yourself; one live grant per person and scope | yes |
| `respond_share(id, accept)` | denied | yes | caller is the grantee; grant still pending and unexpired | yes |
| `revoke_share(id)` | denied | yes | caller is owner or grantee; grant pending or active | yes |
| `shared_calendar(owner, from, to)` | denied | yes | active, unexpired grant for `calendar.view`; range up to 93 days | no |

Direct table access (PostgREST) follows the RLS policies in [rls-inventory.md](rls-inventory.md). Tables with RLS on and no write policy (notifications, jobs, audit_events, share_grants) can only be changed by the functions above or by server jobs.

## Error conventions

The HTTP codes in spec section 19 map from Postgres error codes when the API layer exists:

| Postgres code | Raised when | HTTP |
|---|---|---|
| `42501` insufficient_privilege, RLS violation | not signed in, not allowed, owner change | 401 or 403 |
| `P0002` no_data_found | grant or job not found for this caller | 404 |
| `22023` invalid_parameter_value, check violations | bad range, bad transition, invalid input | 400 or 422 |
| `23505` unique_violation | duplicate operation, a live grant already exists | 409 |
| `0A000` feature_not_supported | feature flag off | 403 |
| `P0001` raise_exception | rate limit on export | 429 |

Messages say what to do next and never include SQL, stack traces or another person's data. The `not found` wording is the same whether a record does not exist or belongs to someone else, so ids cannot be probed.
