-- pgTAP checks for a real Supabase stack: run with `supabase test db`.
-- The PGlite suite in ../rls.test.ts covers the same ground without Docker.
begin;
select plan(5);

select is(
  (select count(*)::int from pg_class c join pg_namespace n on n.oid = c.relnamespace
   where n.nspname = 'public' and c.relkind = 'r' and not c.relrowsecurity),
  0, 'every public table has RLS enabled');

insert into auth.users (id, email) values
  ('00000000-0000-4000-8000-00000000000a', 'a@test.local'),
  ('00000000-0000-4000-8000-00000000000b', 'b@test.local');

set local role authenticated;
set local request.jwt.claims = '{"sub":"00000000-0000-4000-8000-00000000000a","role":"authenticated"}';
insert into public.journal_entries (body, entry_date) values ('Private note', '2026-12-06');
select is((select count(*)::int from public.journal_entries), 1, 'owner sees own entry');

set local request.jwt.claims = '{"sub":"00000000-0000-4000-8000-00000000000b","role":"authenticated"}';
select is((select count(*)::int from public.journal_entries), 0, 'another account sees nothing');
select throws_ok(
  $$ insert into public.tasks (owner_id, title) values ('00000000-0000-4000-8000-00000000000a', 'Injected') $$,
  '42501', null, 'cannot write in another account''s name');
select is(
  (select count(*)::int from public.user_modules um join public.modules m on m.key = um.module_key where um.enabled and m.sensitive),
  0, 'sensitive modules start off');

select * from finish();
rollback;
