-- سجل نداءات المدرب: حد الاستخدام لكل مستخدم + سجل للتدقيق.
-- كل الصفوف محمية بـ RLS: المستخدم بيقرأ ويكتب صفوفه هو بس.
create table if not exists public.coach_calls (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  kind text not null default 'coach',
  created_at timestamptz not null default now()
);

create index if not exists coach_calls_user_time on public.coach_calls (user_id, created_at desc);

alter table public.coach_calls enable row level security;
alter table public.coach_calls force row level security;

drop policy if exists coach_calls_select_own on public.coach_calls;
create policy coach_calls_select_own on public.coach_calls
  for select using (auth.uid() = user_id);

drop policy if exists coach_calls_insert_own on public.coach_calls;
create policy coach_calls_insert_own on public.coach_calls
  for insert with check (auth.uid() = user_id);

-- مفيش update ولا delete: السجل للقراءة والإضافة بس.
revoke all on public.coach_calls from anon;
grant select, insert on public.coach_calls to authenticated;
