-- 0110 · Database più veloce quando le agenzie saranno tante
--
-- Non cambia CHI vede COSA e non tocca nessun dato: cambia solo quanto lavoro fa il database per deciderlo.
-- 1) Regole di accesso: «chi sei» e «qual è la tua agenzia» si calcolano una volta per richiesta, non una volta per riga.
-- 2) Pagamenti e documenti: i viaggi del cliente si cercano una volta sola, non per ogni riga della tabella.
-- 3) Un indice su ogni collegamento tra tabelle: senza, eliminare un'attività, un viaggio o un account
--    obbliga a rileggere tabelle intere.
-- Si può eseguire più volte. Il sito funziona uguale prima e dopo.

-- 1) Regole: f() diventa (select f()), che il database calcola una volta sola
do $$
declare
  r record;
  fn constant text := '(?:public\.)?(auth\.uid|my_company|my_team_role|is_team_member|is_platform_admin|is_current_user_professional)\(\)';
  q text;
  c text;
begin
  for r in
    select p.polname, p.polrelid::regclass as tbl,
           pg_get_expr(p.polqual, p.polrelid) as q, pg_get_expr(p.polwithcheck, p.polrelid) as c
    from pg_policy p join pg_class t on t.oid = p.polrelid
    where t.relnamespace = 'public'::regnamespace
  loop
    -- prima si segnano quelle già a posto, poi si sistemano le altre, poi si rimettono le prime
    q := regexp_replace(regexp_replace(regexp_replace(r.q, '\( ?SELECT ' || fn || ' AS \w+\)', '<<\1>>', 'gi'), '\m' || fn, '(select \1())', 'g'), '<<([a-z_.]+)>>', '(select \1())', 'g');
    c := regexp_replace(regexp_replace(regexp_replace(r.c, '\( ?SELECT ' || fn || ' AS \w+\)', '<<\1>>', 'gi'), '\m' || fn, '(select \1())', 'g'), '<<([a-z_.]+)>>', '(select \1())', 'g');
    if regexp_replace(concat(r.q, r.c), '\( ?SELECT ' || fn || ' AS \w+\)', '', 'gi') ~ ('\m' || fn) then
      execute format('alter policy %I on %s', r.polname, r.tbl)
        || coalesce(' using (' || q || ')', '') || coalesce(' with check (' || c || ')', '');
    end if;
  end loop;
end $$;

-- 2) I viaggi di cui chi chiede è il cliente (solo gli id: la stessa regola di is_trip_client)
create or replace function public.rls_client_trips()
returns uuid[]
language sql
stable
security definer
set search_path = ''
as $$
  select coalesce(array_agg(t.id), '{}')
  from public.clients c join public.trips t on t.client_id = c.id
  where c.user_id = auth.uid();
$$;

revoke all on function public.rls_client_trips() from public, anon;
grant execute on function public.rls_client_trips() to authenticated, service_role;

alter policy trip_payments_select_as_client on public.trip_payments
  using (direction = 'incasso' and trip_id = any ((select public.rls_client_trips())::uuid[]));

alter policy documents_select_as_client on public.documents
  using (visible_to_client and trip_id = any ((select public.rls_client_trips())::uuid[]));

-- 3) Un indice per ogni collegamento che non ce l'ha (se il campo può essere vuoto, l'indice tiene solo i pieni)
do $$
declare
  r record;
begin
  for r in
    select t.oid::regclass as tbl, t.relname, a.attname, a.attnotnull
    from pg_constraint k
    join pg_class t on t.oid = k.conrelid
    join pg_attribute a on a.attrelid = k.conrelid and a.attnum = k.conkey[1]
    where k.contype = 'f' and k.connamespace = 'public'::regnamespace and array_length(k.conkey, 1) = 1
      and not exists (
        select 1 from pg_index i
        where i.indrelid = k.conrelid and i.indisvalid and i.indkey[0] = k.conkey[1]
          and (i.indpred is null or pg_get_expr(i.indpred, i.indrelid) = format('(%I IS NOT NULL)', a.attname)))
  loop
    execute format('create index if not exists %I on %s (%I)', left(r.relname || '_' || r.attname, 56) || '_fk_idx', r.tbl, r.attname)
      || case when r.attnotnull then '' else format(' where %I is not null', r.attname) end;
  end loop;
end $$;
