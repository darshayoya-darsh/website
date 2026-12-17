-- drift_snapshot() existed only in the database (trial and live), never in the repo.
-- It returns a hash snapshot of every public function, trigger and policy so drift
-- between the repo and the deployed database is visible instead of silent.
-- Restored from pg_get_functiondef on 17 Dec 2026.
begin;
CREATE OR REPLACE FUNCTION public.drift_snapshot()
 RETURNS jsonb
 LANGUAGE sql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
select json_build_object(
  'at', now(),
  'functions', (select coalesce(json_agg(json_build_object('name', p.proname, 'args', pg_get_function_identity_arguments(p.oid), 'hash', md5(p.prosrc), 'security_definer', p.prosecdef) order by p.proname, 2), '[]'::json) from pg_proc p join pg_namespace n on n.oid = p.pronamespace where n.nspname='public' and p.prokind='f'),
  'triggers', (select coalesce(json_agg(json_build_object('table', c.relname, 'name', t.tgname, 'fn', pr.proname) order by 1,2), '[]'::json) from pg_trigger t join pg_class c on c.oid=t.tgrelid join pg_namespace n on n.oid=c.relnamespace join pg_proc pr on pr.oid=t.tgfoid where not t.tgisinternal and n.nspname in ('public','auth')),
  'policies', (select coalesce(json_agg(json_build_object('table', tablename, 'name', policyname, 'cmd', cmd) order by 1,2), '[]'::json) from pg_policies where schemaname='public'),
  'tables', (select coalesce(json_agg(c.relname order by c.relname), '[]'::json) from pg_class c join pg_namespace n on n.oid=c.relnamespace where n.nspname='public' and c.relkind='r'),
  'constraint_indexes', (select coalesce(json_agg(ic.relname order by ic.relname), '[]'::json) from pg_constraint con join pg_class ic on ic.oid=con.conindid join pg_namespace n on n.oid=ic.relnamespace where n.nspname='public' and con.conindid <> 0),
  'indexes', (select coalesce(json_agg(json_build_object('table', tablename, 'name', indexname) order by 1,2), '[]'::json) from pg_indexes where schemaname='public')
) $function$


revoke all on function public.drift_snapshot() from public, anon, authenticated;

commit;
