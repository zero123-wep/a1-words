-- القياس بقى idempotent: مفتاح فريد لكل حدث، وإدخال متكرر بيتجاهل بدل ما يفشل
alter table public.client_telemetry add column if not exists event_id text;
create unique index if not exists client_telemetry_event_id_key on public.client_telemetry (event_id);
comment on column public.client_telemetry.event_id is 'مفتاح الحدث على العميل — بيمنع تكرار نفس الصف';
