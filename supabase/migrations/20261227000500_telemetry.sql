-- مراقبة من السيرفر: أخطاء الواجهة وزمن الفتح — صفوف مملوكة للمستخدم، RLS مفعّل ومفروض
create table if not exists public.client_telemetry (
  id bigserial primary key,
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  kind text not null check (kind in ('error','boot','slow')),
  ver text,
  msg text,
  where_ text,
  ms int,
  ua text,
  created_at timestamptz not null default now()
);
create index if not exists client_telemetry_created_idx on public.client_telemetry (created_at desc);

alter table public.client_telemetry enable row level security;
alter table public.client_telemetry force row level security;

grant select, insert, delete on public.client_telemetry to authenticated;
revoke all on public.client_telemetry from anon;

drop policy if exists client_telemetry_select_own on public.client_telemetry;
create policy client_telemetry_select_own on public.client_telemetry for select to authenticated using (auth.uid() = user_id);
drop policy if exists client_telemetry_insert_own on public.client_telemetry;
create policy client_telemetry_insert_own on public.client_telemetry for insert to authenticated with check (auth.uid() = user_id);
drop policy if exists client_telemetry_delete_own on public.client_telemetry;
create policy client_telemetry_delete_own on public.client_telemetry for delete to authenticated using (auth.uid() = user_id);
