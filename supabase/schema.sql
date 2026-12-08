-- =====================================================================
-- Recap database schema. Run once in Supabase → SQL Editor.
-- Security model: every table has Row Level Security (RLS). Users can only
-- touch their own rows. Parents (no account) read through two narrow,
-- token-gated functions that return only the fields a parent should see.
-- =====================================================================

create extension if not exists pgcrypto with schema extensions;

-- ---------- profiles ----------
create table public.profiles (
  id           uuid primary key references auth.users(id) on delete cascade,
  display_name text not null default '' check (char_length(display_name) <= 80),
  plan         text not null default 'free' check (plan in ('free', 'pro')),
  created_at   timestamptz not null default now()
);
alter table public.profiles enable row level security;

create policy profiles_select_own on public.profiles
  for select to authenticated using (id = (select auth.uid()));
create policy profiles_update_own on public.profiles
  for update to authenticated
  using (id = (select auth.uid())) with check (id = (select auth.uid()));

-- Users may change ONLY display_name. `plan` can only be changed with the
-- service role (e.g. a future billing webhook) or in the dashboard.
revoke all on public.profiles from anon, authenticated;
grant select on public.profiles to authenticated;
grant update (display_name) on public.profiles to authenticated;

create function public.handle_new_user()
returns trigger language plpgsql security definer set search_path = '' as $$
begin
  insert into public.profiles (id, display_name)
  values (new.id, left(coalesce(new.raw_user_meta_data ->> 'display_name', ''), 80));
  return new;
end $$;
revoke all on function public.handle_new_user() from public, anon, authenticated;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- ---------- students ----------
create table public.students (
  id            uuid primary key default gen_random_uuid(),
  owner_id      uuid not null default auth.uid() references auth.users(id) on delete cascade,
  name          text not null check (char_length(btrim(name)) between 1 and 60),
  subject       text not null default '' check (char_length(subject) <= 60),
  share_token   text not null unique default encode(extensions.gen_random_bytes(16), 'hex'),
  share_enabled boolean not null default true,
  created_at    timestamptz not null default now(),
  unique (id, owner_id)
);
create index students_owner_idx on public.students (owner_id, name);
alter table public.students enable row level security;

create policy students_select_own on public.students
  for select to authenticated using (owner_id = (select auth.uid()));
create policy students_insert_own on public.students
  for insert to authenticated with check (owner_id = (select auth.uid()));
create policy students_update_own on public.students
  for update to authenticated
  using (owner_id = (select auth.uid())) with check (owner_id = (select auth.uid()));
create policy students_delete_own on public.students
  for delete to authenticated using (owner_id = (select auth.uid()));

revoke all on public.students from anon, authenticated;
grant select, delete on public.students to authenticated;
grant insert (name, subject) on public.students to authenticated;
grant update (name, subject, share_enabled) on public.students to authenticated;

-- ---------- lessons (progress cards) ----------
create table public.lessons (
  id            uuid primary key default gen_random_uuid(),
  owner_id      uuid not null default auth.uid(),
  student_id    uuid not null,
  lesson_date   date not null default current_date
                check (lesson_date between date '2000-01-01' and date '2100-01-01'),
  worked_on     text not null check (char_length(btrim(worked_on)) between 1 and 500),
  win           text not null check (char_length(btrim(win)) between 1 and 300),
  next_step     text not null check (char_length(btrim(next_step)) between 1 and 300),
  share_token   text not null unique default encode(extensions.gen_random_bytes(16), 'hex'),
  share_enabled boolean not null default true,
  created_at    timestamptz not null default now(),
  -- A card can only ever point at a student owned by the same user:
  foreign key (student_id, owner_id) references public.students (id, owner_id) on delete cascade
);
create index lessons_student_idx on public.lessons (student_id, lesson_date desc);
alter table public.lessons enable row level security;

create policy lessons_select_own on public.lessons
  for select to authenticated using (owner_id = (select auth.uid()));
create policy lessons_insert_own on public.lessons
  for insert to authenticated with check (owner_id = (select auth.uid()));
create policy lessons_update_own on public.lessons
  for update to authenticated
  using (owner_id = (select auth.uid())) with check (owner_id = (select auth.uid()));
create policy lessons_delete_own on public.lessons
  for delete to authenticated using (owner_id = (select auth.uid()));

revoke all on public.lessons from anon, authenticated;
grant select, delete on public.lessons to authenticated;
grant insert (student_id, lesson_date, worked_on, win, next_step) on public.lessons to authenticated;
grant update (lesson_date, worked_on, win, next_step, share_enabled) on public.lessons to authenticated;

-- ---------- limits enforced in the database (the browser can't bypass them) ----------
create function public.enforce_student_limit()
returns trigger language plpgsql security definer set search_path = '' as $$
declare
  p text;
  n int;
begin
  select plan into p from public.profiles where id = new.owner_id;
  select count(*) into n from public.students where owner_id = new.owner_id;
  if coalesce(p, 'free') = 'free' and n >= 5 then
    raise exception 'free_plan_limit' using errcode = 'P0001';
  end if;
  if n >= 300 then
    raise exception 'student_cap' using errcode = 'P0001';
  end if;
  return new;
end $$;
revoke all on function public.enforce_student_limit() from public, anon, authenticated;
create trigger students_limit before insert on public.students
  for each row execute function public.enforce_student_limit();

create function public.enforce_lesson_rate()
returns trigger language plpgsql security definer set search_path = '' as $$
begin
  if (select count(*) from public.lessons
      where owner_id = new.owner_id and created_at > now() - interval '1 day') >= 200 then
    raise exception 'daily_card_cap' using errcode = 'P0001';
  end if;
  return new;
end $$;
revoke all on function public.enforce_lesson_rate() from public, anon, authenticated;
create trigger lessons_rate before insert on public.lessons
  for each row execute function public.enforce_lesson_rate();

-- ---------- what parents can see (no login, token required) ----------
-- Returns only: first name, subject, instructor display name, and the card text.
-- Never returns ids, emails, owner ids or other students.
create function public.get_shared_card(p_token text)
returns table (student_name text, subject text, instructor text,
               lesson_date date, worked_on text, win text, next_step text)
language sql stable security definer set search_path = '' as $$
  select s.name, s.subject, nullif(p.display_name, ''),
         l.lesson_date, l.worked_on, l.win, l.next_step
  from public.lessons l
  join public.students s on s.id = l.student_id and s.owner_id = l.owner_id
  join public.profiles p on p.id = l.owner_id
  where char_length(p_token) = 32
    and l.share_token = p_token
    and l.share_enabled
$$;

create function public.get_shared_progress(p_token text)
returns table (student_name text, subject text, instructor text,
               lesson_date date, worked_on text, win text, next_step text)
language sql stable security definer set search_path = '' as $$
  select s.name, s.subject, nullif(p.display_name, ''),
         l.lesson_date, l.worked_on, l.win, l.next_step
  from public.students s
  join public.profiles p on p.id = s.owner_id
  left join public.lessons l on l.student_id = s.id and l.owner_id = s.owner_id
  where char_length(p_token) = 32
    and s.share_token = p_token
    and s.share_enabled
  order by l.lesson_date desc nulls last, l.created_at desc
  limit 100
$$;

revoke all on function public.get_shared_card(text), public.get_shared_progress(text) from public;
grant execute on function public.get_shared_card(text), public.get_shared_progress(text) to anon, authenticated;

-- ---------- link rotation + account deletion ----------
create function public.rotate_student_token(p_student uuid)
returns text language plpgsql security definer set search_path = '' as $$
declare t text := encode(extensions.gen_random_bytes(16), 'hex');
begin
  update public.students set share_token = t
  where id = p_student and owner_id = (select auth.uid());
  if not found then raise exception 'not_found' using errcode = 'P0002'; end if;
  return t;
end $$;

create function public.rotate_lesson_token(p_lesson uuid)
returns text language plpgsql security definer set search_path = '' as $$
declare t text := encode(extensions.gen_random_bytes(16), 'hex');
begin
  update public.lessons set share_token = t
  where id = p_lesson and owner_id = (select auth.uid());
  if not found then raise exception 'not_found' using errcode = 'P0002'; end if;
  return t;
end $$;

-- Permanently deletes the caller's account and (via ON DELETE CASCADE) all their data.
create function public.delete_my_account()
returns void language plpgsql security definer set search_path = '' as $$
begin
  if (select auth.uid()) is null then raise exception 'not_authenticated'; end if;
  delete from auth.users where id = (select auth.uid());
end $$;

revoke all on function public.rotate_student_token(uuid), public.rotate_lesson_token(uuid),
  public.delete_my_account() from public, anon;
grant execute on function public.rotate_student_token(uuid), public.rotate_lesson_token(uuid),
  public.delete_my_account() to authenticated;
