-- =============================================
-- ACADEMY APP — SUPABASE SCHEMA (COMPLETE)
-- Run this in Supabase SQL Editor
-- =============================================

create extension if not exists "uuid-ossp";

-- ── CLEANUP ───────────────────────────────────
drop table if exists public.lectures          cascade;
drop table if exists public.payments          cascade;
drop table if exists public.schedule_events   cascade;
drop table if exists public.messages          cascade;
drop table if exists public.grades            cascade;
drop table if exists public.subject_enrollments cascade;
drop table if exists public.subjects          cascade;
drop table if exists public.courses           cascade;
drop table if exists public.profiles          cascade;

drop trigger if exists on_auth_user_created on auth.users;
drop function if exists public.handle_new_user();

-- ── GRANT SCHEMA USAGE ────────────────────────
grant usage on schema public to anon, authenticated;

-- ══════════════════════════════════════════════
-- PROFILES
-- ══════════════════════════════════════════════
create table public.profiles (
  id         uuid references auth.users(id) on delete cascade primary key,
  full_name  text not null default '',
  avatar_url text,
  level      text not null default 'Elementary'
               check (level in ('Elementary','Intermediate','Advanced')),
  created_at timestamptz default now()
);

alter table public.profiles enable row level security;

create policy "profiles_select" on public.profiles
  for select to authenticated using (auth.uid() = id);

create policy "profiles_insert" on public.profiles
  for insert with check (auth.uid() = id);

create policy "profiles_update" on public.profiles
  for update to authenticated using (auth.uid() = id);

-- Service role có thể đọc tất cả profiles (dùng cho trigger)
create policy "profiles_select_service" on public.profiles
  for select to service_role using (true);

grant select, insert, update on public.profiles to authenticated;

-- Auto-create profile khi user đăng ký
create or replace function public.handle_new_user()
returns trigger language plpgsql security definer as $$
begin
  insert into public.profiles (id, full_name, avatar_url)
  values (
    new.id,
    coalesce(new.raw_user_meta_data->>'full_name', ''),
    new.raw_user_meta_data->>'avatar_url'
  )
  on conflict (id) do nothing;
  return new;
end;
$$;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute procedure public.handle_new_user();

-- ══════════════════════════════════════════════
-- COURSES
-- ══════════════════════════════════════════════
create table public.courses (
  id          uuid default uuid_generate_v4() primary key,
  title       text not null,
  description text,
  price       numeric(12,0) default 0,
  created_at  timestamptz default now()
);

alter table public.courses enable row level security;

create policy "courses_select" on public.courses
  for select using (true);

create policy "courses_insert" on public.courses
  for insert to authenticated with check (true);

create policy "courses_update" on public.courses
  for update to authenticated using (true);

grant select on public.courses to anon;
grant select, insert, update on public.courses to authenticated;

-- ══════════════════════════════════════════════
-- SUBJECTS
-- ══════════════════════════════════════════════
create table public.subjects (
  id         uuid default uuid_generate_v4() primary key,
  name       text not null,
  schedule   text,
  created_at timestamptz default now()
);

alter table public.subjects enable row level security;

create policy "subjects_select" on public.subjects
  for select using (true);

create policy "subjects_insert" on public.subjects
  for insert to authenticated with check (true);

create policy "subjects_update" on public.subjects
  for update to authenticated using (true);

grant select on public.subjects to anon;
grant select, insert, update on public.subjects to authenticated;

-- Seed data
insert into public.subjects (name, schedule) values
  ('Toán học',  'Mon 8:00-10:00, Wed 14:00-16:00'),
  ('Vật lý',    'Tue 9:00-11:00, Thu 15:00-17:00'),
  ('Hóa học',   'Wed 10:00-12:00, Fri 13:00-15:00'),
  ('Ngữ văn',   'Mon 14:00-16:00, Thu 8:00-10:00'),
  ('Lịch sử',   'Tue 13:00-15:00, Fri 9:00-11:00'),
  ('Tiếng Anh', 'Mon 10:00-12:00, Fri 14:00-16:00'),
  ('Tin học',   'Wed 8:00-10:00, Fri 10:00-12:00');

-- ══════════════════════════════════════════════
-- SUBJECT ENROLLMENTS
-- ══════════════════════════════════════════════
create table public.subject_enrollments (
  id          uuid default uuid_generate_v4() primary key,
  user_id     uuid references public.profiles(id) on delete cascade not null,
  subject_id  uuid references public.subjects(id) on delete cascade not null,
  progress    integer default 0 check (progress between 0 and 100),
  completed   boolean default false,
  enrolled_at timestamptz default now(),
  unique (user_id, subject_id)
);

alter table public.subject_enrollments enable row level security;

create policy "sub_enroll_select" on public.subject_enrollments
  for select to authenticated using (auth.uid() = user_id);

create policy "sub_enroll_insert" on public.subject_enrollments
  for insert to authenticated with check (auth.uid() = user_id);

create policy "sub_enroll_update" on public.subject_enrollments
  for update to authenticated using (auth.uid() = user_id);

create policy "sub_enroll_delete" on public.subject_enrollments
  for delete to authenticated using (auth.uid() = user_id);

grant select, insert, update, delete on public.subject_enrollments to authenticated;

-- ══════════════════════════════════════════════
-- GRADES
-- ══════════════════════════════════════════════
create table public.grades (
  id         uuid default uuid_generate_v4() primary key,
  user_id    uuid references public.profiles(id) on delete cascade not null,
  subject_id uuid references public.subjects(id) on delete cascade not null,
  tbtk       numeric(3,1) default 0 check (tbtk    between 0 and 10),
  diemthi    numeric(3,1) default 0 check (diemthi between 0 and 10),
  diemtk     numeric(3,1) default 0 check (diemtk  between 0 and 10),
  gpa        numeric(3,2) default 0 check (gpa     between 0 and 4),
  created_at timestamptz default now()
);

alter table public.grades enable row level security;

create policy "grades_select" on public.grades
  for select to authenticated using (auth.uid() = user_id);

create policy "grades_insert" on public.grades
  for insert to authenticated with check (auth.uid() = user_id);

create policy "grades_update" on public.grades
  for update to authenticated using (auth.uid() = user_id);

create policy "grades_delete" on public.grades
  for delete to authenticated using (auth.uid() = user_id);

grant select, insert, update, delete on public.grades to authenticated;

-- ══════════════════════════════════════════════
-- MESSAGES
-- ══════════════════════════════════════════════
create table public.messages (
  id          uuid default uuid_generate_v4() primary key,
  sender_id   uuid references public.profiles(id) on delete cascade not null,
  receiver_id uuid references public.profiles(id) on delete cascade not null,
  content     text not null,
  read        boolean default false,
  created_at  timestamptz default now()
);

alter table public.messages enable row level security;

create policy "messages_select" on public.messages
  for select to authenticated
  using (auth.uid() = sender_id or auth.uid() = receiver_id);

create policy "messages_insert" on public.messages
  for insert to authenticated
  with check (auth.uid() = sender_id);

create policy "messages_update" on public.messages
  for update to authenticated
  using (auth.uid() = receiver_id);

grant select, insert, update on public.messages to authenticated;

-- ══════════════════════════════════════════════
-- SCHEDULE EVENTS
-- ══════════════════════════════════════════════
create table public.schedule_events (
  id         uuid default uuid_generate_v4() primary key,
  user_id    uuid references public.profiles(id) on delete cascade not null,
  subject_id uuid references public.subjects(id) on delete cascade,
  title      text not null,
  date       date not null,
  start_time time not null,
  end_time   time not null,
  type       text default 'class'
               check (type in ('class','assignment','exam')),
  created_at timestamptz default now()
);

alter table public.schedule_events enable row level security;

create policy "schedule_select" on public.schedule_events
  for select to authenticated using (auth.uid() = user_id);

create policy "schedule_insert" on public.schedule_events
  for insert to authenticated with check (auth.uid() = user_id);

create policy "schedule_update" on public.schedule_events
  for update to authenticated using (auth.uid() = user_id);

create policy "schedule_delete" on public.schedule_events
  for delete to authenticated using (auth.uid() = user_id);

grant select, insert, update, delete on public.schedule_events to authenticated;

-- ══════════════════════════════════════════════
-- PAYMENTS
-- ══════════════════════════════════════════════
create table public.payments (
  id             uuid default uuid_generate_v4() primary key,
  user_id        uuid references public.profiles(id) on delete cascade not null,
  course_id      uuid references public.courses(id) on delete cascade not null,
  amount         numeric(12,0) not null,
  method         text not null
                   check (method in ('zalopay','momo','vietcombank','techcombank','mbbank')),
  status         text default 'pending'
                   check (status in ('pending','success','failed')),
  transaction_id text,
  created_at     timestamptz default now()
);

alter table public.payments enable row level security;

create policy "payments_select" on public.payments
  for select to authenticated using (auth.uid() = user_id);

create policy "payments_insert" on public.payments
  for insert to authenticated with check (auth.uid() = user_id);

create policy "payments_update" on public.payments
  for update to authenticated using (auth.uid() = user_id);

grant select, insert, update on public.payments to authenticated;

-- ══════════════════════════════════════════════
-- LECTURES
-- ══════════════════════════════════════════════
create table public.lectures (
  id          uuid default uuid_generate_v4() primary key,
  course_id   uuid references public.courses(id) on delete cascade not null,
  title       text not null,
  description text,
  content     text,
  video_url   text,
  duration    integer default 0,
  order_index integer default 0,
  created_at  timestamptz default now()
);

alter table public.lectures enable row level security;

create policy "lectures_select" on public.lectures
  for select to authenticated using (true);

grant select on public.lectures to authenticated;

-- ══════════════════════════════════════════════
-- VERIFY
-- ══════════════════════════════════════════════
select
  t.tablename,
  t.rowsecurity,
  count(p.policyname) as policy_count
from pg_tables t
left join pg_policies p on p.tablename = t.tablename and p.schemaname = 'public'
where t.schemaname = 'public'
group by t.tablename, t.rowsecurity
order by t.tablename;