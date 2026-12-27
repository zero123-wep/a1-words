-- أعمدة نموذج الإتقان (شوهد/اتذكر/اتنتج) — بتخلي المزامنة تنقل التفاصيل بالظبط
alter table public.user_word_progress
  add column if not exists box int not null default -1,
  add column if not exists recall int not null default 0,
  add column if not exists produce int not null default 0,
  add column if not exists seen int not null default 0,
  add column if not exists bad int not null default 0,
  add column if not exists lapses int not null default 0,
  add column if not exists due_on date;

-- نفس سياسات الملكية شغالة على الجدول كله (RLS على مستوى الصف، مش العمود)
comment on column public.user_word_progress.recall is 'عدد الاستدعاءات الصح (مش ضغطات فاكرها)';
comment on column public.user_word_progress.produce is 'عدد مرات الإنتاج الصح (نطق/كتابة)';
