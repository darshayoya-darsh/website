# Phase 2 — migration drafts for admin-panel defects 1, 2, 5, 7

**Status: DRAFT. Nothing in this file has been run against the database.**
Every statement needs Mustafa's approval before execution, and a rollback file
next to it in `db/` when it is applied. Written 2026-12-07 from the live schema
captured in `/downloads/backups/2026-12-07/schema_full.json`.

Ground rules this file keeps: no change to any admin type's permissions and no
change to the permission matrix. Nothing here grants, revokes or reshapes a
role; the only grants mentioned are the existing ones being relied on.

---

## Defect 2 — audit coverage

### What exists today (verified in the schema snapshot)

`admin_audit` columns: `id, ts, actor, actor_email, action, target, detail`.

Audit triggers already attached: `academic_courses` (acad_audit_trg),
`admin_grants`, `admin_requests`, `batch_links`, `files`, `news` (news_audit_trg),
`opportunities` (opp_audit_trg), `profiles` (audit_trg, UPDATE only),
`resource_categories` (rescat_audit_trg), `schedules`, `scholarships`
(sch_audit_trg).

Not audited at all today: `notifications` (manual sends), `site_content` and
`site_content_draft` (publishing), `site_faq`, `site_switches`,
`program_settings`, `research_resources`, `lab_sims`, `site_dict`, `el_names`,
`suggestions`, `experiences`, and `profiles` INSERT/DELETE.

Note: `content_history` / `hist_*` triggers are a *content* history for undo,
not an audit trail of who did what. They stay as they are.

### Draft SQL (one statement per table, same shape as the existing trigger functions)

```sql
-- 2a. Manual notification sends
create or replace function public.notif_audit_trg() returns trigger
language plpgsql security definer set search_path to 'public' as $f$
declare r jsonb; a uuid;
begin
  r := to_jsonb(new);
  a := auth.uid();
  insert into public.admin_audit(actor, actor_email, action, target, detail)
  values (a, (select email from public.profiles where id = a),
          'notifications.insert', 'notification ' || (r->>'id'),
          jsonb_build_object('title', r->'title', 'source', r->'source',
                             'faculty', r->'faculty', 'department', r->'department',
                             'year', r->'year', 'status', r->'status'));
  return new;
end $f$;

create trigger audit_notifications after insert on public.notifications
for each row execute function public.notif_audit_trg();

-- 2b. Publishing site content (who pressed publish, and how many keys)
create or replace function public.content_publish_audit() returns trigger
language plpgsql security definer set search_path to 'public' as $f$
declare a uuid;
begin
  a := auth.uid();
  insert into public.admin_audit(actor, actor_email, action, target, detail)
  values (a, (select email from public.profiles where id = a),
          'content.publish', 'site content',
          jsonb_build_object('key', new.key, 'value_len', length(new.value)));
  return new;
end $f$;

create trigger audit_site_content after insert or update on public.site_content
for each row execute function public.content_publish_audit();

-- 2c. Draft edits (so a publish can be traced back to who wrote each draft)
create trigger audit_site_draft after insert or update or delete on public.site_content_draft
for each row execute function public.audit_trg();

-- 2d. Same treatment for the other content tables that have no audit trigger yet
create trigger audit_site_faq    after insert or update or delete on public.site_faq            for each row execute function public.audit_trg();
create trigger audit_site_switch after insert or update or delete on public.site_switches      for each row execute function public.audit_trg();
create trigger audit_prog_set    after insert or update or delete on public.program_settings   for each row execute function public.audit_trg();
create trigger audit_res_res     after insert or update or delete on public.research_resources for each row execute function public.audit_trg();
create trigger audit_lab_sims    after insert or update or delete on public.lab_sims           for each row execute function public.audit_trg();
create trigger audit_site_dict   after insert or update or delete on public.site_dict          for each row execute function public.audit_trg();

-- 2e. Account and moderation changes that currently leave no audit row
create trigger audit_profiles_ins after insert on public.profiles for each row execute function public.audit_trg();
create trigger audit_profiles_del after delete on public.profiles for each row execute function public.audit_trg();
create trigger audit_suggestions  after insert or update or delete on public.suggestions for each row execute function public.audit_trg();
create trigger audit_experiences  after insert or update or delete on public.experiences for each row execute function public.audit_trg();
```

### Rollback

```sql
drop trigger if exists audit_notifications on public.notifications;
drop trigger if exists audit_site_content  on public.site_content;
drop trigger if exists audit_site_draft    on public.site_content_draft;
drop trigger if exists audit_site_faq      on public.site_faq;
drop trigger if exists audit_site_switch   on public.site_switches;
drop trigger if exists audit_prog_set      on public.program_settings;
drop trigger if exists audit_res_res       on public.research_resources;
drop trigger if exists audit_lab_sims      on public.lab_sims;
drop trigger if exists audit_site_dict     on public.site_dict;
drop trigger if exists audit_profiles_ins  on public.profiles;
drop trigger if exists audit_profiles_del  on public.profiles;
drop trigger if exists audit_suggestions   on public.suggestions;
drop trigger if exists audit_experiences   on public.experiences;
drop function if exists public.notif_audit_trg();
drop function if exists public.content_publish_audit();
```

### Risks and open checks before applying

- `audit_trg()` reads `tg_table_name` and builds its own `detail`. It must be
  read in full from the live DB before it is attached to seven new tables: a
  column it expects (`uploaded_by`, `requested_by`) does not exist on the new
  tables, and `coalesce(auth.uid(), nullif(r->>'uploaded_by','')::uuid, …)`
  would then raise on a cast of `null` only if the key is present but empty —
  needs one read of the function body to confirm it tolerates missing keys.
- `site_content` has `key` as its primary key, so `new.key` is safe; `notifications`
  insert is one row per recipient scope, so a platform-wide send writes one row.
- Trigger volume: a 600-row publish writes 600 audit rows. Acceptable, but the
  admin UI's audit list must paginate.
- No permission change of any kind is involved.

---

## Defect 5 — notify the affected person

### What exists today

`suggestions` and `term_suggestions` already have `notif_sugg_status`
(trigger `notif_t_sugg`, `notif_t_term_sugg`) and `interest_suggestions` has
`notif_t_int_sugg`. So a student whose suggestion changes status *is* notified.

Missing:
1. `experiences` — a rejected/approved experience notifies nobody.
2. `admin_requests` — a rejected or approved request notifies nobody (the
   requester only sees it if they reopen the tab).

### Draft SQL

```sql
-- 5a. Experience review outcome -> the student who wrote it
create or replace function public.notif_experience_status() returns trigger
language plpgsql security definer set search_path to 'public' as $f$
declare ttl text; bod text;
begin
  if new.status is not distinct from old.status then return new; end if;
  if new.status = 'published' then
    ttl := 'تم نشر تجربتك'; bod := 'تجربتك «' || coalesce(new.title,'') || '» ظهرت على صفحة التجارب.';
  elsif new.status = 'rejected' then
    ttl := 'تجربتك لم تُنشر'; bod := 'تجربتك «' || coalesce(new.title,'') || '» لم تُقبل للنشر. تقدر تعدّلها وتبعتها تاني.';
  else
    return new;
  end if;
  insert into public.notifications(source, event_key, title, body, link, user_id, status)
  values ('experiences', 'experience.' || new.status || '.' || new.id, ttl, bod, '/experiences', new.user_id, 'sent');
  return new;
end $f$;

create trigger notif_t_exp_status after update of status on public.experiences
for each row execute function public.notif_experience_status();

-- 5b. Admin request decision -> the requester
create or replace function public.notif_request_status() returns trigger
language plpgsql security definer set search_path to 'public' as $f$
declare ttl text; bod text; uid uuid;
begin
  if new.status is not distinct from old.status then return new; end if;
  if new.status not in ('approved','rejected') then return new; end if;
  select id into uid from public.profiles where lower(email) = lower(new.target_email);
  if uid is null then return new; end if;
  ttl := case new.status when 'approved' then 'طلبك اتوافق عليه' else 'طلبك اترفض' end;
  bod := case new.status
           when 'approved' then 'طلب «' || new.action || '» على الحساب ' || new.target_email || ' اتنفذ.'
           else 'طلب «' || new.action || '» على الحساب ' || new.target_email || ' اترفض.'
         end;
  insert into public.notifications(source, event_key, title, body, link, user_id, status)
  values ('admin_requests', 'request.' || new.status || '.' || new.id, ttl, bod, '/account', uid, 'sent');
  return new;
end $f$;

create trigger notif_t_req_status after update of status on public.admin_requests
for each row execute function public.notif_request_status();
```

### Rollback

```sql
drop trigger if exists notif_t_exp_status on public.experiences;
drop trigger if exists notif_t_req_status on public.admin_requests;
drop function if exists public.notif_experience_status();
drop function if exists public.notif_request_status();
```

### Risks and open checks

- The exact `status` values must be read from the live enum/check constraints
  before applying: `experiences.status` is not documented in the snapshot, and
  the strings above assume `published` / `rejected` / `pending`.
- `notifications.source` and `event_key` may be constrained; one read of the
  check constraints is needed first.
- `admin_requests` rows carry `target_email`; if the account does not exist yet
  (an add request for a new person) there is no `user_id` and the trigger skips.
- Nothing here changes permissions.

---

## Defect 7 — soft delete instead of permanent delete

### What exists today

`files`, `news`, `scholarships`, `opportunities`, `suggestions` all delete
permanently. No `deleted_at` column anywhere.

### Draft SQL

```sql
alter table public.files        add column deleted_at timestamptz;
alter table public.news         add column deleted_at timestamptz;
alter table public.scholarships add column deleted_at timestamptz;
alter table public.opportunities add column deleted_at timestamptz;
alter table public.suggestions  add column deleted_at timestamptz;

create index on public.files (deleted_at);
create index on public.news (deleted_at);
create index on public.scholarships (deleted_at);
create index on public.opportunities (deleted_at);
create index on public.suggestions (deleted_at);
```

Then, per table, the read policies get `and deleted_at is null`, and the delete
policy becomes an update that sets `deleted_at = now()`. **The policy text has to
be copied from the live table and extended line by line, not rewritten** — the
existing policies are the permission matrix in SQL form, and this defect must not
change who may do what, only what a delete does. Example for `news`:

```sql
-- BEFORE (read from live, unchanged otherwise):
-- create policy news_read on public.news for select using (status = 'live');
-- AFTER:
-- create policy news_read on public.news for select using (status = 'live' and deleted_at is null);
```

A restore screen and an "undo" path in the admin panel follow in code, not in SQL.

### Rollback

```sql
alter table public.files         drop column if exists deleted_at;
alter table public.news          drop column if exists deleted_at;
alter table public.scholarships  drop column if exists deleted_at;
alter table public.opportunities drop column if exists deleted_at;
alter table public.suggestions   drop column if exists deleted_at;
-- plus restoring the previous policy definitions exactly as captured before the change.
```

### Risks and open checks

- Rows already deleted before this migration are gone; there is nothing to
  backfill.
- The files themselves live in Backblaze B2; a soft-deleted `files` row keeps
  its `b2_key`, so storage is not freed until a real purge. A purge job is a
  separate decision.
- Policy edits are the one place this defect can accidentally touch the
  permission matrix. Each policy must be diffed before and after, and the diff
  reported.

---

## Defect 1 — a server layer between the panel and the tables

This one is not a migration, it is an architecture change, and it is the only
defect here that cannot be finished in one step.

### What exists today

Every admin write goes straight from the browser to PostgREST with the user's
JWT; the only checks are RLS policies and the client's own guards. `profile_save`
is the one exception already built: a `security definer` RPC with its own checks
(owner `postgres`, `search_path=public`, execute for `authenticated` only).

### Proposed path (each step is its own migration and its own approval)

1. **Inventory and rank** every direct write the panel makes (already started in
   `docs/phase1-write-inventory.md`). Rank by blast radius: bulk delete, content
   publish, notification send, grants, news/opportunities/scholarships
   create/update/delete.
2. **Wrap the top three in RPCs** the same way `profile_save` was wrapped:
   `security definer`, explicit `auth.uid()` check against `is_super()` /
   `can_manage(...)`, validated arguments, and a returned row. The client calls
   the RPC instead of `PATCH`/`DELETE`.
3. **Prove both paths agree**: for each wrapped action, run it inside a
   rolled-back transaction as super admin, as a scoped admin and as a student,
   and confirm the allowed case succeeds and the other two are refused with a
   clear error code.
4. **Only after all writes are wrapped**, revoke the direct table writes from
   `authenticated` — table by table, each with its own rollback
   (`grant insert, update, delete on <table> to authenticated`).
5. Nothing in this sequence changes *who* may do what; it moves *where* the
   check happens. Step 4 is the only step that removes a capability, and it is
   the last one.

### Draft skeleton for step 2 (first RPC: delete files in bulk)

```sql
create or replace function public.files_delete_many(p_ids bigint[])
returns integer language plpgsql security definer set search_path to 'public' as $f$
declare a uuid := auth.uid(); n integer := 0;
begin
  if a is null then raise exception 'not signed in' using errcode = '28000'; end if;
  if not public.is_super() and not exists (
       select 1 from public.admin_grants g where g.user_id = a and g.perms = 'full'
     ) then
    raise exception 'not allowed' using errcode = '42501';
  end if;
  with gone as (delete from public.files where id = any(p_ids) returning 1)
  select count(*) into n from gone;
  insert into public.admin_audit(actor, actor_email, action, target, detail)
  values (a, (select email from public.profiles where id = a), 'files.delete_many',
          array_length(p_ids,1) || ' file(s)', jsonb_build_object('ids', to_jsonb(p_ids)));
  return n;
end $f$;
revoke all on function public.files_delete_many(bigint[]) from public;
grant execute on function public.files_delete_many(bigint[]) to authenticated;
```

The exact grant predicates (`is_super()`, `can_manage`, `admin_grants.perms`
values) must be copied from the live functions before this is written for real;
the shape above is the pattern, not the final predicate.

### Rollback

```sql
drop function if exists public.files_delete_many(bigint[]);
```
