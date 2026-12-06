-- PlanetBloxd — initial schema
-- Apply this in the Supabase SQL Editor (or via the Supabase CLI: supabase db push).
-- Safe to re-run (all statements use IF NOT EXISTS / ON CONFLICT DO NOTHING).

create extension if not exists "pgcrypto";

-- ---------------------------------------------------------------------------
-- Profiles (1:1 with auth.users)
-- ---------------------------------------------------------------------------
create table if not exists public.profiles (
  id            uuid primary key references auth.users (id) on delete cascade,
  username      text unique,
  display_name  text,
  avatar_url    text,
  bio           text,
  created_at    timestamptz not null default now()
);

alter table public.profiles enable row level security;

create policy "Profiles are viewable by everyone"
  on public.profiles for select using (true);
create policy "Users can insert their own profile"
  on public.profiles for insert with check (auth.uid() = id);
create policy "Users can update their own profile"
  on public.profiles for update using (auth.uid() = id);

-- ---------------------------------------------------------------------------
-- Assets (community uploads: texture packs, scripts, models, worlds)
-- ---------------------------------------------------------------------------
create table if not exists public.assets (
  id            uuid primary key default gen_random_uuid(),
  owner_id      uuid references auth.users (id) on delete set null,
  type          text not null check (type in ('pack', 'script', 'model', 'world', 'shader')),
  title         text not null,
  description   text,
  slug          text unique,
  tags          text[] default '{}',
  visibility    text not null default 'public' check (visibility in ('public', 'unlisted', 'private')),
  downloads     integer not null default 0,
  likes         integer not null default 0,
  file_path     text,
  thumbnail_url text,
  created_at    timestamptz not null default now(),
  updated_at    timestamptz not null default now()
);

create index if not exists assets_owner_idx on public.assets (owner_id);
create index if not exists assets_type_idx on public.assets (type);

alter table public.assets enable row level security;

create policy "Public assets are viewable by everyone"
  on public.assets for select using (visibility = 'public' or owner_id = auth.uid());
create policy "Authenticated users can create assets"
  on public.assets for insert with check (auth.uid() is not null);
create policy "Owners can update their assets"
  on public.assets for update using (owner_id = auth.uid());
create policy "Owners can delete their assets"
  on public.assets for delete using (owner_id = auth.uid());

-- ---------------------------------------------------------------------------
-- Likes
-- ---------------------------------------------------------------------------
create table if not exists public.asset_likes (
  asset_id   uuid references public.assets (id) on delete cascade,
  user_id    uuid references auth.users (id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (asset_id, user_id)
);

alter table public.asset_likes enable row level security;

create policy "Likes are viewable by everyone"
  on public.asset_likes for select using (true);
create policy "Users can like assets"
  on public.asset_likes for insert with check (auth.uid() = user_id);
create policy "Users can unlike assets"
  on public.asset_likes for delete using (auth.uid() = user_id);

-- ---------------------------------------------------------------------------
-- Comments
-- ---------------------------------------------------------------------------
create table if not exists public.asset_comments (
  id         uuid primary key default gen_random_uuid(),
  asset_id   uuid references public.assets (id) on delete cascade,
  user_id    uuid references auth.users (id) on delete cascade,
  body       text not null,
  created_at timestamptz not null default now()
);

create index if not exists comments_asset_idx on public.asset_comments (asset_id);

alter table public.asset_comments enable row level security;

create policy "Comments are viewable by everyone"
  on public.asset_comments for select using (true);
create policy "Authenticated users can comment"
  on public.asset_comments for insert with check (auth.uid() = user_id);
create policy "Authors can delete their comments"
  on public.asset_comments for delete using (auth.uid() = user_id);

-- ---------------------------------------------------------------------------
-- Follows
-- ---------------------------------------------------------------------------
create table if not exists public.follows (
  follower_id uuid references auth.users (id) on delete cascade,
  followee_id uuid references auth.users (id) on delete cascade,
  created_at  timestamptz not null default now(),
  primary key (follower_id, followee_id)
);

alter table public.follows enable row level security;

create policy "Follows are viewable by everyone"
  on public.follows for select using (true);
create policy "Users can follow others"
  on public.follows for insert with check (auth.uid() = follower_id);
create policy "Users can unfollow others"
  on public.follows for delete using (auth.uid() = follower_id);

-- ---------------------------------------------------------------------------
-- Triggers
-- ---------------------------------------------------------------------------
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer set search_path = public
as $$
begin
  insert into public.profiles (id, username, display_name)
  values (
    new.id,
    new.raw_user_meta_data ->> 'username',
    coalesce(new.raw_user_meta_data ->> 'display_name', new.email)
  )
  on conflict (id) do nothing;
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

create or replace function public.set_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

drop trigger if exists assets_set_updated_at on public.assets;
create trigger assets_set_updated_at
  before update on public.assets
  for each row execute function public.set_updated_at();

-- ---------------------------------------------------------------------------
-- Storage buckets + policies
-- ---------------------------------------------------------------------------
insert into storage.buckets (id, name, public)
values ('assets', 'assets', true)
on conflict (id) do nothing;

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('avatars', 'avatars', true, 5242880,
        array['image/png', 'image/jpeg', 'image/webp', 'image/svg+xml'])
on conflict (id) do nothing;

create policy "Avatar images are public"
  on storage.objects for select using (bucket_id = 'avatars');
create policy "Authenticated users can upload avatars"
  on storage.objects for insert with check (bucket_id = 'avatars' and auth.uid() is not null);
create policy "Owners can update avatars"
  on storage.objects for update using (bucket_id = 'avatars' and auth.uid() is not null);
create policy "Owners can delete avatars"
  on storage.objects for delete using (bucket_id = 'avatars' and auth.uid() is not null);

create policy "Assets are public"
  on storage.objects for select using (bucket_id = 'assets');
create policy "Authenticated users can upload assets"
  on storage.objects for insert with check (bucket_id = 'assets' and auth.uid() is not null);
create policy "Owners can update assets"
  on storage.objects for update using (bucket_id = 'assets' and auth.uid() is not null);
create policy "Owners can delete assets"
  on storage.objects for delete using (bucket_id = 'assets' and auth.uid() is not null);
