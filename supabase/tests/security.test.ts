import assert from 'node:assert/strict'
import { before, describe, test } from 'node:test'
import type { PGlite } from '@electric-sql/pglite'
import { A, as, B, createUser, freshDatabase } from './harness.ts'

// Acceptance tests from the security spec (section 21) that the database alone can prove.
// Each test names the requirement it covers.

const C = '00000000-0000-4000-8000-00000000000c'
let db: PGlite

const rows = async (sql: string, params: unknown[] = []) => (await db.query(sql, params)).rows as Record<string, unknown>[]
const one = async (sql: string, params: unknown[] = []) => (await rows(sql, params))[0]!

const day = (offset: number) => new Date(Date.UTC(2026, 11, 6 + offset, 9)).toISOString()
const range = [day(-30), day(30)]

before(async () => {
  db = await freshDatabase()
  for (const id of [A, B, C]) await createUser(db, id)
  await as(db, A, () =>
    db.query(
      `insert into public.events (title, starts_at, location, notes) values ('Dentist', $1, 'Main Street clinic', 'Ask about the crown')`,
      [day(1)],
    ),
  )
})

describe('data classification', () => {
  test('every table in public has a data class', async () => {
    assert.deepEqual(await rows('select * from private.unclassified_tables()'), [])
  })

  test('every table in public has row level security forced, so the owner gets no bypass', async () => {
    const loose = await rows(`
      select c.relname from pg_class c join pg_namespace n on n.oid = c.relnamespace
      where n.nspname = 'public' and c.relkind = 'r' and not c.relforcerowsecurity`)
    assert.deepEqual(loose, [])
  })

  test('the journal, moods and progress photos are classed highly sensitive', async () => {
    const classes = await rows(
      `select table_name, class from private.data_classification
       where table_name in ('journal_entries', 'mood_logs', 'beauty_progress') order by 1`,
    )
    assert.ok(classes.every((r) => r.class === 'highly_sensitive'))
    assert.equal(classes.length, 3)
  })

  test('signed-in users cannot read the register or call private helpers', async () => {
    await assert.rejects(as(db, A, () => db.query('select * from private.data_classification')), /permission denied/)
    await assert.rejects(as(db, A, () => db.query(`select private.has_grant($1, 'calendar.view')`, [B])), /permission denied/)
  })
})

describe('sharing is off until the feature flag is switched on', () => {
  test('an invitation is refused while sharing.calendar is off', async () => {
    await assert.rejects(as(db, A, () => db.query(`select public.invite_share($1, 'calendar.view')`, [B])), /not available yet/)
  })
})

describe('explicit, scoped, revocable sharing', () => {
  let grantId = ''

  before(async () => {
    await db.query(`update public.feature_flags set enabled = true where key = 'sharing.calendar'`)
  })

  test('User A cannot retrieve User B’s private records (no grant, no calendar)', async () => {
    await assert.rejects(
      as(db, B, () => db.query('select * from public.shared_calendar($1, $2, $3)', [A, ...range])),
      /no access/,
    )
    assert.equal((await as(db, B, () => rows('select * from public.events'))).length, 0)
  })

  test('nobody can write a grant row directly, even for themselves', async () => {
    await assert.rejects(
      as(db, B, () => db.query(`insert into public.share_grants (owner_id, grantee_id, scope, status) values ($1, $2, 'calendar.view', 'active')`, [A, B])),
      /permission denied/,
    )
  })

  test('highly sensitive scopes cannot be granted', async () => {
    await assert.rejects(as(db, A, () => db.query(`select public.invite_share($1, 'journal.view')`, [B])), /not available yet|check constraint/)
  })

  test('a pending invitation gives no access', async () => {
    grantId = (await as(db, A, () => one(`select public.invite_share($1, 'calendar.view') as id`, [B]))).id as string
    await assert.rejects(
      as(db, B, () => db.query('select * from public.shared_calendar($1, $2, $3)', [A, ...range])),
      /no access/,
    )
  })

  test('only the invited person can accept', async () => {
    await assert.rejects(as(db, C, () => db.query('select public.respond_share($1, true)', [grantId])), /not found/)
    await assert.rejects(as(db, A, () => db.query('select public.respond_share($1, true)', [grantId])), /not found/)
  })

  test('an accepted grant shows time and title only, never notes or location', async () => {
    await as(db, B, () => db.query('select public.respond_share($1, true)', [grantId]))
    const shared = await as(db, B, () => rows('select * from public.shared_calendar($1, $2, $3)', [A, ...range]))
    assert.equal(shared.length, 1)
    assert.equal(shared[0]!.title, 'Dentist')
    assert.ok(!('notes' in shared[0]!) && !('location' in shared[0]!))
  })

  test('a grant is read-only: the grantee still cannot change or delete the events', async () => {
    const updated = await as(db, B, () => db.query(`update public.events set title = 'x' where owner_id = $1`, [A]))
    assert.equal(updated.affectedRows, 0)
    const deleted = await as(db, B, () => db.query('delete from public.events where owner_id = $1', [A]))
    assert.equal(deleted.affectedRows, 0)
  })

  test('a third person sees nothing, and cannot see the grant', async () => {
    await assert.rejects(as(db, C, () => db.query('select * from public.shared_calendar($1, $2, $3)', [A, ...range])), /no access/)
    assert.equal((await as(db, C, () => rows('select * from public.share_grants'))).length, 0)
  })

  test('revoked members cannot retrieve new shared records', async () => {
    await as(db, A, () => db.query('select public.revoke_share($1)', [grantId]))
    await as(db, A, () => db.query(`insert into public.events (title, starts_at) values ('New plan', $1)`, [day(2)]))
    await assert.rejects(
      as(db, B, () => db.query('select * from public.shared_calendar($1, $2, $3)', [A, ...range])),
      /no access/,
    )
  })

  test('a revoked grant cannot be reactivated', async () => {
    await assert.rejects(as(db, B, () => db.query('select public.respond_share($1, true)', [grantId])), /not found/)
    await assert.rejects(
      db.query(`update public.share_grants set status = 'active' where id = $1`, [grantId]),
      /invalid grant transition/,
    )
  })

  test('expired invitations cannot grant access', async () => {
    // Time travel as the database owner: an invitation that expired yesterday.
    const expired = (
      await one(
        `insert into public.share_grants (owner_id, grantee_id, scope, created_at, expires_at)
         values ($1, $2, 'calendar.view', now() - interval '2 days', now() - interval '1 day') returning id`,
        [A, C],
      )
    ).id as string
    await assert.rejects(as(db, C, () => db.query('select public.respond_share($1, true)', [expired])), /no longer open/)
  })

  test('an expired invitation does not block a fresh one', async () => {
    const fresh = await as(db, A, () => one(`select public.invite_share($1, 'calendar.view') as id`, [C]))
    assert.ok(fresh.id)
    await as(db, A, () => db.query('select public.revoke_share($1)', [fresh.id]))
  })

  test('an accepted grant stops working when it expires', async () => {
    await db.query(
      `insert into public.share_grants (owner_id, grantee_id, scope, status, created_at, expires_at)
       values ($1, $2, 'calendar.view', 'active', now() - interval '2 days', now() - interval '1 minute')`,
      [A, B],
    )
    await assert.rejects(as(db, B, () => db.query('select * from public.shared_calendar($1, $2, $3)', [A, ...range])), /no access/)
  })

  test('scope, grantee and expiry cannot be widened after the fact', async () => {
    const id = (await as(db, A, () => one(`select public.invite_share($1, 'calendar.view', now() + interval '7 days') as id`, [B]))).id
    await assert.rejects(
      db.query(`update public.share_grants set expires_at = null where id = $1`, [id]),
      /fixed once a grant exists/,
    )
  })

  test('every sharing change is audited for the owner', async () => {
    const actions = await as(db, A, () => rows(`select action from public.audit_events where entity = 'share_grants' order by created_at`))
    const seen = new Set(actions.map((r) => r.action))
    for (const action of ['share.invite', 'share.accept', 'share.revoke']) assert.ok(seen.has(action), action)
  })

  test('anonymous callers cannot use any sharing RPC', async () => {
    await assert.rejects(as(db, null, () => db.query(`select public.invite_share($1, 'calendar.view')`, [B])), /permission denied/)
    await assert.rejects(as(db, null, () => db.query('select * from public.shared_calendar($1, $2, $3)', [A, ...range])), /permission denied/)
  })
})
