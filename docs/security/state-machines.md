# State machines

Every status change in these machines is made by a server function or trigger, never by a client writing the status column. Invalid transitions are rejected in the database.

## Share grant (`share_grants.status`)

Enforced by the trigger `private.share_grant_transition`. Tested in `supabase/tests/security.test.ts`.

```mermaid
stateDiagram-v2
  [*] --> pending: invite_share (owner)
  pending --> active: respond_share accept (grantee, before expiry)
  pending --> declined: respond_share decline (grantee)
  pending --> revoked: revoke_share (either side), or re-invite after expiry
  active --> revoked: revoke_share (either side), or re-invite after expiry
  declined --> [*]
  revoked --> [*]
```

- Expiry is not a stored state: `has_grant()` treats an `active` grant past `expires_at` as no access. Re-inviting closes the expired row as `revoked`.
- Grantee, scope and expiry are fixed once the grant exists.
- At most one `pending` or `active` grant per owner, grantee and scope.

## Data export (`export_jobs.status`)

```mermaid
stateDiagram-v2
  [*] --> requested: request_data_export (one open, max one per hour)
  requested --> processing: worker
  processing --> ready: worker writes data-exports/<owner>/...
  processing --> failed: worker
  ready --> expired: worker after the download window
```

The worker is not written. Transitions other than `requested` are not yet enforced by a trigger; add one with the worker.

## Account deletion (`deletion_jobs.status`)

```mermaid
stateDiagram-v2
  [*] --> scheduled: request_account_deletion (14-day grace, one open)
  scheduled --> cancelled: cancel_account_deletion
  scheduled --> processing: worker at scheduled_for
  processing --> completed: worker
  processing --> failed: worker, retried
```

The worker is not written. It must revoke all sessions, delete storage objects, delete the auth user (cascading owned rows) and keep only the audit rows the retention rules allow.

## Clothing availability (`item_status_events.status`, local `Garment.status`)

`available`, `laundry`, `lent`, `repair`, `stored`, plus `archived` on the phone. Any state can move to any other; each change is recorded as an event so history survives. A `lent` item with a return date schedules a local reminder.

## Still to design (later phases)

Bookings, orders, listings, payments, rentals, subscriptions, invitations to households and communities, safety sessions and disputes. Each needs a diagram here and a database-enforced transition table before its module ships.
