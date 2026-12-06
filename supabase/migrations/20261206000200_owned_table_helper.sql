-- Applies the standard private-record setup to a table that has owner_id, revision,
-- created_at and updated_at: RLS on, owner-only policies for authenticated users,
-- revision/updated_at trigger and an owner lock. Used by every Phase 1 personal table
-- so the policy text is identical everywhere and tested once.

create or replace function private.own_table(p_table regclass)
returns void
language plpgsql
set search_path = ''
as $$
declare
  t text := p_table::text;
  n text := replace(split_part(p_table::text, '.', 2), '"', '');
begin
  execute format('alter table %s enable row level security', t);
  execute format('alter table %s force row level security', t);
  execute format(
    'create policy %I on %s for select to authenticated using (owner_id = (select auth.uid()))',
    n || ': read own', t);
  execute format(
    'create policy %I on %s for insert to authenticated with check (owner_id = (select auth.uid()))',
    n || ': insert own', t);
  execute format(
    'create policy %I on %s for update to authenticated using (owner_id = (select auth.uid())) with check (owner_id = (select auth.uid()))',
    n || ': update own', t);
  execute format(
    'create policy %I on %s for delete to authenticated using (owner_id = (select auth.uid()))',
    n || ': delete own', t);
  execute format(
    'create trigger %I before update on %s for each row execute function private.touch_row()',
    n || '_touch', t);
  execute format(
    'create trigger %I before update on %s for each row execute function private.lock_owner()',
    n || '_owner', t);
  execute format('create index %I on %s (owner_id)', n || '_owner_idx', t);
end;
$$;
