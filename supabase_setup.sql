-- ============================================================================
-- SRYC Topluluk Mod Platformu — Supabase Kurulum SQL'i
-- Kullanım: Supabase Dashboard -> SQL Editor -> New query -> Yapıştır -> Run
-- Özellikler:
--   - Sadece .mcaddon ve .mcpack (Minecraft Bedrock) kabul eder (DB + Storage!)
--   - Onaylı yayın: Yüklenen her mod 'pending' başlar, admin onaylayınca görünür
--   - Modu Bildir sistemi: Şikâyetleri sadece admin görür ve yönetir
--   - Güvenli indirme sayacı (RPC)
-- ============================================================================

-- 1) Admin tablosu (e-posta kodda/GitHub'da açıkta kalmasın!)
create table if not exists public.admins (
  user_id uuid primary key references auth.users(id) on delete cascade,
  created_at timestamptz not null default now()
);

alter table public.admins enable row level security;

drop policy if exists "admins_read_self" on public.admins;
create policy "admins_read_self"
  on public.admins for select
  to authenticated
  using (auth.uid() = user_id);

-- Yardımcı admin kontrol fonksiyonu
create or replace function public.is_admin()
returns boolean
language sql
security definer
stable
set search_path = public
as $$
  select exists (
    select 1 from public.admins where user_id = auth.uid()
  );
$$;

-- 2) Topluluk Modları tablosu
create table if not exists public.mods (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  author_name text not null check (char_length(trim(author_name)) between 2 and 40),
  title text not null check (char_length(trim(title)) between 3 and 80),
  description text not null check (char_length(trim(description)) between 10 and 1500),
  category text not null check (category in ('eklenti', 'texture', 'harita')),
  mc_version text not null default '1.21+' check (char_length(trim(mc_version)) between 1 and 30),
  mod_version text not null default '1.0.0' check (char_length(trim(mod_version)) between 1 and 20),
  file_name text not null check (file_name ~* '\.(mcaddon|mcpack)$'),
  file_path text not null unique check (file_path ~* '\.(mcaddon|mcpack)$'),
  file_size bigint not null check (file_size > 0 and file_size <= 26214400),
  cover_path text check (cover_path is null or cover_path ~* '\.(jpg|jpeg|png|webp)$'),
  status text not null default 'pending' check (status in ('pending', 'approved', 'rejected')),
  admin_note text default '',
  download_count bigint not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_mods_status_created on public.mods (status, created_at desc);
create index if not exists idx_mods_user on public.mods (user_id);

-- INSERT sırasında sahte onay veya sahte indirme sayısını engelle!
create or replace function public.enforce_mod_insert()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  new.user_id := auth.uid();
  new.status := 'pending';
  new.download_count := 0;
  new.admin_note := '';
  new.created_at := now();
  new.updated_at := now();
  return new;
end;
$$;

drop trigger if exists trg_enforce_mod_insert on public.mods;
create trigger trg_enforce_mod_insert
  before insert on public.mods
  for each row execute function public.enforce_mod_insert();

-- UPDATE sırasında admin olmayanların status / download_count değiştirmesini engelle!
create or replace function public.enforce_mod_update()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if not public.is_admin() then
    new.status := old.status;
    new.download_count := old.download_count;
    new.admin_note := old.admin_note;
    new.user_id := old.user_id;
  end if;
  new.updated_at := now();
  return new;
end;
$$;

drop trigger if exists trg_enforce_mod_update on public.mods;
create trigger trg_enforce_mod_update
  before update on public.mods
  for each row execute function public.enforce_mod_update();

alter table public.mods enable row level security;

drop policy if exists "mods_select_public_or_owner_or_admin" on public.mods;
create policy "mods_select_public_or_owner_or_admin"
  on public.mods for select
  using (
    status = 'approved'
    or auth.uid() = user_id
    or public.is_admin()
  );

drop policy if exists "mods_insert_auth" on public.mods;
create policy "mods_insert_auth"
  on public.mods for insert
  to authenticated
  with check (auth.uid() = user_id);

drop policy if exists "mods_update_admin" on public.mods;
create policy "mods_update_admin"
  on public.mods for update
  to authenticated
  using (public.is_admin())
  with check (public.is_admin());

drop policy if exists "mods_delete_owner_or_admin" on public.mods;
create policy "mods_delete_owner_or_admin"
  on public.mods for delete
  to authenticated
  using (auth.uid() = user_id or public.is_admin());

-- 3) Güvenli indirme sayacı RPC
create or replace function public.increment_download(target_mod_id uuid)
returns void
language plpgsql
security definer
set search_path = public
as $$
begin
  update public.mods
    set download_count = download_count + 1
  where id = target_mod_id and status = 'approved';
end;
$$;

grant execute on function public.increment_download(uuid) to anon, authenticated;

-- 4) Modu Bildir (Reports) tablosu
create table if not exists public.mod_reports (
  id uuid primary key default gen_random_uuid(),
  mod_id uuid not null references public.mods(id) on delete cascade,
  reporter_id uuid references auth.users(id) on delete set null,
  reason text not null check (reason in ('virus', 'calinti', 'bozuk', 'uygunsuz', 'diger')),
  details text not null default '' check (char_length(details) <= 600),
  resolved boolean not null default false,
  created_at timestamptz not null default now()
);

create index if not exists idx_reports_resolved on public.mod_reports (resolved, created_at desc);

alter table public.mod_reports enable row level security;

drop policy if exists "reports_insert_anyone" on public.mod_reports;
create policy "reports_insert_anyone"
  on public.mod_reports for insert
  with check (
    exists (
      select 1 from public.mods m
      where m.id = mod_id and m.status = 'approved'
    )
  );

drop policy if exists "reports_admin_select" on public.mod_reports;
create policy "reports_admin_select"
  on public.mod_reports for select
  to authenticated
  using (public.is_admin());

drop policy if exists "reports_admin_update" on public.mod_reports;
create policy "reports_admin_update"
  on public.mod_reports for update
  to authenticated
  using (public.is_admin())
  with check (public.is_admin());

drop policy if exists "reports_admin_delete" on public.mod_reports;
create policy "reports_admin_delete"
  on public.mod_reports for delete
  to authenticated
  using (public.is_admin());

-- 5) Storage kovaları: mod-files (max 25 MB) & mod-covers (max 5 MB)
insert into storage.buckets (id, name, public, file_size_limit)
values ('mod-files', 'mod-files', true, 26214400)
on conflict (id) do update
  set public = excluded.public,
      file_size_limit = excluded.file_size_limit;

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('mod-covers', 'mod-covers', true, 5242880, array['image/jpeg', 'image/png', 'image/webp'])
on conflict (id) do update
  set public = excluded.public,
      file_size_limit = excluded.file_size_limit,
      allowed_mime_types = excluded.allowed_mime_types;

-- mod-files politikaları (SADECE .mcaddon ve .mcpack!)
drop policy if exists "mod_files_public_read" on storage.objects;
create policy "mod_files_public_read"
  on storage.objects for select
  using (bucket_id = 'mod-files');

drop policy if exists "mod_files_auth_upload_bedrock_only" on storage.objects;
create policy "mod_files_auth_upload_bedrock_only"
  on storage.objects for insert
  to authenticated
  with check (
    bucket_id = 'mod-files'
    and (storage.foldername(name))[1] = auth.uid()::text
    and name ~* '\.(mcaddon|mcpack)$'
  );

drop policy if exists "mod_files_owner_or_admin_delete" on storage.objects;
create policy "mod_files_owner_or_admin_delete"
  on storage.objects for delete
  to authenticated
  using (
    bucket_id = 'mod-files'
    and (
      (storage.foldername(name))[1] = auth.uid()::text
      or public.is_admin()
    )
  );

-- mod-covers politikaları (SADECE jpg/jpeg/png/webp!)
drop policy if exists "mod_covers_public_read" on storage.objects;
create policy "mod_covers_public_read"
  on storage.objects for select
  using (bucket_id = 'mod-covers');

drop policy if exists "mod_covers_auth_upload" on storage.objects;
create policy "mod_covers_auth_upload"
  on storage.objects for insert
  to authenticated
  with check (
    bucket_id = 'mod-covers'
    and (storage.foldername(name))[1] = auth.uid()::text
    and name ~* '\.(jpg|jpeg|png|webp)$'
  );

drop policy if exists "mod_covers_owner_or_admin_delete" on storage.objects;
create policy "mod_covers_owner_or_admin_delete"
  on storage.objects for delete
  to authenticated
  using (
    bucket_id = 'mod-covers'
    and (
      (storage.foldername(name))[1] = auth.uid()::text
      or public.is_admin()
    )
  );

-- 5b) Rol yetkileri (RLS aktifken yeni Supabase projelerinde açıkça gerekir!)
grant usage on schema public to anon, authenticated;
grant select on public.mods to anon, authenticated;
grant insert, update, delete on public.mods to authenticated;
grant select on public.admins to authenticated;
grant insert on public.mod_reports to anon, authenticated;
grant select, update, delete on public.mod_reports to authenticated;
grant execute on function public.is_admin() to authenticated;
grant execute on function public.increment_download(uuid) to anon, authenticated;

-- ============================================================================
-- 6) KENDİNİ ADMIN YAPMAK İÇİN (yukle.html'den hesabını açtıktan sonra!):
-- Aşağıdaki satırda kendi e-postanı yazıp TEK BAŞINA çalıştır:
--
--   insert into public.admins (user_id)
--   select id from auth.users where email = 'BURAYA_ADMIN_EPOSTAN@ornek.com'
--   on conflict do nothing;
-- ============================================================================
