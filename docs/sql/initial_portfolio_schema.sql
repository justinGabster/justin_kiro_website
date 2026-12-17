-- Migration preview: initial_portfolio_schema
-- Source: docs/PRD.md
-- This file has not been applied to the hosted Supabase project.

begin;

-- Keep authorization helpers outside the schemas exposed by the Data API.
create schema if not exists private;
revoke all on schema private from public;

create type public.user_role as enum ('user', 'admin');
create type public.entry_section as enum ('project', 'event', 'certification');
create type public.audit_action as enum ('create', 'update', 'delete', 'login');

-- Supabase Auth owns password hashes in auth.users. This table stores only
-- application profile and authorization data from the PRD User model.
create table public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  email text not null unique,
  name text,
  role public.user_role not null default 'user',
  created_at timestamptz not null default now(),
  constraint profiles_email_not_blank check (length(btrim(email)) > 0),
  constraint profiles_name_length check (name is null or char_length(name) <= 100)
);

create table public.entries (
  id uuid primary key default gen_random_uuid(),
  section public.entry_section not null,
  image_url text not null,
  image_path text not null,
  caption text not null,
  sort_order integer not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  created_by uuid not null references public.profiles (id) on delete restrict,
  constraint entries_image_url_not_blank check (length(btrim(image_url)) > 0),
  constraint entries_image_path_not_blank check (length(btrim(image_path)) > 0),
  constraint entries_caption_length check (
    char_length(btrim(caption)) between 1 and 280
  )
);

create table public.site_settings (
  key text primary key,
  value text not null,
  updated_at timestamptz not null default now(),
  constraint site_settings_supported_keys check (
    key in ('owner_name', 'short_description')
  )
);

create table public.audit_log (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references public.profiles (id) on delete set null,
  action public.audit_action not null,
  entry_id uuid references public.entries (id) on delete set null,
  created_at timestamptz not null default now()
);

-- Match the public home-page query: section, admin order, then newest first.
create index entries_section_sort_created_idx
  on public.entries (section, sort_order, created_at desc);

-- Index foreign-key and policy columns used by authorization and audit queries.
create index entries_created_by_idx on public.entries (created_by);
create index audit_log_user_created_idx
  on public.audit_log (user_id, created_at desc);
create index audit_log_entry_id_idx on public.audit_log (entry_id);

insert into public.site_settings (key, value)
values
  ('owner_name', 'Justin A Jose'),
  ('short_description', '3rd Year PUP-Manila Student Specializing in AI and ML');

create function private.set_updated_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

create trigger entries_set_updated_at
before update on public.entries
for each row execute function private.set_updated_at();

create trigger site_settings_set_updated_at
before update on public.site_settings
for each row execute function private.set_updated_at();

-- New public registrations always receive the user role. No public API may
-- insert a profile or change its role.
create function private.handle_new_auth_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.profiles (id, email, name)
  values (
    new.id,
    new.email,
    nullif(btrim(new.raw_user_meta_data ->> 'name'), '')
  );
  return new;
end;
$$;

create trigger on_auth_user_created
after insert on auth.users
for each row execute function private.handle_new_auth_user();

create function private.sync_auth_user_email()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if new.email is distinct from old.email then
    update public.profiles
    set email = new.email
    where id = new.id;
  end if;
  return new;
end;
$$;

create trigger on_auth_user_email_updated
after update of email on auth.users
for each row execute function private.sync_auth_user_email();

create function private.is_admin()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1
    from public.profiles
    where id = (select auth.uid())
      and role = 'admin'
  );
$$;

-- Even service-role entry writes must name an existing admin as creator.
-- The creator is immutable after insert.
create function private.enforce_entry_creator()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if tg_op = 'UPDATE' and new.created_by is distinct from old.created_by then
    raise exception 'Entry creator cannot be changed';
  end if;

  if not exists (
    select 1
    from public.profiles
    where id = new.created_by
      and role = 'admin'
  ) then
    raise exception 'Entry creator must be an admin';
  end if;

  return new;
end;
$$;

create trigger entries_enforce_creator
before insert or update on public.entries
for each row execute function private.enforce_entry_creator();

-- Do not leave helper functions executable through PostgreSQL's default
-- PUBLIC function privilege.
revoke all on all functions in schema private from public;
grant usage on schema private to authenticated;
grant execute on function private.is_admin() to authenticated;

-- Restrict table privileges first; RLS then narrows which rows are available.
revoke all on public.profiles from anon, authenticated;
revoke all on public.entries from anon, authenticated;
revoke all on public.site_settings from anon, authenticated;
revoke all on public.audit_log from anon, authenticated;

-- Account holders can read their own profile and edit only their display name.
grant select on public.profiles to authenticated;
grant update (name) on public.profiles to authenticated;

-- Portfolio content and public settings are readable by everyone, as required
-- by the PRD. Only an authenticated admin receives write privileges.
grant select on public.entries to anon, authenticated;
grant insert, update, delete on public.entries to authenticated;
grant select on public.site_settings to anon, authenticated;
grant update (value) on public.site_settings to authenticated;

-- Audit rows are written only by trusted server code using the service role.
grant select on public.audit_log to authenticated;

alter table public.profiles enable row level security;
alter table public.entries enable row level security;
alter table public.site_settings enable row level security;
alter table public.audit_log enable row level security;

create policy profiles_select_own
on public.profiles
for select
to authenticated
using (id = (select auth.uid()));

create policy profiles_update_own_name
on public.profiles
for update
to authenticated
using (id = (select auth.uid()))
with check (id = (select auth.uid()));

create policy entries_select_public
on public.entries
for select
to anon, authenticated
using (true);

create policy entries_insert_admin_owned
on public.entries
for insert
to authenticated
with check (
  (select private.is_admin())
  and created_by = (select auth.uid())
);

create policy entries_update_admin_owned
on public.entries
for update
to authenticated
using (
  (select private.is_admin())
  and created_by = (select auth.uid())
)
with check (
  (select private.is_admin())
  and created_by = (select auth.uid())
);

create policy entries_delete_admin_owned
on public.entries
for delete
to authenticated
using (
  (select private.is_admin())
  and created_by = (select auth.uid())
);

create policy site_settings_select_public
on public.site_settings
for select
to anon, authenticated
using (true);

create policy site_settings_update_admin
on public.site_settings
for update
to authenticated
using ((select private.is_admin()))
with check ((select private.is_admin()));

create policy audit_log_select_admin_own
on public.audit_log
for select
to authenticated
using (
  (select private.is_admin())
  and user_id = (select auth.uid())
);

-- Storage buckets for processed public images and private temporary uploads.
insert into storage.buckets (
  id,
  name,
  public,
  file_size_limit,
  allowed_mime_types
)
values
  (
    'entry-images',
    'entry-images',
    true,
    5242880,
    array['image/webp']
  ),
  (
    'uploads-staging',
    'uploads-staging',
    false,
    5242880,
    array['image/jpeg', 'image/png', 'image/webp']
  );

create policy entry_images_select_public
on storage.objects
for select
to anon, authenticated
using (bucket_id = 'entry-images');

create policy entry_images_insert_admin
on storage.objects
for insert
to authenticated
with check (
  bucket_id = 'entry-images'
  and (select private.is_admin())
);

create policy entry_images_update_admin
on storage.objects
for update
to authenticated
using (
  bucket_id = 'entry-images'
  and (select private.is_admin())
)
with check (
  bucket_id = 'entry-images'
  and (select private.is_admin())
);

create policy entry_images_delete_admin
on storage.objects
for delete
to authenticated
using (
  bucket_id = 'entry-images'
  and (select private.is_admin())
);

create policy uploads_staging_select_admin
on storage.objects
for select
to authenticated
using (
  bucket_id = 'uploads-staging'
  and (select private.is_admin())
);

create policy uploads_staging_insert_admin
on storage.objects
for insert
to authenticated
with check (
  bucket_id = 'uploads-staging'
  and (select private.is_admin())
);

create policy uploads_staging_update_admin
on storage.objects
for update
to authenticated
using (
  bucket_id = 'uploads-staging'
  and (select private.is_admin())
)
with check (
  bucket_id = 'uploads-staging'
  and (select private.is_admin())
);

create policy uploads_staging_delete_admin
on storage.objects
for delete
to authenticated
using (
  bucket_id = 'uploads-staging'
  and (select private.is_admin())
);

commit;
