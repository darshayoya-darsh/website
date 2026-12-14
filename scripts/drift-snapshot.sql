-- A machine-readable snapshot of what the database actually runs.
-- Run it in the SQL editor (or through the drift_snapshot() function) and save the single
-- json value to a file; scripts/drift-check.mjs compares that file with the repo's db/*.sql.
select json_build_object(
  'project', (select current_setting('request.headers', true)::json->>'host'),
  'at', now(),
  'functions', (
    select coalesce(json_agg(json_build_object(
      'name', p.proname,
      'args', pg_get_function_identity_arguments(p.oid),
      'hash', md5(p.prosrc),
      'security_definer', p.prosecdef
    ) order by p.proname, 2), '[]'::json)
    from pg_proc p join pg_namespace n on n.oid = p.pronamespace
    where n.nspname = 'public' and p.prokind = 'f'
  ),
  'triggers', (
    select coalesce(json_agg(json_build_object('table', c.relname, 'name', t.tgname, 'fn', p.proname) order by 1,2), '[]'::json)
    from pg_trigger t join pg_class c on c.oid = t.tgrelid join pg_namespace n on n.oid = c.relnamespace
    join pg_proc p on p.oid = t.tgfoid
    where not t.tgisinternal and n.nspname in ('public','auth')
  ),
  'policies', (
    select coalesce(json_agg(json_build_object('table', tablename, 'name', policyname, 'cmd', cmd) order by 1,2), '[]'::json)
    from pg_policies where schemaname = 'public'
  ),
  'tables', (
    select coalesce(json_agg(c.relname order by c.relname), '[]'::json)
    from pg_class c join pg_namespace n on n.oid = c.relnamespace
    where n.nspname = 'public' and c.relkind = 'r'
  ),
  'constraint_indexes', (
    select coalesce(json_agg(ic.relname order by ic.relname), '[]'::json)
    from pg_constraint con join pg_class ic on ic.oid = con.conindid
    join pg_namespace n on n.oid = ic.relnamespace
    where n.nspname = 'public' and con.conindid <> 0
  ),
  'indexes', (
    select coalesce(json_agg(json_build_object('table', tablename, 'name', indexname) order by 1,2), '[]'::json)
    from pg_indexes where schemaname = 'public'
  )
) as snapshot;
