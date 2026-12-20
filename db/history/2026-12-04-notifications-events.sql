-- Automatic notification events for the approved list (no experience/story events).
begin;

create or replace function public.notif_files() returns trigger language plpgsql security definer set search_path to 'public' as $$
begin
  if coalesce(new.status,'live') = 'live' then
    perform public.notif_auto('file.new', 'ملف جديد: '||coalesce(new.title,''),
      coalesce(new.course_code,'')||case when new.kind is null then '' else ' · '||new.kind end,
      null, 'file:'||new.id, new.faculty, new.department, new.year);
  end if;
  return new;
end $$;

create or replace function public.notif_schedules() returns trigger language plpgsql security definer set search_path to 'public' as $$
declare is_exam boolean := coalesce(new.sched_type,'') = 'exam';
begin
  if tg_op = 'INSERT' then
    perform public.notif_auto(case when is_exam then 'exam.new' else 'schedule.new' end,
      case when is_exam then 'جدول امتحانات جديد' else 'جدول دراسي جديد' end,
      coalesce(new.department,'')||' · '||coalesce(new.course,''),
      null, 'sched:'||new.id||':new', new.faculty, new.department, new.year);
  elsif tg_op = 'UPDATE' then
    if (old.start_time is distinct from new.start_time) or (old.end_time is distinct from new.end_time)
       or (old.day is distinct from new.day) or (old.exam_date is distinct from new.exam_date)
       or (old.course is distinct from new.course) or (old.room is distinct from new.room) then
      perform public.notif_auto(case when is_exam then 'exam.changed' else 'schedule.changed' end,
        case when is_exam then 'تغيّر في جدول الامتحانات' else 'تغيّر في الجدول الدراسي' end,
        coalesce(new.department,'')||' · '||coalesce(new.course,''),
        null, 'sched:'||new.id||':chg:'||extract(epoch from now())::bigint, new.faculty, new.department, new.year);
    end if;
  end if;
  return new;
end $$;

create or replace function public.notif_simple() returns trigger language plpgsql security definer set search_path to 'public' as $$
declare ev text; ttl text; lnk text; fac text; dep text; yr smallint;
begin
  if tg_table_name = 'scholarships' then
    ev := 'scholarship.new'; ttl := 'منحة جديدة: '||coalesce(new.ar, new.name, ''); lnk := '/scholarships';
  elsif tg_table_name = 'opportunities' then
    if coalesce(new.status,'') <> 'live' then return new; end if;
    ev := 'opportunity.new'; ttl := 'فرصة جديدة: '||coalesce(new.title,''); lnk := '/opportunities';
  elsif tg_table_name = 'news' then
    if coalesce(new.status,'') <> 'live' then return new; end if;
    ev := 'news.new'; ttl := 'خبر جديد: '||coalesce(new.title,''); lnk := '/news';
  elsif tg_table_name = 'research_resources' then
    if coalesce(new.status,'') <> 'live' then return new; end if;
    ev := 'research.new'; ttl := 'مصدر جديد: '||coalesce(new.ar, new.name, ''); lnk := '/research';
  elsif tg_table_name = 'lab_sims' then
    if coalesce(new.status,'') <> 'live' then return new; end if;
    ev := 'lab.new'; ttl := 'تجربة جديدة: '||coalesce(new.label,''); lnk := '/tools/lab';
  elsif tg_table_name = 'academic_courses' then
    ev := 'course.new'; ttl := 'مقرر جديد: '||coalesce(new.name,'');
    fac := new.faculty; dep := new.dept; yr := new.year;
  else
    return new;
  end if;
  perform public.notif_auto(ev, ttl, '', lnk, tg_table_name||':'||coalesce(new.id::text,'0'), fac, dep, yr);
  return new;
end $$;

create or replace function public.notif_program_open() returns trigger language plpgsql security definer set search_path to 'public' as $$
begin
  if new.is_open is true and coalesce(old.is_open, false) is not true then
    perform public.notif_auto('program.open', 'برنامج متميز اتفتح', new.program_id, null,
      'program:'||new.program_id||':open', null, null, null);
  end if;
  return new;
end $$;

drop trigger if exists notif_t_files on public.files;
create trigger notif_t_files after insert on public.files for each row execute function public.notif_files();
drop trigger if exists notif_t_sched_ins on public.schedules;
create trigger notif_t_sched_ins after insert on public.schedules for each row execute function public.notif_schedules();
drop trigger if exists notif_t_sched_upd on public.schedules;
create trigger notif_t_sched_upd after update on public.schedules for each row execute function public.notif_schedules();
drop trigger if exists notif_t_schol on public.scholarships;
create trigger notif_t_schol after insert on public.scholarships for each row execute function public.notif_simple();
drop trigger if exists notif_t_opps on public.opportunities;
create trigger notif_t_opps after insert on public.opportunities for each row execute function public.notif_simple();
drop trigger if exists notif_t_news on public.news;
create trigger notif_t_news after insert on public.news for each row execute function public.notif_simple();
drop trigger if exists notif_t_res on public.research_resources;
create trigger notif_t_res after insert on public.research_resources for each row execute function public.notif_simple();
drop trigger if exists notif_t_lab on public.lab_sims;
create trigger notif_t_lab after insert on public.lab_sims for each row execute function public.notif_simple();
drop trigger if exists notif_t_courses on public.academic_courses;
create trigger notif_t_courses after insert on public.academic_courses for each row execute function public.notif_simple();
drop trigger if exists notif_t_prog on public.program_settings;
create trigger notif_t_prog after update on public.program_settings for each row execute function public.notif_program_open();

commit;
