-- بند ٥ (مفيش إشعار للطرف المتأثر): الإشعارات كانت بتوصل لصاحب الاقتراح بس.
-- هنا نضيف: صاحب التجربة يعرف لما تجربته تتنشر أو تترفض، والمشرف يعرف قرار طلبه،
-- والحساب المتأثر يعرف لما صلاحياته تتضاف أو تتشال نتيجة طلب اتوافق عليه.
begin;

-- ١) التجارب: قرار على التجربة → إشعار لصاحبها
create or replace function public.notif_exp_status() returns trigger
language plpgsql security definer set search_path to 'public' as $$
declare v_state text; v_title text;
begin
  if new.status is not distinct from old.status then return new; end if;
  v_state := case new.status when 'published' then 'اتنشرت' when 'rejected' then 'اترفضت' else new.status end;
  v_title := case new.status when 'published' then 'تجربتك اتنشرت' when 'rejected' then 'تجربتك اترفضت' else 'تحديث على تجربتك' end;
  perform public.notif_user(
    new.user_id, 'experience', v_title,
    'تجربة «' || left(new.title, 60) || '» ' || v_state || '.',
    '/experiences',
    'exp:' || new.id::text || ':' || new.status
  );
  return new;
end $$;
revoke all on function public.notif_exp_status() from anon, public;

drop trigger if exists notif_t_exp on public.experiences;
create trigger notif_t_exp after update of status on public.experiences
  for each row execute function public.notif_exp_status();

-- ٢) طلبات المشرفين: قرار على الطلب → إشعار لمقدّم الطلب، وإشعار للحساب المتأثر لو الطلب اتوافق عليه
create or replace function public.notif_req_status() returns trigger
language plpgsql security definer set search_path to 'public' as $$
declare v_decision text; v_target uuid;
begin
  if new.status is not distinct from old.status or new.status = 'pending' then return new; end if;
  v_decision := case new.status when 'approved' then 'اتوافق عليه' when 'rejected' then 'اترفض' else new.status end;

  perform public.notif_user(
    new.requested_by, 'admin_request',
    case new.status when 'approved' then 'طلبك اتوافق عليه' else 'طلبك اترفض' end,
    'طلب «' || case new.action when 'add' then 'إضافة مشرف' else 'إزالة مشرف' end || '» لـ' || new.target_email || ' ' || v_decision || '.',
    '/admin',
    'req:' || new.id::text || ':' || new.status
  );

  if new.status = 'approved' then
    select p.id into v_target from public.profiles p where lower(p.email) = lower(new.target_email) limit 1;
    if v_target is not null then
      perform public.notif_user(
        v_target, 'grant_change',
        case new.action when 'add' then 'اتضافت لك صلاحيات إشراف' else 'اتشالت صلاحياتك الإشرافية' end,
        'التغيير ده اتعمل من إدارة المنصة. لو مش متوقع، كلّم فريق المنصة.',
        '/admin',
        'grantchg:' || new.id::text
      );
    end if;
  end if;
  return new;
end $$;
revoke all on function public.notif_req_status() from anon, public;

drop trigger if exists notif_t_req on public.admin_requests;
create trigger notif_t_req after update of status on public.admin_requests
  for each row execute function public.notif_req_status();

commit;
