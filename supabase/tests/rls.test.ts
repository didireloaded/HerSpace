import assert from 'node:assert/strict'
import { before, describe, test } from 'node:test'
import type { PGlite } from '@electric-sql/pglite'
import { A, as, B, createUser, freshDatabase } from './harness.ts'

let db: PGlite

const rows = async (sql: string, params: unknown[] = []) => (await db.query(sql, params)).rows as Record<string, unknown>[]

before(async () => {
  db = await freshDatabase()
  await createUser(db, A)
  await createUser(db, B)
})

describe('schema guarantees', () => {
  test('every table in public has row level security enabled', async () => {
    const off = await rows(`
      select c.relname from pg_class c join pg_namespace n on n.oid = c.relnamespace
      where n.nspname = 'public' and c.relkind = 'r' and not c.relrowsecurity`)
    assert.deepEqual(off, [])
  })

  test('the anonymous role cannot read any personal table', async () => {
    await assert.rejects(as(db, null, () => db.query('select * from public.journal_entries')), /permission denied/)
    await assert.rejects(as(db, null, () => db.query('select * from public.profiles')), /permission denied/)
  })
})

describe('new account defaults', () => {
  test('a profile, preferences and Today widgets are created', async () => {
    const profile = await as(db, A, () => rows('select country_code, currency, time_zone from public.profiles'))
    assert.deepEqual(profile, [{ country_code: 'NA', currency: 'NAD', time_zone: 'Africa/Windhoek' }])
    const widgets = await as(db, A, () => rows('select widget_key from public.home_widgets order by position'))
    assert.equal(widgets.length, 5)
  })

  test('sensitive modules start switched off', async () => {
    const on = await as(db, A, () =>
      rows(`select um.module_key from public.user_modules um join public.modules m on m.key = um.module_key
            where um.enabled and m.sensitive`),
    )
    assert.deepEqual(on, [])
  })
})

describe('cross-account isolation', () => {
  let entryId = ''
  let itemId = ''

  before(async () => {
    entryId = (
      await as(db, A, () =>
        rows(`insert into public.journal_entries (body, entry_date) values ('Private note', '2026-12-06') returning id`),
      )
    )[0]!.id as string
    itemId = (
      await as(db, A, () =>
        rows(`insert into public.wardrobe_items (name, category) values ('Cream knit', 'tops') returning id`),
      )
    )[0]!.id as string
  })

  test('another account cannot read, change or delete a journal entry', async () => {
    assert.equal((await as(db, B, () => rows('select * from public.journal_entries'))).length, 0)
    const updated = await as(db, B, () => db.query(`update public.journal_entries set body = 'x' where id = $1`, [entryId]))
    assert.equal(updated.affectedRows, 0)
    const deleted = await as(db, B, () => db.query('delete from public.journal_entries where id = $1', [entryId]))
    assert.equal(deleted.affectedRows, 0)
    assert.equal((await as(db, A, () => rows('select body from public.journal_entries')))[0]!.body, 'Private note')
  })

  test('nobody can create a record in someone else’s name', async () => {
    await assert.rejects(
      as(db, B, () => db.query(`insert into public.tasks (owner_id, title) values ($1, 'Injected')`, [A])),
      /row-level security/,
    )
  })

  test('an outfit cannot reference another account’s clothing, even with a known id', async () => {
    const outfitId = (
      await as(db, B, () => rows(`insert into public.outfits (name) values ('Borrowed look') returning id`))
    )[0]!.id
    await assert.rejects(
      as(db, B, () => db.query('insert into public.outfit_items (outfit_id, item_id) values ($1, $2)', [outfitId, itemId])),
      /foreign key/,
    )
  })

  test('owner_id cannot be reassigned', async () => {
    await assert.rejects(
      as(db, A, () => db.query('update public.wardrobe_items set owner_id = $1 where id = $2', [B, itemId])),
      /owner_id cannot change|row-level security/,
    )
  })

  test('private storage objects are only visible to their owner', async () => {
    await as(db, A, () =>
      db.query(`insert into storage.objects (bucket_id, name) values ('wardrobe-originals', $1)`, [`${A}/knit.jpg`]),
    )
    assert.equal((await as(db, B, () => rows('select * from storage.objects'))).length, 0)
    assert.equal((await as(db, A, () => rows('select * from storage.objects'))).length, 1)
    await assert.rejects(
      as(db, B, () =>
        db.query(`insert into storage.objects (bucket_id, name) values ('wardrobe-originals', $1)`, [`${A}/planted.jpg`]),
      ),
      /row-level security/,
    )
  })
})

describe('data integrity', () => {
  test('updates bump the revision for conflict detection', async () => {
    const id = (await as(db, A, () => rows(`insert into public.tasks (title) values ('Call salon') returning id, revision`)))[0]!
    assert.equal(id.revision, 1)
    const after = await as(db, A, () =>
      rows(`update public.tasks set title = 'Call the salon' where id = $1 returning revision`, [id.id]),
    )
    assert.equal(after[0]!.revision, 2)
    // A stale write that expects revision 1 changes nothing.
    const stale = await as(db, A, () =>
      db.query(`update public.tasks set title = 'Stale' where id = $1 and revision = 1`, [id.id]),
    )
    assert.equal(stale.affectedRows, 0)
  })

  test('a repeated offline operation is stored once', async () => {
    const op = '11111111-1111-4111-8111-111111111111'
    await as(db, A, () => db.query(`insert into public.tasks (title, client_op_id) values ('Once', $1)`, [op]))
    await assert.rejects(
      as(db, A, () => db.query(`insert into public.tasks (title, client_op_id) values ('Once', $1)`, [op])),
      /duplicate key/,
    )
  })

  test('clothing used in an outfit cannot be deleted until it is removed from the outfit', async () => {
    const [item] = await as(db, A, () => rows(`insert into public.wardrobe_items (name, category) values ('Denim', 'bottoms') returning id`))
    const [outfit] = await as(db, A, () => rows(`insert into public.outfits (name) values ('Weekend') returning id`))
    await as(db, A, () => db.query('insert into public.outfit_items (outfit_id, item_id) values ($1, $2)', [outfit!.id, item!.id]))
    await assert.rejects(as(db, A, () => db.query('delete from public.wardrobe_items where id = $1', [item!.id])), /foreign key/)
  })

  test('check constraints reject invalid input', async () => {
    await assert.rejects(as(db, A, () => db.query(`insert into public.tasks (title) values ('   ')`)), /check constraint/)
    await assert.rejects(
      as(db, A, () =>
        db.query(`insert into public.events (title, starts_at, ends_at) values ('x', '2026-12-06T10:00Z', '2026-12-06T09:00Z')`),
      ),
      /check constraint/,
    )
    await assert.rejects(
      as(db, A, () => db.query(`insert into public.wishlist_items (name, price_minor) values ('Bag', 120000)`)),
      /check constraint/,
    )
  })
})

describe('server-owned state', () => {
  test('people cannot write notifications or job status directly', async () => {
    await assert.rejects(
      as(db, A, () => db.query(`insert into public.notifications (owner_id, kind, title) values ($1, 'x', 'Fake')`, [A])),
      /row-level security/,
    )
    await assert.rejects(
      as(db, A, () => db.query(`insert into public.export_jobs (owner_id, status) values ($1, 'ready')`, [A])),
      /row-level security/,
    )
  })

  test('marking a notification read only works on your own', async () => {
    const [n] = await rows(`insert into public.notifications (owner_id, kind, title) values ($1, 'reminder', 'Braids at 09:00') returning id`, [A])
    await as(db, B, () => db.query('select public.mark_notification_read($1)', [n!.id]))
    assert.equal((await rows('select read_at from public.notifications where id = $1', [n!.id]))[0]!.read_at, null)
    await as(db, A, () => db.query('select public.mark_notification_read($1)', [n!.id]))
    assert.notEqual((await rows('select read_at from public.notifications where id = $1', [n!.id]))[0]!.read_at, null)
  })

  test('data export is rate limited and audited', async () => {
    await as(db, A, () => db.query('select public.request_data_export()'))
    await assert.rejects(as(db, A, () => db.query('select public.request_data_export()')), /requested recently/)
    const audit = await as(db, A, () => rows(`select action from public.audit_events where action = 'export.requested'`))
    assert.equal(audit.length, 1)
  })

  test('account deletion is scheduled once and can be cancelled', async () => {
    const first = (await as(db, B, () => rows('select public.request_account_deletion() as id')))[0]!.id
    const second = (await as(db, B, () => rows('select public.request_account_deletion() as id')))[0]!.id
    assert.equal(first, second)
    await as(db, B, () => db.query('select public.cancel_account_deletion()'))
    const jobs = await as(db, B, () => rows('select status from public.deletion_jobs'))
    assert.deepEqual(jobs, [{ status: 'cancelled' }])
  })

  test('anonymous callers cannot run account RPCs', async () => {
    await assert.rejects(as(db, null, () => db.query('select public.request_data_export()')), /permission denied/)
  })
})
