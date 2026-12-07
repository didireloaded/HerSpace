-- T04 My cycle and T05 Daily check-in. Additive only: no existing column or row is removed.
-- Both tables are owner-only and classified highly sensitive. Nothing here stores a forecast.

-- T05: a check-in may record symptoms, flow, mood and a note; every part is optional,
-- but a row must record at least one of them.
alter table public.mood_logs alter column mood drop not null;
alter table public.mood_logs
  add column symptoms text[] not null default '{}'
    check (symptoms <@ array['cramps', 'fatigue', 'bloating', 'headache', 'backPain', 'none']::text[]
      and (not ('none' = any (symptoms)) or cardinality(symptoms) = 1)),
  add column flow text check (flow in ('light', 'medium', 'heavy')),
  add column note text not null default '' check (char_length(note) <= 500),
  add constraint mood_logs_records_something
    check (mood is not null or flow is not null or cardinality(symptoms) > 0 or note <> '');

-- T04: user-recorded periods. `ended_on` is null while ongoing.
create table public.cycle_periods (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  started_on date not null,
  ended_on date,
  note text not null default '' check (char_length(note) <= 300),
  revision integer not null default 1,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  check (ended_on is null or ended_on >= started_on),
  unique (owner_id, started_on)
);
select private.own_table('public.cycle_periods');

insert into private.data_classification (table_name, class, rationale) values
  ('cycle_periods', 'highly_sensitive', 'Menstrual health data. Opt-in, never shared, analysed or sent to AI.');
