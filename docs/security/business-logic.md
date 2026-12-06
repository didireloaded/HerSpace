# Business logic specification

Each operation lists the fields the spec requires. Phase 1 operations are specified below. Modules from Phase 2 to 4 are not specified yet; each needs a section here before it is built.

## Shared rules for personal records

Applies to events, tasks, goals, journal, moods, wardrobe, outfits, wishlist, routines, products, progress photos and hair records.

| Field | Rule |
|---|---|
| Preconditions | Signed in. On the phone today: app unlocked |
| Authorised actors | Owner only |
| Input schema | `packages/validation` on the phone; table check constraints on the server (lengths, enums, date order, money in integer minor units) |
| Business rules | References stay inside one account (composite foreign keys). Clothing used in an outfit cannot be deleted until removed from it |
| Database operations | Single-row insert, update or delete under owner RLS |
| State transitions | None, except availability on clothing ([state-machines.md](state-machines.md)) |
| Success | The saved row with its new `revision` |
| Failure | 400/422 invalid input, 403 not owner, 409 stale `revision` or repeated `client_op_id` |
| Side effects | Reminder rescheduled (on the phone) |
| Background jobs | Derived media (thumbnails, cut-outs) for photos, behind flags |
| Audit | No, routine edits are not audited |
| Offline | Queued with operation id, resource id, expected revision, timestamp, status, retry count. Server revalidates on sync; conflicts shown, never silently overwritten (sync not built) |
| Security tests | rls.test.ts cross-account isolation, owner lock, revision, idempotency |

## Operations

### Check off a task or habit

- Actors: owner. Input: task id, day.
- Rules: a one-off task flips `done`; a habit records the day in `doneDates` so each day is separate. Undo restores the exact previous value.
- Failure: record missing or stale. Offline: works locally today.

### Request a data export

- Actors: owner. Preconditions: no open export, none in the last hour.
- DB: insert `export_jobs` row, status `requested`. Audit: `export.requested`.
- Failure: 429 when rate limited. Job: build a zip in `data-exports/<owner>/`, set `ready` with an expiry (worker not built).
- On the phone today: a JSON file is built locally and handed to the share sheet, then deleted from the cache.

### Delete account

- Actors: owner. Preconditions: reauthentication (needs Supabase Auth).
- DB: one `scheduled` deletion 14 days out; repeat calls return the same job. Cancel moves it to `cancelled`. Audit both.
- Job: at `scheduled_for`, revoke sessions, delete storage, delete the user (not built).
- On the phone today: typed confirmation, then all rows erased with secure delete, reminders cancelled, media files removed.

### Invite someone to see my calendar

- Preconditions: `sharing.calendar` flag on; expiry, if any, in the future; no live grant for the same person and scope.
- Actors: owner. Input: grantee id, scope (`calendar.view` only), optional expiry.
- DB: insert `pending` grant; close any expired live grant first. Audit: `share.invite`.
- Failure: 403 flag off or not signed in, 409 live grant exists, 400 bad expiry or scope.

### Accept or decline an invitation

- Actors: the grantee only. Preconditions: grant `pending` and unexpired.
- DB: status to `active` or `declined`, `responded_at` set. Audit: `share.accept` or `share.decline`.
- Failure: 404 for anyone else or an ended invitation (same message, so ids cannot be probed).

### End sharing

- Actors: owner or grantee. DB: status to `revoked`. Audit: `share.revoke`.
- Effect: the next `shared_calendar` call fails. Copies the grantee already saved are not recalled; the UI must say so.

### Read a shared calendar

- Actors: grantee with an active, unexpired grant. Input: owner id, range up to 93 days.
- Output: id, kind, title, start, end, all-day. Never notes, location or recurrence.
- Failure: 403 no access, 400 range.

### Lock and unlock the app

- On launch and on return from the background when App lock is on.
- Uses the phone's own biometrics or passcode. Protects local access only; it never replaces server authentication.

### Record consent

- Append-only `consent_events`; the current state is the latest row per purpose. Onboarding saves all choices in one write. Optional purposes default to off.

## Not yet specified

Wellbeing, fitness, motherhood, household, relationships, finances, friendships and communities, travel, occasions, discovery and bookings, marketplace, career, business, safety, assistant and administration.
