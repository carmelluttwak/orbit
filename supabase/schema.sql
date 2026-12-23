-- Orbit database. Run once in Supabase: Dashboard > SQL Editor > New query > paste > Run.
-- Every table has Row Level Security: a user only sees their own rows, plus what
-- people they are linked to (accepted friends / family) are allowed to see.

create extension if not exists pgcrypto;

-- ---------- profiles ----------
create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  name text not null default '',
  code text unique not null,
  role text not null default 'teen' check (role in ('teen','parent')),
  created_at timestamptz not null default now()
);
alter table public.profiles enable row level security;

-- create a profile with a random invite code for every new account
create or replace function public.handle_new_user() returns trigger
language plpgsql security definer set search_path = public as $$
declare c text;
begin
  loop
    c := upper(substr(translate(encode(gen_random_bytes(6),'base64'),'+/=0O1Il','XYZ2Q3JK'),1,4)) || '-' || lpad((floor(random()*10000))::int::text,4,'0');
    exit when not exists (select 1 from public.profiles where code = c);
  end loop;
  insert into public.profiles(id, code) values (new.id, c) on conflict do nothing;
  return new;
end $$;
drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created after insert on auth.users
  for each row execute function public.handle_new_user();

-- ---------- links (friends and family) ----------
create table if not exists public.links (
  id uuid primary key default gen_random_uuid(),
  a uuid not null references public.profiles(id) on delete cascade,  -- who asked
  b uuid not null references public.profiles(id) on delete cascade,  -- who must accept
  kind text not null check (kind in ('friend','family')),
  status text not null default 'pending' check (status in ('pending','accepted')),
  created_at timestamptz not null default now(),
  unique (a, b, kind)
);
alter table public.links enable row level security;

create or replace function public.linked(x uuid, y uuid, k text default null) returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.links l where l.status = 'accepted'
    and (k is null or l.kind = k)
    and ((l.a = x and l.b = y) or (l.a = y and l.b = x)));
$$;

drop policy if exists "links: participants read" on public.links;
create policy "links: participants read" on public.links for select using (auth.uid() in (a, b));
drop policy if exists "links: participants delete" on public.links;
create policy "links: participants delete" on public.links for delete using (auth.uid() in (a, b));

drop policy if exists "profiles: self or linked" on public.profiles;
create policy "profiles: self or linked" on public.profiles for select using (
  id = auth.uid() or exists (select 1 from public.links l where (l.a = auth.uid() and l.b = id) or (l.b = auth.uid() and l.a = id)));
drop policy if exists "profiles: self update" on public.profiles;
create policy "profiles: self update" on public.profiles for update using (id = auth.uid()) with check (id = auth.uid());

-- send a request by invite code (codes are not searchable, so this runs as definer)
create or replace function public.request_link(p_code text, p_kind text) returns text
language plpgsql security definer set search_path = public as $$
declare other uuid;
begin
  if p_kind not in ('friend','family') then return 'bad_kind'; end if;
  select id into other from public.profiles where code = upper(trim(p_code));
  if other is null then return 'not_found'; end if;
  if other = auth.uid() then return 'self'; end if;
  if exists (select 1 from public.links where kind = p_kind and ((a = auth.uid() and b = other) or (a = other and b = auth.uid()))) then return 'exists'; end if;
  insert into public.links(a, b, kind) values (auth.uid(), other, p_kind);
  return 'sent';
end $$;

create or replace function public.accept_link(p_id uuid) returns void
language sql security definer set search_path = public as $$
  update public.links set status = 'accepted' where id = p_id and b = auth.uid();
$$;

-- ---------- private app data (sync between the user's own devices) ----------
create table if not exists public.user_data (
  user_id uuid not null references auth.users(id) on delete cascade,
  key text not null,
  v jsonb,
  t bigint not null default 0,
  primary key (user_id, key)
);
alter table public.user_data enable row level security;
drop policy if exists "user_data: own" on public.user_data;
create policy "user_data: own" on public.user_data for all using (user_id = auth.uid()) with check (user_id = auth.uid());

-- ---------- free/busy (never titles or places) ----------
create table if not exists public.busy (
  user_id uuid primary key references auth.users(id) on delete cascade,
  blocks jsonb not null default '[]',   -- [{"d":"2026-12-24","from":"08:00","to":"14:30"}]
  updated_at timestamptz not null default now()
);
alter table public.busy enable row level security;
drop policy if exists "busy: own write" on public.busy;
create policy "busy: own write" on public.busy for all using (user_id = auth.uid()) with check (user_id = auth.uid());
drop policy if exists "busy: linked read" on public.busy;
create policy "busy: linked read" on public.busy for select using (user_id = auth.uid() or public.linked(auth.uid(), user_id));

-- ---------- groups, chat, polls ----------
create table if not exists public.groups (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  created_by uuid not null references auth.users(id) on delete cascade,
  created_at timestamptz not null default now()
);
create table if not exists public.group_members (
  group_id uuid references public.groups(id) on delete cascade,
  user_id uuid references auth.users(id) on delete cascade,
  primary key (group_id, user_id)
);
create table if not exists public.messages (
  id uuid primary key default gen_random_uuid(),
  group_id uuid not null references public.groups(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  text text not null check (length(text) between 1 and 2000),
  created_at timestamptz not null default now()
);
create table if not exists public.polls (
  id uuid primary key default gen_random_uuid(),
  group_id uuid not null references public.groups(id) on delete cascade,
  created_by uuid not null references auth.users(id) on delete cascade,
  q text not null,
  opts jsonb not null,
  created_at timestamptz not null default now()
);
create table if not exists public.poll_votes (
  poll_id uuid references public.polls(id) on delete cascade,
  user_id uuid references auth.users(id) on delete cascade,
  opt int not null,
  primary key (poll_id, user_id)
);
alter table public.groups enable row level security;
alter table public.group_members enable row level security;
alter table public.messages enable row level security;
alter table public.polls enable row level security;
alter table public.poll_votes enable row level security;

create or replace function public.in_group(g uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.group_members where group_id = g and user_id = auth.uid());
$$;

drop policy if exists "groups: members read" on public.groups;
create policy "groups: members read" on public.groups for select using (public.in_group(id));
drop policy if exists "members: members read" on public.group_members;
create policy "members: members read" on public.group_members for select using (public.in_group(group_id));
drop policy if exists "members: leave" on public.group_members;
create policy "members: leave" on public.group_members for delete using (user_id = auth.uid());
drop policy if exists "messages: members read" on public.messages;
create policy "messages: members read" on public.messages for select using (public.in_group(group_id));
drop policy if exists "messages: members write" on public.messages;
create policy "messages: members write" on public.messages for insert with check (user_id = auth.uid() and public.in_group(group_id));
drop policy if exists "messages: delete own" on public.messages;
create policy "messages: delete own" on public.messages for delete using (user_id = auth.uid());
drop policy if exists "polls: members" on public.polls;
create policy "polls: members" on public.polls for select using (public.in_group(group_id));
drop policy if exists "polls: members write" on public.polls;
create policy "polls: members write" on public.polls for insert with check (created_by = auth.uid() and public.in_group(group_id));
drop policy if exists "votes: members read" on public.poll_votes;
create policy "votes: members read" on public.poll_votes for select using (exists (select 1 from public.polls p where p.id = poll_id and public.in_group(p.group_id)));
drop policy if exists "votes: own" on public.poll_votes;
create policy "votes: own" on public.poll_votes for insert with check (user_id = auth.uid() and exists (select 1 from public.polls p where p.id = poll_id and public.in_group(p.group_id)));
drop policy if exists "votes: change own" on public.poll_votes;
create policy "votes: change own" on public.poll_votes for update using (user_id = auth.uid());

-- a group can only contain accepted friends of its creator
create or replace function public.create_group(p_name text, p_members uuid[]) returns uuid
language plpgsql security definer set search_path = public as $$
declare g uuid; m uuid;
begin
  insert into public.groups(name, created_by) values (p_name, auth.uid()) returning id into g;
  insert into public.group_members values (g, auth.uid());
  foreach m in array coalesce(p_members, '{}') loop
    if public.linked(auth.uid(), m, 'friend') then insert into public.group_members values (g, m) on conflict do nothing; end if;
  end loop;
  return g;
end $$;

-- ---------- rides ----------
create table if not exists public.rides (
  id uuid primary key default gen_random_uuid(),
  teen uuid not null references auth.users(id) on delete cascade,
  d date not null,
  time text not null default '',
  from_place text not null default '',
  to_place text not null,
  note text not null default '',
  status text not null default 'pending' check (status in ('pending','approved','declined','other_time')),
  reply text not null default '',
  driver uuid references auth.users(id) on delete set null,
  created_at timestamptz not null default now()
);
alter table public.rides enable row level security;
drop policy if exists "rides: teen" on public.rides;
create policy "rides: teen" on public.rides for all using (teen = auth.uid()) with check (teen = auth.uid());
drop policy if exists "rides: family read" on public.rides;
create policy "rides: family read" on public.rides for select using (public.linked(auth.uid(), teen, 'family'));
drop policy if exists "rides: family answer" on public.rides;
create policy "rides: family answer" on public.rides for update using (public.linked(auth.uid(), teen, 'family'));

-- ---------- AI usage cap (written only by the edge function) ----------
create table if not exists public.ai_usage (
  user_id uuid references auth.users(id) on delete cascade,
  d date not null default current_date,
  n int not null default 0,
  primary key (user_id, d)
);
alter table public.ai_usage enable row level security;
drop policy if exists "ai_usage: read own" on public.ai_usage;
create policy "ai_usage: read own" on public.ai_usage for select using (user_id = auth.uid());

-- ---------- delete my account and everything in it ----------
create or replace function public.delete_me() returns void
language sql security definer set search_path = public, auth as $$
  delete from storage.objects where bucket_id = 'photos' and (storage.foldername(name))[1] = auth.uid()::text;
  delete from auth.users where id = auth.uid();
$$;

-- ---------- live updates ----------
do $$ begin
  begin alter publication supabase_realtime add table public.messages; exception when others then null; end;
  begin alter publication supabase_realtime add table public.rides; exception when others then null; end;
  begin alter publication supabase_realtime add table public.links; exception when others then null; end;
  begin alter publication supabase_realtime add table public.poll_votes; exception when others then null; end;
end $$;

-- ---------- photos ----------
-- Public bucket: a photo can be opened only by someone who has its long random link;
-- the bucket cannot be listed. Each user can only upload into their own folder.
insert into storage.buckets (id, name, public) values ('photos', 'photos', true) on conflict do nothing;
drop policy if exists "photos: own upload" on storage.objects;
create policy "photos: own upload" on storage.objects for insert to authenticated
  with check (bucket_id = 'photos' and (storage.foldername(name))[1] = auth.uid()::text);
drop policy if exists "photos: own delete" on storage.objects;
create policy "photos: own delete" on storage.objects for delete to authenticated
  using (bucket_id = 'photos' and (storage.foldername(name))[1] = auth.uid()::text);
