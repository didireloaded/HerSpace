-- Media, wardrobe and outfits (W01-W15), beauty and hair (B01-B12).

-- Every uploaded file. Bytes live in a private storage bucket under <owner_id>/...;
-- this row tracks validation and processing state.
create table public.media (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  bucket text not null check (bucket in ('wardrobe-originals', 'wardrobe-cutouts', 'outfit-previews', 'beauty-progress', 'private-journals', 'avatars')),
  object_path text not null check (object_path ~ '^[0-9a-f-]{36}/'),
  mime_type text not null check (mime_type in ('image/jpeg', 'image/png', 'image/heic', 'image/webp')),
  byte_size integer not null check (byte_size between 1 and 15000000),
  width integer check (width > 0),
  height integer check (height > 0),
  status text not null default 'uploaded' check (status in ('uploaded', 'processing', 'ready', 'failed', 'deleted')),
  revision integer not null default 1,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (id, owner_id),
  unique (bucket, object_path),
  check (split_part(object_path, '/', 1) = owner_id::text)
);
select private.own_table('public.media');

create table public.media_derivatives (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  media_id uuid not null,
  kind text not null check (kind in ('thumbnail', 'cutout', 'crop')),
  object_path text not null,
  revision integer not null default 1,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (media_id, kind),
  foreign key (media_id, owner_id) references public.media (id, owner_id) on delete cascade
);
select private.own_table('public.media_derivatives');

-- W01-W06: wardrobe items.
create table public.wardrobe_items (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  name text not null check (char_length(btrim(name)) between 1 and 80),
  category text not null check (category in ('tops', 'bottoms', 'dresses', 'outerwear', 'shoes', 'bags', 'accessories')),
  colour text not null default '' check (char_length(colour) <= 40),
  brand text not null default '' check (char_length(brand) <= 60),
  favourite boolean not null default false,
  availability text not null default 'available' check (availability in ('available', 'laundry', 'lent', 'repair', 'stored')),
  original_media_id uuid,
  cutout_media_id uuid,
  client_op_id uuid,
  revision integer not null default 1,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (id, owner_id),
  unique (owner_id, client_op_id),
  foreign key (original_media_id, owner_id) references public.media (id, owner_id) on delete set null (original_media_id),
  foreign key (cutout_media_id, owner_id) references public.media (id, owner_id) on delete set null (cutout_media_id)
);
select private.own_table('public.wardrobe_items');
create index wardrobe_items_owner_category on public.wardrobe_items (owner_id, category);

create table public.item_tags (
  owner_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  item_id uuid not null,
  tag text not null check (char_length(btrim(tag)) between 1 and 30),
  revision integer not null default 1,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  primary key (item_id, tag),
  foreign key (item_id, owner_id) references public.wardrobe_items (id, owner_id) on delete cascade
);
select private.own_table('public.item_tags');

-- W15: availability history (laundry, lending).
create table public.item_status_events (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  item_id uuid not null,
  status text not null check (status in ('available', 'laundry', 'lent', 'repair', 'stored')),
  lent_to text check (char_length(lent_to) <= 60),
  expected_back_on date,
  revision integer not null default 1,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  foreign key (item_id, owner_id) references public.wardrobe_items (id, owner_id) on delete cascade
);
select private.own_table('public.item_status_events');

-- W07-W09: outfits and their layered composition.
create table public.outfits (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  name text not null check (char_length(btrim(name)) between 1 and 80),
  preview_media_id uuid,
  client_op_id uuid,
  revision integer not null default 1,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (id, owner_id),
  unique (owner_id, client_op_id),
  foreign key (preview_media_id, owner_id) references public.media (id, owner_id) on delete set null (preview_media_id)
);
select private.own_table('public.outfits');

create table public.outfit_items (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  outfit_id uuid not null,
  item_id uuid not null,
  -- Canvas position as fractions of the canvas so layouts survive screen size changes.
  x real not null default 0.5 check (x between 0 and 1),
  y real not null default 0.5 check (y between 0 and 1),
  scale real not null default 1 check (scale between 0.1 and 4),
  rotation real not null default 0 check (rotation between -180 and 180),
  layer smallint not null default 0,
  revision integer not null default 1,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (outfit_id, item_id),
  foreign key (outfit_id, owner_id) references public.outfits (id, owner_id) on delete cascade,
  -- Restrict: an item used in an outfit cannot be deleted until it is removed from the outfit.
  foreign key (item_id, owner_id) references public.wardrobe_items (id, owner_id) on delete restrict
);
select private.own_table('public.outfit_items');

-- W10: outfit calendar.
create table public.outfit_plans (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  outfit_id uuid not null,
  planned_on date not null,
  event_id uuid,
  revision integer not null default 1,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (owner_id, planned_on, outfit_id),
  foreign key (outfit_id, owner_id) references public.outfits (id, owner_id) on delete cascade,
  foreign key (event_id, owner_id) references public.events (id, owner_id) on delete set null (event_id)
);
select private.own_table('public.outfit_plans');

-- W09, W12: wear history.
create table public.wear_logs (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  item_id uuid not null,
  outfit_id uuid,
  worn_on date not null,
  revision integer not null default 1,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (item_id, worn_on),
  foreign key (item_id, owner_id) references public.wardrobe_items (id, owner_id) on delete cascade,
  foreign key (outfit_id, owner_id) references public.outfits (id, owner_id) on delete set null (outfit_id)
);
select private.own_table('public.wear_logs');

-- W13, W14: wishlist with money in minor units.
create table public.wishlist_items (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  name text not null check (char_length(btrim(name)) between 1 and 100),
  category text check (category in ('tops', 'bottoms', 'dresses', 'outerwear', 'shoes', 'bags', 'accessories')),
  price_minor bigint check (price_minor >= 0),
  currency char(3) check (currency in ('NAD', 'ZAR', 'USD', 'EUR', 'GBP')),
  link text check (link ~ '^https://' and char_length(link) <= 500),
  notes text not null default '' check (char_length(notes) <= 1000),
  status text not null default 'wanted' check (status in ('wanted', 'bought', 'dropped')),
  revision integer not null default 1,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  check ((price_minor is null) = (currency is null))
);
select private.own_table('public.wishlist_items');

-- B02, B03: beauty routines.
create table public.routines (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  name text not null check (char_length(btrim(name)) between 1 and 80),
  time_of_day time,
  recurrence_id uuid,
  active boolean not null default true,
  revision integer not null default 1,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (id, owner_id),
  foreign key (recurrence_id, owner_id) references public.recurrence_rules (id, owner_id) on delete set null (recurrence_id)
);
select private.own_table('public.routines');

-- B04-B06: product shelf.
create table public.beauty_products (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  name text not null check (char_length(btrim(name)) between 1 and 100),
  brand text not null default '' check (char_length(brand) <= 60),
  category text not null check (category in ('skin', 'hair', 'makeup', 'body', 'fragrance', 'nails', 'other')),
  opened_on date,
  expires_on date,
  media_id uuid,
  revision integer not null default 1,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (id, owner_id),
  check (expires_on is null or opened_on is null or expires_on >= opened_on),
  foreign key (media_id, owner_id) references public.media (id, owner_id) on delete set null (media_id)
);
select private.own_table('public.beauty_products');

create table public.routine_steps (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  routine_id uuid not null,
  label text not null check (char_length(btrim(label)) between 1 and 120),
  product_id uuid,
  position smallint not null default 0,
  revision integer not null default 1,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  foreign key (routine_id, owner_id) references public.routines (id, owner_id) on delete cascade,
  foreign key (product_id, owner_id) references public.beauty_products (id, owner_id) on delete set null (product_id)
);
select private.own_table('public.routine_steps');

create table public.routine_logs (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  routine_id uuid not null,
  done_on date not null,
  revision integer not null default 1,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (routine_id, done_on),
  foreign key (routine_id, owner_id) references public.routines (id, owner_id) on delete cascade
);
select private.own_table('public.routine_logs');

-- B07, B08: progress photos (private bucket only).
create table public.beauty_progress (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  media_id uuid not null,
  taken_on date not null,
  note text not null default '' check (char_length(note) <= 500),
  revision integer not null default 1,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  foreign key (media_id, owner_id) references public.media (id, owner_id) on delete cascade
);
select private.own_table('public.beauty_progress');

-- B09-B11: hair journey.
create table public.hair_styles (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  name text not null check (char_length(btrim(name)) between 1 and 80),
  media_id uuid,
  source_url text check (source_url ~ '^https://' and char_length(source_url) <= 500),
  revision integer not null default 1,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (id, owner_id),
  foreign key (media_id, owner_id) references public.media (id, owner_id) on delete set null (media_id)
);
select private.own_table('public.hair_styles');

create table public.hair_logs (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  activity text not null check (activity in ('wash', 'treatment', 'style', 'trim', 'colour', 'protective_style', 'other')),
  logged_on date not null,
  style_id uuid,
  product_id uuid,
  notes text not null default '' check (char_length(notes) <= 1000),
  revision integer not null default 1,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  foreign key (style_id, owner_id) references public.hair_styles (id, owner_id) on delete set null (style_id),
  foreign key (product_id, owner_id) references public.beauty_products (id, owner_id) on delete set null (product_id)
);
select private.own_table('public.hair_logs');
create index hair_logs_owner_date on public.hair_logs (owner_id, logged_on desc);
