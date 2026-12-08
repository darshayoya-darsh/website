-- AZU Science - generate the base schema as DDL text from a running database.
-- Read-only: this never changes the database it runs on. Run it on the project you
-- want to copy the STRUCTURE from (the live project), then run the output on the
-- empty project. It reads pg_catalog only, so no table rows are included.
--
-- Usage: paste into the SQL editor, run, then take the single `ddl` column
-- (one statement per line, already in dependency order) and save it as
-- db/0000-base-schema.sql.
--
-- Covers: extensions, tables (with defaults and not null), constraints, indexes,
-- functions, triggers (public and auth), row level security, policies, and grants
-- for anon / authenticated / service_role. Sequences owned by serial columns are
-- created by the column defaults, so they are not repeated here.

with parts as (

    /* ---------- extensions ---------- */
    select 0 as ord,
           'create extension if not exists ' || quote_ident(e.extname) || ' with schema ' || quote_ident(n.nspname) || ';' as ddl
      from pg_extension e
      join pg_namespace n on n.oid = e.extnamespace
     where e.extname <> 'plpgsql'

    union all

    /* ---------- tables ---------- */
    select 1,
           'create table if not exists ' || quote_ident(n.nspname) || '.' || quote_ident(c.relname) || ' (' ||
           string_agg(
               quote_ident(a.attname) || ' ' || format_type(a.atttypid, a.atttypmod) ||
               case when a.attnotnull then ' not null' else '' end ||
               case when ad.adbin is not null then ' default ' || pg_get_expr(ad.adbin, ad.adrelid) else '' end,
               ', ' order by a.attnum) || ');'
      from pg_class c
      join pg_namespace n on n.oid = c.relnamespace
      join pg_attribute a on a.attrelid = c.oid and a.attnum > 0 and not a.attisdropped
      left join pg_attrdef ad on ad.adrelid = c.oid and ad.adnum = a.attnum
     where n.nspname = 'public' and c.relkind = 'r'
     group by n.nspname, c.relname

    union all

    /* ---------- constraints (primary, unique, foreign, check) ---------- */
    select 2,
           'alter table ' || quote_ident(n.nspname) || '.' || quote_ident(c.relname) ||
           ' add constraint ' || quote_ident(con.conname) || ' ' || pg_get_constraintdef(con.oid) || ';'
      from pg_constraint con
      join pg_class c on c.oid = con.conrelid
      join pg_namespace n on n.oid = c.relnamespace
     where n.nspname = 'public' and con.contype in ('p', 'u', 'f', 'c')

    union all

    /* ---------- indexes that do not back a constraint ---------- */
    select 3,
           i.indexdef || ';'
      from pg_indexes i
     where i.schemaname = 'public'
       and not exists (select 1 from pg_constraint con
                        join pg_class c on c.oid = con.conrelid
                        join pg_namespace n on n.oid = c.relnamespace
                       where n.nspname = 'public' and con.conname = i.indexname)

    union all

    /* ---------- functions and procedures ---------- */
    select 4,
           pg_get_functiondef(p.oid)
      from pg_proc p
      join pg_namespace n on n.oid = p.pronamespace
     where n.nspname = 'public'
       and p.prokind in ('f', 'p')

    union all

    /* ---------- triggers on public tables and on auth.users ---------- */
    select 5,
           pg_get_triggerdef(t.oid) || ';'
      from pg_trigger t
      join pg_class c on c.oid = t.tgrelid
      join pg_namespace n on n.oid = c.relnamespace
     where not t.tgisinternal
       and n.nspname in ('public', 'auth')

    union all

    /* ---------- row level security ---------- */
    select 6,
           'alter table ' || quote_ident(n.nspname) || '.' || quote_ident(c.relname) || ' enable row level security;'
      from pg_class c
      join pg_namespace n on n.oid = c.relnamespace
     where n.nspname = 'public' and c.relkind = 'r' and c.relrowsecurity

    union all

    /* ---------- policies ---------- */
    select 7,
           'create policy ' || quote_ident(p.polname) || ' on ' || quote_ident(n.nspname) || '.' || quote_ident(c.relname) ||
           ' as ' || case p.polpermissive when true then 'permissive' else 'restrictive' end ||
           ' for ' || case p.polcmd when 'r' then 'select' when 'a' then 'insert' when 'w' then 'update' when 'd' then 'delete' else 'all' end ||
           case when p.polroles = '{0}'::oid[] then ''
                else ' to ' || (select string_agg(quote_ident(r.rolname), ', ' order by r.rolname)
                                  from pg_roles r where r.oid = any (p.polroles)) end ||
           case when p.polqual is not null then ' using (' || pg_get_expr(p.polqual, p.polrelid) || ')' else '' end ||
           case when p.polwithcheck is not null then ' with check (' || pg_get_expr(p.polwithcheck, p.polrelid) || ')' else '' end ||
           ';'
      from pg_policy p
      join pg_class c on c.oid = p.polrelid
      join pg_namespace n on n.oid = c.relnamespace
     where n.nspname = 'public'

    union all

    /* ---------- table grants for the API roles ---------- */
    select 8,
           'grant ' || string_agg(distinct g.privilege_type, ', ') || ' on ' || quote_ident(g.table_schema) || '.' || quote_ident(g.table_name) ||
           ' to ' || quote_ident(g.grantee) || ';'
      from information_schema.role_table_grants g
     where g.table_schema = 'public'
       and g.grantee in ('anon', 'authenticated', 'service_role')
     group by g.table_schema, g.table_name, g.grantee

    union all

    /* ---------- sequence grants ---------- */
    select 9,
           'grant ' || string_agg(distinct g.privilege_type, ', ') || ' on sequence ' || quote_ident(g.object_schema) || '.' || quote_ident(g.object_name) ||
           ' to ' || quote_ident(g.grantee) || ';'
      from information_schema.role_usage_grants g
     where g.object_schema = 'public'
       and g.object_type = 'SEQUENCE'
       and g.grantee in ('anon', 'authenticated', 'service_role')
     group by g.object_schema, g.object_name, g.grantee
)
select ord, ddl
  from parts
 where ddl is not null and ddl <> ''
 order by ord, ddl;
