-- Her Space foundation: identity, preferences, modules, consent and audit.
-- Conventions (Product Bible p.14-19):
--   * uuid primary keys, owner_id references auth.users and defaults to auth.uid()
--   * created_at / updated_at in UTC (timestamptz), revision bumped on every update
--   * Row Level Security on every table; policies only for the authenticated role
--   * child rows carry owner_id and use composite foreign keys (id, owner_id) so a row
--     can never point at another account's record, even with a guessed id

create schema if not exists private;

-- Shared trigger: keep updated_at current and bump revision for optimistic concurrency.
create or replace function private.touch_row()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at := now();
  new.revision := old.revision + 1;
  new.created_at := old.created_at;
  return new;
end;
$$;

-- Prevent owner_id from being changed after insert.
create or replace function private.lock_owner()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if new.owner_id is distinct from old.owner_id then
    raise exception 'owner_id cannot change' using errcode = '42501';
  end if;
  return new;
end;
$$;

-- Product modules from the Product Bible screen index.
create table public.modules (
  key text primary key,
  code text not null unique,
  name text not null,
  phase smallint not null check (phase between 1 and 4),
  sensitive boolean not null default false,
  optional boolean not null default true
);

insert into public.modules (key, code, name, phase, sensitive, optional) values
  ('account', 'AUTH', 'Account and onboarding', 1, false, false),
  ('today', 'TOD', 'Today and organisation', 1, false, false),
  ('life', 'LIFE', 'My Life and journal', 1, false, true),
  ('wardrobe', 'STYLE', 'Wardrobe and outfits', 1, false, true),
  ('beauty', 'BEAUTY', 'Beauty and hair', 1, false, true),
  ('wellbeing', 'HEALTH', 'Wellbeing and health', 2, true, true),
  ('fitness', 'FIT', 'Movement and fitness', 2, false, true),
  ('motherhood', 'MAT', 'Pregnancy and motherhood', 2, true, true),
  ('family', 'FAMILY', 'Family and household', 2, false, true),
  ('relationships', 'REL', 'Relationships', 2, true, true),
  ('money', 'MONEY', 'Money and personal independence', 2, true, true),
  ('social', 'SOCIAL', 'Connect and female friendships', 3, false, true),
  ('trips', 'TRIP', 'Trips and travel planning', 3, false, true),
  ('occasions', 'EVENTS', 'Occasions and event planning', 3, false, true),
  ('discovery', 'EXPLORE', 'Discovery and beauty bookings', 3, false, true),
  ('marketplace', 'MARKET', 'Wardrobe resale, rentals and exchange', 3, false, true),
  ('career', 'CAREER', 'Professional network and career', 3, false, true),
  ('business', 'BUSINESS', 'Small business toolkit', 4, false, true),
  ('safety', 'SAFETY', 'Personal safety', 2, true, true),
  ('assistant', 'ASSIST', 'Optional personal assistant', 4, false, true),
  ('settings', 'SETTINGS', 'Account, privacy and shared states', 1, false, false),
  ('operations', 'OPS', 'Operations and moderation', 4, false, false);

alter table public.modules enable row level security;
create policy "modules are readable by signed-in users" on public.modules
  for select to authenticated using (true);

-- A01-A10, Z02: profile.
create table public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  display_name text not null default '' check (char_length(display_name) <= 40),
  country_code char(2) not null default 'NA',
  time_zone text not null default 'Africa/Windhoek' check (char_length(time_zone) between 1 and 64),
  currency char(3) not null default 'NAD' check (currency in ('NAD', 'ZAR', 'USD', 'EUR', 'GBP')),
  onboarding_completed_at timestamptz,
  revision integer not null default 1,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create trigger profiles_touch before update on public.profiles
  for each row execute function private.touch_row();

alter table public.profiles enable row level security;
create policy "profiles: read own" on public.profiles
  for select to authenticated using (id = (select auth.uid()));
create policy "profiles: update own" on public.profiles
  for update to authenticated using (id = (select auth.uid())) with check (id = (select auth.uid()));

-- Z03, A05: preferences.
create table public.preferences (
  owner_id uuid primary key references auth.users (id) on delete cascade,
  appearance text not null default 'system' check (appearance in ('system', 'light', 'dark')),
  week_starts_on smallint not null default 1 check (week_starts_on between 0 and 6),
  reduce_motion boolean not null default false,
  hide_sensitive_previews boolean not null default true,
  revision integer not null default 1,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create trigger preferences_touch before update on public.preferences
  for each row execute function private.touch_row();
alter table public.preferences enable row level security;
create policy "preferences: read own" on public.preferences
  for select to authenticated using (owner_id = (select auth.uid()));
create policy "preferences: update own" on public.preferences
  for update to authenticated using (owner_id = (select auth.uid())) with check (owner_id = (select auth.uid()));

-- A06, L02: which modules a person uses. Sensitive modules start disabled.
create table public.user_modules (
  owner_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  module_key text not null references public.modules (key),
  enabled boolean not null default false,
  position smallint not null default 0,
  revision integer not null default 1,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  primary key (owner_id, module_key)
);

create trigger user_modules_touch before update on public.user_modules
  for each row execute function private.touch_row();
create trigger user_modules_owner before update on public.user_modules
  for each row execute function private.lock_owner();
alter table public.user_modules enable row level security;
create policy "user_modules: read own" on public.user_modules
  for select to authenticated using (owner_id = (select auth.uid()));
create policy "user_modules: update own" on public.user_modules
  for update to authenticated using (owner_id = (select auth.uid())) with check (owner_id = (select auth.uid()));

-- A08, Z07: consent is an append-only event log; the current state is the latest event.
create table public.consent_events (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  purpose text not null check (purpose in (
    'terms', 'privacy_policy', 'push_notifications', 'analytics', 'health_data',
    'location_sharing', 'assistant', 'marketing_email'
  )),
  granted boolean not null,
  policy_version text not null check (char_length(policy_version) between 1 and 32),
  created_at timestamptz not null default now()
);

create index consent_events_owner_purpose on public.consent_events (owner_id, purpose, created_at desc);
alter table public.consent_events enable row level security;
create policy "consent_events: read own" on public.consent_events
  for select to authenticated using (owner_id = (select auth.uid()));
create policy "consent_events: record own" on public.consent_events
  for insert to authenticated with check (owner_id = (select auth.uid()));

create view public.current_consents with (security_invoker = true) as
  select distinct on (owner_id, purpose) owner_id, purpose, granted, policy_version, created_at
  from public.consent_events
  order by owner_id, purpose, created_at desc;

-- A07: onboarding answers. Free-form so new questions need no migration, but scoped to the owner.
create table public.onboarding_answers (
  owner_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  question_key text not null check (question_key ~ '^[a-z_]{2,40}$'),
  answer jsonb not null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  primary key (owner_id, question_key)
);

alter table public.onboarding_answers enable row level security;
create policy "onboarding_answers: own" on public.onboarding_answers
  for all to authenticated using (owner_id = (select auth.uid())) with check (owner_id = (select auth.uid()));

-- A09, T10: Today widgets.
create table public.home_widgets (
  owner_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  widget_key text not null check (widget_key in (
    'agenda', 'tasks', 'todays_look', 'journal', 'plan_ahead', 'routines', 'goals'
  )),
  visible boolean not null default true,
  position smallint not null default 0,
  primary key (owner_id, widget_key)
);

alter table public.home_widgets enable row level security;
create policy "home_widgets: own" on public.home_widgets
  for all to authenticated using (owner_id = (select auth.uid())) with check (owner_id = (select auth.uid()));

-- Audit trail. Clients can read their own events but only server functions write them.
create table public.audit_events (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid references auth.users (id) on delete set null,
  actor_id uuid,
  action text not null check (char_length(action) between 1 and 64),
  entity text,
  entity_id uuid,
  outcome text not null default 'ok' check (outcome in ('ok', 'denied', 'failed')),
  created_at timestamptz not null default now()
);

create index audit_events_owner on public.audit_events (owner_id, created_at desc);
alter table public.audit_events enable row level security;
create policy "audit_events: read own" on public.audit_events
  for select to authenticated using (owner_id = (select auth.uid()));

create or replace function private.audit(p_owner uuid, p_action text, p_entity text, p_entity_id uuid)
returns void
language sql
security definer
set search_path = ''
as $$
  insert into public.audit_events (owner_id, actor_id, action, entity, entity_id)
  values (p_owner, auth.uid(), p_action, p_entity, p_entity_id);
$$;

-- New account: profile, preferences, module defaults and Today widgets.
create or replace function private.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.profiles (id) values (new.id);
  insert into public.preferences (owner_id) values (new.id);
  insert into public.user_modules (owner_id, module_key, enabled, position)
    select new.id, m.key, m.key in ('account', 'today', 'life', 'wardrobe', 'beauty', 'settings'), row_number() over (order by m.phase, m.code)
    from public.modules m;
  insert into public.home_widgets (owner_id, widget_key, position) values
    (new.id, 'agenda', 0), (new.id, 'tasks', 1), (new.id, 'todays_look', 2),
    (new.id, 'journal', 3), (new.id, 'plan_ahead', 4);
  return new;
end;
$$;

create trigger on_auth_user_created after insert on auth.users
  for each row execute function private.handle_new_user();
