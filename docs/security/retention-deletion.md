# Data retention and deletion

Draft. The periods marked **proposed** need your decision and a legal review for each country Her Space launches in.

## On the phone (today)

| Data | Kept until | Removal |
|---|---|---|
| Records (database) | The person deletes them, or uses Erase everything | Row deleted with `secure_delete`; `VACUUM` after a full erase |
| Photos and voice notes | Their record is deleted | File removed from the app folder |
| Export file | The share sheet closes | Deleted from the cache |
| Scheduled reminders | The record or its reminder is removed | Cancelled with the record id |
| App lock and database key | App deleted | Keychain item stays until iOS removes it with the app's data |

## On the server (designed)

| Data | Retention | Notes |
|---|---|---|
| Personal records and media | Until deleted by the owner or account deletion | Owner rows cascade from `auth.users` |
| Account deletion grace | 14 days | Built in `request_account_deletion()` |
| Data export files | 7 days after ready (**proposed**) | Then `expired` and the object removed |
| Notifications | 90 days (**proposed**) | |
| Audit events | 1 year (**proposed**) | Kept after account deletion with `owner_id` set to null; holds ids and actions, not content |
| Consent events | Life of the account, then 1 year (**proposed**) | Proof of what was agreed |
| Support tickets | 2 years after closing (**proposed**) | |
| Share grants | Deleted with either account | Cascades from both users |
| Backups | 30 days (**proposed**) | Deleted data leaves backups only when they expire; the privacy notice must say so |

## Account deletion steps (worker, not built)

1. Revoke every session and push token.
2. Delete storage objects under `<owner_id>/` in every bucket.
3. Delete the auth user; owned rows cascade.
4. End grants in both directions (cascade).
5. Mark the job `completed`; keep the audit row.
