-- سجل أحداث التعلّم: كل حدث مهم (درس، وحدة، جلسة، تدريب) بيتسجل بصف مملوك للمستخدم
create table if not exists public.activity_log (
  id bigserial primary key,
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  event_id text,
  kind text not null,
  ref text,
  label text,
  score int,
  meta jsonb,
  created_at timestamptz not null default now()
);
create unique index if not exists activity_log_event_id_key on public.activity_log (event_id);
create index if not exists activity_log_user_created_idx on public.activity_log (user_id, created_at desc);

alter table public.activity_log enable row level security;
alter table public.activity_log force row level security;
grant select, insert, delete on public.activity_log to authenticated;
revoke all on public.activity_log from anon;

drop policy if exists activity_log_select_own on public.activity_log;
create policy activity_log_select_own on public.activity_log for select to authenticated using (auth.uid() = user_id);
drop policy if exists activity_log_insert_own on public.activity_log;
create policy activity_log_insert_own on public.activity_log for insert to authenticated with check (auth.uid() = user_id);
drop policy if exists activity_log_delete_own on public.activity_log;
create policy activity_log_delete_own on public.activity_log for delete to authenticated using (auth.uid() = user_id);
