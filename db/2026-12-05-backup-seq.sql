-- Backup role: SELECT on all public sequences (pg_dump needs it). Same pattern as 2026-11-29-backup-role.sql.
do $$ declare s text; begin for s in select sequencename from pg_sequences where schemaname='public' loop execute format('grant select on sequence public.%I to backup_ro', s); end loop; end $$;
