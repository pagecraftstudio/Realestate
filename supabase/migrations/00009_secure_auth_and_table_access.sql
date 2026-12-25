-- Closes privilege-escalation paths through the public (anon) Supabase key.
-- Non-destructive: no table or row is dropped or changed. Safe to run more than once.

-- 1. Sign-up metadata is chosen by the person signing up, so it must never create
--    a staff membership. The API creates staff rows itself.
create or replace function public.handle_new_auth_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  return new;
end;
$$;

-- 2. These SECURITY DEFINER helpers had no caller checks and were callable over RPC.
do $$
declare
  fn record;
begin
  for fn in
    select p.oid::regprocedure as signature
    from pg_proc p
    join pg_namespace n on n.oid = p.pronamespace
    where n.nspname = 'public'
      and p.proname in ('link_auth_user', 'get_app_user_by_auth_uid')
  loop
    execute format('revoke all on function %s from public, anon, authenticated', fn.signature);
    execute format('grant execute on function %s to service_role', fn.signature);
  end loop;
end;
$$;

-- 3. The browser only reads (realtime). All writes go through the API.
revoke insert, update, delete, truncate, references, trigger
  on all tables in schema public from anon, authenticated;
revoke select on all tables in schema public from anon;
revoke all on all sequences in schema public from anon, authenticated;

alter default privileges in schema public
  revoke insert, update, delete, truncate, references, trigger on tables from anon, authenticated;
alter default privileges in schema public revoke select on tables from anon;

-- 4. Deny by default on any table that does not have row level security yet.
--    The API connects as the table owner and is not affected.
do $$
declare
  t record;
begin
  for t in select tablename from pg_tables where schemaname = 'public'
  loop
    execute format('alter table public.%I enable row level security', t.tablename);
  end loop;
end;
$$;
