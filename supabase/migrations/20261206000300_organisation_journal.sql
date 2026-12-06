-- Today, calendar, tasks, goals (T01-T11, L03-L04) and the private journal (J01-J05).

-- Recurrence shared by events, tasks and routines. RFC 5545 RRULE text, expanded server-side.
create table public.recurrence_rules (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  rrule text not null check (rrule ~ '^FREQ=(DAILY|WEEKLY|MONTHLY|YEARLY)(;[A-Z]+=[A-Z0-9,+-]+)*$'),
  time_zone text not null default 'Africa/Windhoek',
  until timestamptz,
  revision integer not null default 1,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (id, owner_id)
);
select private.own_table('public.recurrence_rules');

-- T02, T04, T05, B12: calendar events, appointments and routine slots.
create table public.events (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  kind text not null default 'event' check (kind in ('event', 'appointment', 'routine')),
  title text not null check (char_length(btrim(title)) between 1 and 100),
  starts_at timestamptz not null,
  ends_at timestamptz,
  all_day boolean not null default false,
  location text not null default '' check (char_length(location) <= 120),
  notes text not null default '' check (char_length(notes) <= 2000),
  recurrence_id uuid,
  client_op_id uuid,
  revision integer not null default 1,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  check (ends_at is null or ends_at > starts_at),
  unique (id, owner_id),
  unique (owner_id, client_op_id),
  foreign key (recurrence_id, owner_id) references public.recurrence_rules (id, owner_id) on delete set null (recurrence_id)
);
select private.own_table('public.events');
create index events_owner_start on public.events (owner_id, starts_at);

-- T06, T07: tasks.
create table public.tasks (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  title text not null check (char_length(btrim(title)) between 1 and 100),
  notes text not null default '' check (char_length(notes) <= 2000),
  due_on date,
  due_time time,
  completed_at timestamptz,
  recurrence_id uuid,
  position integer not null default 0,
  client_op_id uuid,
  revision integer not null default 1,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  check (due_time is null or due_on is not null),
  unique (id, owner_id),
  unique (owner_id, client_op_id),
  foreign key (recurrence_id, owner_id) references public.recurrence_rules (id, owner_id) on delete set null (recurrence_id)
);
select private.own_table('public.tasks');
create index tasks_owner_due on public.tasks (owner_id, due_on) where completed_at is null;

-- Reminders for events and tasks. Delivery is scheduled server-side (Cron + queue).
create table public.reminders (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  event_id uuid,
  task_id uuid,
  remind_at timestamptz not null,
  channel text not null default 'push' check (channel in ('push', 'in_app')),
  status text not null default 'scheduled' check (status in ('scheduled', 'sent', 'failed', 'cancelled')),
  revision integer not null default 1,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  check (num_nonnulls(event_id, task_id) = 1),
  foreign key (event_id, owner_id) references public.events (id, owner_id) on delete cascade,
  foreign key (task_id, owner_id) references public.tasks (id, owner_id) on delete cascade
);
select private.own_table('public.reminders');
create index reminders_due on public.reminders (remind_at) where status = 'scheduled';

-- L03, L04: personal goals and their milestones.
create table public.goals (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  title text not null check (char_length(btrim(title)) between 1 and 100),
  notes text not null default '' check (char_length(notes) <= 2500),
  target_on date,
  status text not null default 'active' check (status in ('active', 'paused', 'achieved', 'archived')),
  revision integer not null default 1,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (id, owner_id)
);
select private.own_table('public.goals');

create table public.goal_milestones (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  goal_id uuid not null,
  label text not null check (char_length(btrim(label)) between 1 and 100),
  done boolean not null default false,
  position smallint not null default 0,
  revision integer not null default 1,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  foreign key (goal_id, owner_id) references public.goals (id, owner_id) on delete cascade
);
select private.own_table('public.goal_milestones');

-- J01-J03, T11: private journal. Never shared, never in global search, never sent to analytics.
create table public.journal_entries (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  title text not null default '' check (char_length(title) <= 100),
  body text not null check (char_length(btrim(body)) between 1 and 5000),
  entry_date date not null,
  client_op_id uuid,
  revision integer not null default 1,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (id, owner_id),
  unique (owner_id, client_op_id)
);
select private.own_table('public.journal_entries');
create index journal_entries_owner_date on public.journal_entries (owner_id, entry_date desc);

-- J05: mood history.
create table public.mood_logs (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  logged_on date not null,
  mood text not null check (mood in ('low', 'unsettled', 'okay', 'good', 'great')),
  journal_entry_id uuid,
  revision integer not null default 1,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (owner_id, logged_on),
  foreign key (journal_entry_id, owner_id) references public.journal_entries (id, owner_id) on delete set null (journal_entry_id)
);
select private.own_table('public.mood_logs');
