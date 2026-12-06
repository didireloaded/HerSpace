-- Settings and shared states (Z01-Z23), notifications (T08, Z04), export and deletion
-- (Z09-Z12), support (Z15-Z16), feature flags and storage buckets.

-- Z04: notification preferences. Sensitive previews are hidden by default.
create table public.notification_preferences (
  owner_id uuid primary key default auth.uid() references auth.users (id) on delete cascade,
  reminders boolean not null default true,
  daily_summary boolean not null default false,
  quiet_hours_start time,
  quiet_hours_end time,
  show_previews boolean not null default false,
  revision integer not null default 1,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  check ((quiet_hours_start is null) = (quiet_hours_end is null))
);
select private.own_table('public.notification_preferences');

-- Push tokens. A token belongs to one account at a time; revoked tokens are kept for audit.
create table public.push_devices (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  expo_push_token text not null check (expo_push_token ~ '^ExponentPushToken\[[A-Za-z0-9_-]+\]$'),
  platform text not null check (platform in ('ios', 'android')),
  device_label text not null default '' check (char_length(device_label) <= 60),
  revoked_at timestamptz,
  last_seen_at timestamptz not null default now(),
  revision integer not null default 1,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
select private.own_table('public.push_devices');
create unique index push_devices_active_token on public.push_devices (expo_push_token) where revoked_at is null;

-- T08: in-app inbox. Written by the notification worker; the person may only mark items read.
create table public.notifications (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references auth.users (id) on delete cascade,
  kind text not null check (char_length(kind) between 1 and 40),
  title text not null check (char_length(title) <= 120),
  body text not null default '' check (char_length(body) <= 500),
  deep_link text check (deep_link ~ '^herspace://'),
  read_at timestamptz,
  created_at timestamptz not null default now()
);
create index notifications_owner on public.notifications (owner_id, created_at desc);
alter table public.notifications enable row level security;
alter table public.notifications force row level security;
create policy "notifications: read own" on public.notifications
  for select to authenticated using (owner_id = (select auth.uid()));
create policy "notifications: delete own" on public.notifications
  for delete to authenticated using (owner_id = (select auth.uid()));

create or replace function public.mark_notification_read(p_id uuid)
returns void
language sql
security definer
set search_path = ''
as $$
  update public.notifications set read_at = coalesce(read_at, now())
  where id = p_id and owner_id = auth.uid();
$$;

-- Z09-Z12: export and deletion jobs. Status is owned by the server; clients use RPCs.
create table public.export_jobs (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references auth.users (id) on delete cascade,
  status text not null default 'requested' check (status in ('requested', 'processing', 'ready', 'failed', 'expired')),
  object_path text,
  expires_at timestamptz,
  error text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
alter table public.export_jobs enable row level security;
alter table public.export_jobs force row level security;
create policy "export_jobs: read own" on public.export_jobs
  for select to authenticated using (owner_id = (select auth.uid()));

create table public.deletion_jobs (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid references auth.users (id) on delete set null,
  status text not null default 'scheduled' check (status in ('scheduled', 'cancelled', 'processing', 'completed', 'failed')),
  scheduled_for timestamptz not null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create unique index deletion_jobs_one_open on public.deletion_jobs (owner_id) where status in ('scheduled', 'processing');
alter table public.deletion_jobs enable row level security;
alter table public.deletion_jobs force row level security;
create policy "deletion_jobs: read own" on public.deletion_jobs
  for select to authenticated using (owner_id = (select auth.uid()));

-- One export at a time, at most one request per hour.
create or replace function public.request_data_export()
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_owner uuid := auth.uid();
  v_id uuid;
begin
  if v_owner is null then
    raise exception 'not signed in' using errcode = '42501';
  end if;
  if exists (
    select 1 from public.export_jobs
    where owner_id = v_owner and (status in ('requested', 'processing') or created_at > now() - interval '1 hour')
  ) then
    raise exception 'An export was requested recently. Try again later.' using errcode = 'P0001';
  end if;
  insert into public.export_jobs (owner_id) values (v_owner) returning id into v_id;
  perform private.audit(v_owner, 'export.requested', 'export_jobs', v_id);
  return v_id;
end;
$$;

-- Deletion runs after a 14-day grace period so it can be cancelled.
create or replace function public.request_account_deletion()
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_owner uuid := auth.uid();
  v_id uuid;
begin
  if v_owner is null then
    raise exception 'not signed in' using errcode = '42501';
  end if;
  select id into v_id from public.deletion_jobs where owner_id = v_owner and status = 'scheduled';
  if v_id is not null then
    return v_id;
  end if;
  insert into public.deletion_jobs (owner_id, scheduled_for) values (v_owner, now() + interval '14 days')
  returning id into v_id;
  perform private.audit(v_owner, 'deletion.scheduled', 'deletion_jobs', v_id);
  return v_id;
end;
$$;

create or replace function public.cancel_account_deletion()
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_owner uuid := auth.uid();
  v_id uuid;
begin
  update public.deletion_jobs set status = 'cancelled', updated_at = now()
  where owner_id = v_owner and status = 'scheduled'
  returning id into v_id;
  if v_id is not null then
    perform private.audit(v_owner, 'deletion.cancelled', 'deletion_jobs', v_id);
  end if;
end;
$$;

-- Z15, Z16: support tickets. The person sees their own tickets, never internal notes.
create table public.support_tickets (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  topic text not null check (topic in ('account', 'privacy', 'bug', 'billing', 'safety', 'other')),
  message text not null check (char_length(btrim(message)) between 10 and 4000),
  status text not null default 'open' check (status in ('open', 'waiting', 'resolved', 'closed')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
alter table public.support_tickets enable row level security;
alter table public.support_tickets force row level security;
create policy "support_tickets: read own" on public.support_tickets
  for select to authenticated using (owner_id = (select auth.uid()));
create policy "support_tickets: open own" on public.support_tickets
  for insert to authenticated with check (owner_id = (select auth.uid()) and status = 'open');

-- Feature flags gate unfinished or unreviewed features. Read-only to clients.
create table public.feature_flags (
  key text primary key check (key ~ '^[a-z0-9_.]{2,60}$'),
  enabled boolean not null default false,
  description text not null default '',
  updated_at timestamptz not null default now()
);
alter table public.feature_flags enable row level security;
create policy "feature_flags: readable" on public.feature_flags
  for select to authenticated using (true);

insert into public.feature_flags (key, enabled, description) values
  ('auth.apple', false, 'Sign in with Apple. Needs Apple Developer configuration.'),
  ('auth.google', false, 'Google Sign-In. Needs OAuth client configuration.'),
  ('wardrobe.background_removal', false, 'Server-side cut-out. Needs an image provider review.'),
  ('notifications.push', false, 'Remote push. Needs APNs and FCM credentials.'),
  ('membership.purchases', false, 'Subscriptions. Needs RevenueCat and store products.');

-- Defence in depth: the anonymous role gets no table access at all.
revoke all on all tables in schema public from anon;
revoke execute on all functions in schema public from anon;
revoke all on schema private from anon, authenticated;

-- Private storage buckets. Objects live under <owner_id>/..., and only the owner can touch them.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types) values
  ('wardrobe-originals', 'wardrobe-originals', false, 15000000, array['image/jpeg', 'image/png', 'image/heic', 'image/webp']),
  ('wardrobe-cutouts', 'wardrobe-cutouts', false, 15000000, array['image/png', 'image/webp']),
  ('outfit-previews', 'outfit-previews', false, 5000000, array['image/png', 'image/jpeg', 'image/webp']),
  ('beauty-progress', 'beauty-progress', false, 15000000, array['image/jpeg', 'image/png', 'image/heic', 'image/webp']),
  ('private-journals', 'private-journals', false, 15000000, array['image/jpeg', 'image/png', 'image/heic', 'image/webp', 'audio/m4a', 'audio/mp4']),
  ('avatars', 'avatars', false, 5000000, array['image/jpeg', 'image/png', 'image/webp']),
  ('data-exports', 'data-exports', false, 524288000, array['application/zip'])
on conflict (id) do nothing;

create policy "personal buckets: owner reads" on storage.objects
  for select to authenticated using (
    bucket_id in ('wardrobe-originals', 'wardrobe-cutouts', 'outfit-previews', 'beauty-progress', 'private-journals', 'avatars', 'data-exports')
    and (storage.foldername(name))[1] = (select auth.uid())::text
  );
create policy "personal buckets: owner uploads" on storage.objects
  for insert to authenticated with check (
    bucket_id in ('wardrobe-originals', 'outfit-previews', 'beauty-progress', 'private-journals', 'avatars')
    and (storage.foldername(name))[1] = (select auth.uid())::text
  );
create policy "personal buckets: owner deletes" on storage.objects
  for delete to authenticated using (
    bucket_id in ('wardrobe-originals', 'wardrobe-cutouts', 'outfit-previews', 'beauty-progress', 'private-journals', 'avatars')
    and (storage.foldername(name))[1] = (select auth.uid())::text
  );

-- RPCs are for signed-in people only.
revoke execute on function public.mark_notification_read(uuid) from public;
revoke execute on function public.request_data_export() from public;
revoke execute on function public.request_account_deletion() from public;
revoke execute on function public.cancel_account_deletion() from public;
grant execute on function public.mark_notification_read(uuid) to authenticated;
grant execute on function public.request_data_export() to authenticated;
grant execute on function public.request_account_deletion() to authenticated;
grant execute on function public.cancel_account_deletion() to authenticated;
