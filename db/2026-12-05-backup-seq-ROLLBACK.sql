do $$ declare s text; begin for s in select sequencename from pg_sequences where schemaname='public' loop execute format('revoke select on sequence public.%I from backup_ro', s); end loop; end $$;
