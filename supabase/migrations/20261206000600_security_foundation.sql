-- Security foundation: a data classification register and explicit, scoped, revocable sharing.
--
-- Sharing rules (Security and application logic spec, sections 6 and 8):
--   * A connection never grants access by itself. Each scope is its own grant.
--   * The grantee must accept. Pending, declined, revoked and expired grants give nothing.
--   * Grants are read-only in Phase 1 and never cover highly sensitive data.
--   * Changes go through RPCs only; every change is audited.
--   * Sharing stays switched off behind the `sharing.calendar` feature flag until the
--     invitation flow and its UI are reviewed.

-- Data classification register ---------------------------------------------------------

create table private.data_classification (
  table_name text primary key check (table_name ~ '^[a-z_]+$'),
  class text not null check (class in ('public', 'internal', 'private', 'highly_sensitive', 'restricted', 'secret')),
  rationale text not null check (char_length(rationale) between 1 and 200)
);

insert into private.data_classification (table_name, class, rationale) values
  ('modules', 'internal', 'Module catalogue. No personal data.'),
  ('feature_flags', 'internal', 'Operational switches. No personal data.'),
  ('profiles', 'private', 'Name, country, time zone. Not a public profile.'),
  ('preferences', 'private', 'Display and privacy preferences.'),
  ('user_modules', 'private', 'Which modules a person uses can hint at sensitive interests.'),
  ('consent_events', 'private', 'Record of what a person agreed to.'),
  ('onboarding_answers', 'private', 'Interests the person chose to share with the app.'),
  ('home_widgets', 'private', 'Today layout.'),
  ('audit_events', 'internal', 'Security trail. Owner can read their own events.'),
  ('recurrence_rules', 'private', 'Repeat rules for events and tasks.'),
  ('events', 'private', 'Calendar entries and appointments.'),
  ('tasks', 'private', 'Tasks and habits.'),
  ('reminders', 'private', 'Reminder schedule.'),
  ('goals', 'private', 'Personal goals, trips and occasions.'),
  ('goal_milestones', 'private', 'Goal checklist items.'),
  ('journal_entries', 'highly_sensitive', 'Private journal. Never shared, analysed or sent to AI.'),
  ('mood_logs', 'highly_sensitive', 'Mood is wellbeing data.'),
  ('media', 'private', 'File records. Journal media inherits highly_sensitive by bucket.'),
  ('media_derivatives', 'private', 'Thumbnails and cut-outs of the owner''s media.'),
  ('wardrobe_items', 'private', 'Clothing.'),
  ('item_tags', 'private', 'Clothing tags.'),
  ('item_status_events', 'private', 'Laundry and lending history, includes who borrowed.'),
  ('outfits', 'private', 'Saved outfits.'),
  ('outfit_items', 'private', 'Outfit layout.'),
  ('outfit_plans', 'private', 'Planned looks by date.'),
  ('wear_logs', 'private', 'Wear history.'),
  ('wishlist_items', 'private', 'Wishlist, including prices.'),
  ('routines', 'private', 'Beauty and hair routines.'),
  ('beauty_products', 'private', 'Product shelf.'),
  ('routine_steps', 'private', 'Routine steps.'),
  ('routine_logs', 'private', 'Routine completion.'),
  ('beauty_progress', 'highly_sensitive', 'Face and body progress photos.'),
  ('hair_styles', 'private', 'Saved hairstyles.'),
  ('hair_logs', 'private', 'Hair care log.'),
  ('notification_preferences', 'private', 'Reminder categories and quiet hours.'),
  ('push_devices', 'restricted', 'Device push tokens identify a phone.'),
  ('notifications', 'private', 'In-app notices. Previews must not reveal sensitive content.'),
  ('export_jobs', 'private', 'Export requests.'),
  ('deletion_jobs', 'private', 'Account deletion requests.'),
  ('support_tickets', 'private', 'Support messages may contain personal details.'),
  ('share_grants', 'private', 'Who may see what. Reveals relationships between accounts.');

-- Every table in public must be classified. Enforced by the database tests.
create or replace function private.unclassified_tables()
returns setof text
language sql
stable
set search_path = ''
as $$
  select c.relname::text
  from pg_class c
  join pg_namespace n on n.oid = c.relnamespace
  where n.nspname = 'public' and c.relkind = 'r'
    and c.relname not in (select table_name from private.data_classification)
  order by 1;
$$;

-- Sharing grants ------------------------------------------------------------------------

insert into public.feature_flags (key, enabled, description) values
  ('sharing.calendar', false, 'Share a read-only calendar with one person. Needs the invitation UI and review.');

create table public.share_grants (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references auth.users (id) on delete cascade,
  grantee_id uuid not null references auth.users (id) on delete cascade,
  -- Phase 1 scopes only. Journal, mood, progress photos, health, money and location
  -- are deliberately absent; adding a scope needs its own migration and review.
  scope text not null check (scope in ('calendar.view')),
  status text not null default 'pending' check (status in ('pending', 'active', 'declined', 'revoked')),
  expires_at timestamptz,
  created_at timestamptz not null default now(),
  responded_at timestamptz,
  revoked_at timestamptz,
  revision integer not null default 1,
  updated_at timestamptz not null default now(),
  check (owner_id <> grantee_id),
  check (expires_at is null or expires_at > created_at)
);

-- One live grant per person and scope.
create unique index share_grants_one_live on public.share_grants (owner_id, grantee_id, scope)
  where status in ('pending', 'active');
create index share_grants_grantee on public.share_grants (grantee_id, status);

create trigger share_grants_touch before update on public.share_grants
  for each row execute function private.touch_row();
create trigger share_grants_owner before update on public.share_grants
  for each row execute function private.lock_owner();

-- Valid transitions: pending -> active | declined | revoked, active -> revoked. Nothing else.
-- grantee_id, scope and expires_at never change after creation.
create or replace function private.share_grant_transition()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if new.grantee_id is distinct from old.grantee_id
     or new.scope is distinct from old.scope
     or new.expires_at is distinct from old.expires_at then
    raise exception 'grantee, scope and expiry are fixed once a grant exists' using errcode = '42501';
  end if;
  if new.status <> old.status and not (
       (old.status = 'pending' and new.status in ('active', 'declined', 'revoked'))
    or (old.status = 'active' and new.status = 'revoked')
  ) then
    raise exception 'invalid grant transition % -> %', old.status, new.status using errcode = '22023';
  end if;
  return new;
end;
$$;

create trigger share_grants_transition before update on public.share_grants
  for each row execute function private.share_grant_transition();

alter table public.share_grants enable row level security;
alter table public.share_grants force row level security;
-- Both sides can see a grant. Nobody writes rows directly; the RPCs below do.
create policy "share_grants: owner or grantee reads" on public.share_grants
  for select to authenticated
  using (owner_id = (select auth.uid()) or grantee_id = (select auth.uid()));
revoke insert, update, delete on public.share_grants from anon, authenticated;

-- True only for an accepted, unrevoked, unexpired grant to the caller.
create or replace function private.has_grant(p_owner uuid, p_scope text)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.share_grants g
    where g.owner_id = p_owner
      and g.grantee_id = (select auth.uid())
      and g.scope = p_scope
      and g.status = 'active'
      and (g.expires_at is null or g.expires_at > now())
  );
$$;

create or replace function private.flag_on(p_key text)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select coalesce((select enabled from public.feature_flags where key = p_key), false);
$$;

create or replace function public.invite_share(p_grantee uuid, p_scope text, p_expires_at timestamptz default null)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_owner uuid := (select auth.uid());
  v_id uuid;
begin
  if v_owner is null then
    raise exception 'sign in required' using errcode = '42501';
  end if;
  if not private.flag_on('sharing.' || split_part(p_scope, '.', 1)) then
    raise exception 'sharing is not available yet' using errcode = '0A000';
  end if;
  if p_expires_at is not null and p_expires_at <= now() then
    raise exception 'expiry must be in the future' using errcode = '22023';
  end if;
  -- An invitation or grant that has run out no longer counts as live; close it so a
  -- fresh invitation can be sent.
  update public.share_grants
     set status = 'revoked', revoked_at = now()
   where owner_id = v_owner and grantee_id = p_grantee and scope = p_scope
     and status in ('pending', 'active') and expires_at is not null and expires_at <= now();
  insert into public.share_grants (owner_id, grantee_id, scope, expires_at)
  values (v_owner, p_grantee, p_scope, p_expires_at)
  returning id into v_id;
  perform private.audit(v_owner, 'share.invite', 'share_grants', v_id);
  return v_id;
end;
$$;

create or replace function public.respond_share(p_id uuid, p_accept boolean)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_owner uuid;
begin
  update public.share_grants
     set status = case when p_accept then 'active' else 'declined' end,
         responded_at = now()
   where id = p_id
     and grantee_id = (select auth.uid())
     and status = 'pending'
     and (expires_at is null or expires_at > now())
  returning owner_id into v_owner;
  if v_owner is null then
    raise exception 'invitation not found or no longer open' using errcode = 'P0002';
  end if;
  perform private.audit(v_owner, case when p_accept then 'share.accept' else 'share.decline' end, 'share_grants', p_id);
end;
$$;

-- Either side may end a grant. The grantee leaving is the same as the owner revoking.
create or replace function public.revoke_share(p_id uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_owner uuid;
begin
  update public.share_grants
     set status = 'revoked', revoked_at = now()
   where id = p_id
     and (owner_id = (select auth.uid()) or grantee_id = (select auth.uid()))
     and status in ('pending', 'active')
  returning owner_id into v_owner;
  if v_owner is null then
    raise exception 'grant not found or already ended' using errcode = 'P0002';
  end if;
  perform private.audit(v_owner, 'share.revoke', 'share_grants', p_id);
end;
$$;

-- What a calendar grantee sees: time and title only. Notes, location and recurrence stay
-- with the owner. No RLS policy on events is widened; this function is the only route.
create or replace function public.shared_calendar(p_owner uuid, p_from timestamptz, p_to timestamptz)
returns table (id uuid, kind text, title text, starts_at timestamptz, ends_at timestamptz, all_day boolean)
language plpgsql
stable
security definer
set search_path = ''
as $$
begin
  if not private.has_grant(p_owner, 'calendar.view') then
    raise exception 'no access to this calendar' using errcode = '42501';
  end if;
  if p_to <= p_from or p_to - p_from > interval '93 days' then
    raise exception 'choose a range of up to 93 days' using errcode = '22023';
  end if;
  return query
    select e.id, e.kind, e.title, e.starts_at, e.ends_at, e.all_day
    from public.events e
    where e.owner_id = p_owner and e.starts_at >= p_from and e.starts_at < p_to
    order by e.starts_at;
end;
$$;

-- Functions are executable by PUBLIC by default; only signed-in users may call these.
revoke execute on function public.invite_share(uuid, text, timestamptz) from public, anon;
revoke execute on function public.respond_share(uuid, boolean) from public, anon;
revoke execute on function public.revoke_share(uuid) from public, anon;
revoke execute on function public.shared_calendar(uuid, timestamptz, timestamptz) from public, anon;
grant execute on function public.invite_share(uuid, text, timestamptz) to authenticated;
grant execute on function public.respond_share(uuid, boolean) to authenticated;
grant execute on function public.revoke_share(uuid) to authenticated;
grant execute on function public.shared_calendar(uuid, timestamptz, timestamptz) to authenticated;
revoke all on all functions in schema private from anon, authenticated;

-- The foundation tables predate private.own_table(); force RLS on them too so the table
-- owner gets no silent bypass outside security-definer functions.
alter table public.modules force row level security;
alter table public.feature_flags force row level security;
alter table public.profiles force row level security;
alter table public.preferences force row level security;
alter table public.user_modules force row level security;
alter table public.consent_events force row level security;
alter table public.onboarding_answers force row level security;
alter table public.home_widgets force row level security;
alter table public.audit_events force row level security;
