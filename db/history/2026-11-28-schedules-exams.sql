-- Two kinds of schedule rows: weekly lectures and dated exams.
alter table public.schedules add column if not exists sched_type text not null default 'lecture' check (sched_type in ('lecture','exam'));
alter table public.schedules add column if not exists exam_date date;
alter table public.schedules drop constraint if exists schedules_exam_date_chk;
alter table public.schedules add constraint schedules_exam_date_chk check (sched_type <> 'exam' or exam_date is not null);
create index if not exists schedules_type_idx on public.schedules (faculty, category, department, year, sched_type);
