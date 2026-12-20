-- Email verification that never blocks an account.
--
-- Sign-up no longer waits for an email (Confirm email is off), so the platform
-- keeps its own record of whether the address was ever proven. Existing rows are
-- marked verified: every one of them confirmed their address under the old flow.
-- New rows start NULL and stay that way until the student enters the code from
-- the confirmation email, which the platform shows as a standing notice.

alter table public.profiles
    add column if not exists email_verified_at timestamp with time zone;

update public.profiles
   set email_verified_at = coalesce(created_at, now())
 where email_verified_at is null;

comment on column public.profiles.email_verified_at is
    'When the student proved the address with the code from the confirmation email. NULL means the notice stays on screen.';

-- Called by the Worker with the student's own token, right after Supabase
-- accepted the code. Identity comes from the session, never from the body.
create or replace function public.email_verify_mark()
returns timestamp with time zone
language plpgsql
security definer
set search_path to 'public'
as $$
declare
    v_uid uuid := auth.uid();
    v_at  timestamp with time zone;
begin
    if v_uid is null then
        raise exception 'سجّل دخولك أولًا' using errcode = '42501';
    end if;
    update public.profiles
       set email_verified_at = coalesce(email_verified_at, now())
     where id = v_uid
     returning email_verified_at into v_at;
    return v_at;
end;
$$;

revoke all on function public.email_verify_mark() from public;
grant execute on function public.email_verify_mark() to authenticated;

-- The screen reads its own row through the existing profile select policy; this
-- view keeps the answer to one boolean so the page does not need the column.
create or replace function public.email_verified()
returns boolean
language sql
stable
security definer
set search_path to 'public'
as $$
    select exists (
        select 1 from public.profiles p
         where p.id = auth.uid() and p.email_verified_at is not null
    );
$$;

revoke all on function public.email_verified() from public;
grant execute on function public.email_verified() to authenticated;
