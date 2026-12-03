-- اشتراكات إشعارات الموبايل (Web Push) — لم تُطبَّق بعد.
-- كل صف اشتراك متصفح واحد لطالب واحد. الإرسال يحتاج مفتاح VAPID محفوظ في المستودع/الـ Worker.
begin;

create table if not exists public.push_subscriptions (
    id bigserial primary key,
    user_id uuid not null references auth.users(id) on delete cascade,
    endpoint text not null,
    p256dh text not null,
    auth_key text not null,
    user_agent text,
    created_at timestamptz not null default now(),
    last_ok_at timestamptz,
    failed_count smallint not null default 0,
    unique (endpoint)
);

alter table public.push_subscriptions enable row level security;
revoke all on public.push_subscriptions from anon;
grant select, insert, update, delete on public.push_subscriptions to authenticated;

-- الطالب بيشوف/يعدّل اشتراكاته هو بس.
drop policy if exists ps_own_all on public.push_subscriptions;
create policy ps_own_all on public.push_subscriptions
    for all to authenticated
    using (user_id = auth.uid()) with check (user_id = auth.uid());

-- عند إنشاء إشعار جديد، المطلوب من الـ Worker/المجدول يقرأ الاشتراكات المستهدفة فقط.
create or replace function public.push_targets(p_notification_id bigint)
returns table (user_id uuid, endpoint text, p256dh text, auth_key text)
language sql security definer set search_path to 'public' as $$
  select s.user_id, s.endpoint, s.p256dh, s.auth_key
  from public.push_subscriptions s
  join public.profiles pr on pr.id = s.user_id
  join public.notifications n on n.id = p_notification_id
  where n.status = 'live'
    and (n.faculty is null or pr.faculty = n.faculty)
    and (n.department is null or pr.department = n.department)
    and (n.year is null or pr.year = n.year)
    and (n.track is null or pr.track = n.track)
    and s.failed_count < 5;
$$;
revoke all on function public.push_targets(bigint) from anon, authenticated;

commit;
