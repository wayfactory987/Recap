-- =====================================================================
-- Migration 002: teacher tools (levels, goals, private notes, topic notes,
-- parent contact numbers, message template).
-- Run ONCE in Supabase → SQL Editor, after schema.sql.
-- Everything here is private to the teacher. None of it is returned by the
-- public parent-link functions (get_shared_card / get_shared_progress).
-- =====================================================================

-- ---------- student level + goal ----------
alter table public.students
  add column level text not null default '' check (char_length(level) <= 60),
  add column goal  text not null default '' check (char_length(goal) <= 200);
grant update (level, goal) on public.students to authenticated;

-- ---------- private "note to self" on every card ----------
alter table public.lessons
  add column private_note text not null default '' check (char_length(private_note) <= 500);
grant insert (private_note) on public.lessons to authenticated;
grant update (private_note) on public.lessons to authenticated;

-- ---------- teacher's message template (e.g. in Bulgarian) ----------
alter table public.profiles
  add column message_template text not null default '' check (char_length(message_template) <= 300);
grant update (message_template) on public.profiles to authenticated;

-- ---------- parent contact (kept apart from students on purpose) ----------
create table public.parent_contacts (
  student_id  uuid primary key,
  owner_id    uuid not null default auth.uid(),
  parent_name text not null default '' check (char_length(parent_name) <= 80),
  phone       text not null check (phone ~ '^\+[1-9][0-9]{7,14}$'),
  foreign key (student_id, owner_id) references public.students (id, owner_id) on delete cascade
);
alter table public.parent_contacts enable row level security;

create policy contacts_select_own on public.parent_contacts
  for select to authenticated using (owner_id = (select auth.uid()));
create policy contacts_insert_own on public.parent_contacts
  for insert to authenticated with check (owner_id = (select auth.uid()));
create policy contacts_update_own on public.parent_contacts
  for update to authenticated
  using (owner_id = (select auth.uid())) with check (owner_id = (select auth.uid()));
create policy contacts_delete_own on public.parent_contacts
  for delete to authenticated using (owner_id = (select auth.uid()));

revoke all on public.parent_contacts from anon, authenticated;
grant select, delete on public.parent_contacts to authenticated;
grant insert (student_id, parent_name, phone) on public.parent_contacts to authenticated;
grant update (parent_name, phone) on public.parent_contacts to authenticated;

-- ---------- topic notes: "how to explain X to this child" ----------
create table public.student_notes (
  id         uuid primary key default gen_random_uuid(),
  owner_id   uuid not null default auth.uid(),
  student_id uuid not null,
  title      text not null check (char_length(btrim(title)) between 1 and 80),
  body       text not null default '' check (char_length(body) <= 1500),
  created_at timestamptz not null default now(),
  foreign key (student_id, owner_id) references public.students (id, owner_id) on delete cascade
);
create index student_notes_student_idx on public.student_notes (student_id, created_at desc);
alter table public.student_notes enable row level security;

create policy notes_select_own on public.student_notes
  for select to authenticated using (owner_id = (select auth.uid()));
create policy notes_insert_own on public.student_notes
  for insert to authenticated with check (owner_id = (select auth.uid()));
create policy notes_update_own on public.student_notes
  for update to authenticated
  using (owner_id = (select auth.uid())) with check (owner_id = (select auth.uid()));
create policy notes_delete_own on public.student_notes
  for delete to authenticated using (owner_id = (select auth.uid()));

revoke all on public.student_notes from anon, authenticated;
grant select, delete on public.student_notes to authenticated;
grant insert (student_id, title, body) on public.student_notes to authenticated;
grant update (title, body) on public.student_notes to authenticated;

create function public.enforce_note_cap()
returns trigger language plpgsql security definer set search_path = '' as $$
begin
  if (select count(*) from public.student_notes where student_id = new.student_id) >= 100 then
    raise exception 'note_cap' using errcode = 'P0001';
  end if;
  return new;
end $$;
revoke all on function public.enforce_note_cap() from public, anon, authenticated;
create trigger student_notes_cap before insert on public.student_notes
  for each row execute function public.enforce_note_cap();

-- ---------- one-query overview for the dashboard ----------
-- security_invoker = the caller's Row Level Security applies, so a teacher only sees their own rows.
create view public.student_overview with (security_invoker = true) as
select
  s.id, s.name, s.subject, s.level,
  (select count(*) from public.lessons c where c.student_id = s.id) as card_count,
  ll.lesson_date as last_date,
  ll.worked_on   as last_worked_on,
  ll.next_step   as last_next_step
from public.students s
left join lateral (
  select l.lesson_date, l.worked_on, l.next_step
  from public.lessons l
  where l.student_id = s.id
  order by l.lesson_date desc, l.created_at desc
  limit 1
) ll on true;

revoke all on public.student_overview from anon, authenticated;
grant select on public.student_overview to authenticated;
