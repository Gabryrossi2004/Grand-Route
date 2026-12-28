\set ON_ERROR_STOP 1
-- Controlli su budget del cliente e totale della pratica (0114): li legge e li cambia solo l'agenzia del viaggio
do $$
declare A text := 'aaaaaaaa-0000-0000-0000-000000000001'; C text := 'cccccccc-0000-0000-0000-000000000001';
  E text := 'eeeeeeee-0000-0000-0000-000000000001'; T uuid := '71717171-0000-0000-0000-000000000001'; r text; v_from bigint;
  ins text := $q$with x as (insert into public.trip_money (trip_id, budget, budget_people, net, gross, pct) values (%L, 1500, 2, 2400, 3200, 25) returning 1) select count(*)::text from x$q$;
begin
  insert into public.trip_money (trip_id, owner_id, budget, net, gross) values (T, A::uuid, 3000, 2400, 3200);

  r := ttest.as_user(A, 'aal2', $q$select concat_ws('|', budget, net, gross) from public.trip_money$q$);
  perform ttest.expect(r = '3000.00|2400.00|3200.00', 'Agenzia: legge budget e totale dei suoi viaggi (' || r || ')');
  r := ttest.as_user(A, 'aal1', $q$select count(*)::text from public.trip_money$q$);
  perform ttest.expect(r = '0', 'Agenzia con secondo passaggio ma solo password: niente (' || r || ')');
  r := ttest.as_user(C, 'aal2', $q$select count(*)::text from public.trip_money$q$);
  perform ttest.expect(r = '0', 'Cliente del viaggio: non vede budget, netto e totale (' || r || ')');
  r := ttest.as_user(E, 'aal1', $q$select count(*)::text from public.trip_money$q$);
  perform ttest.expect(r = '0', 'Un''altra agenzia: non vede niente (' || r || ')');
  perform ttest.expect(not has_table_privilege('anon', 'public.trip_money', 'select'), 'Visitatore: nessun permesso sulla tabella');
  perform ttest.expect(not has_function_privilege('authenticated', 'public.audit_trip_money()', 'execute'), 'La funzione del registro non si chiama da fuori');

  r := ttest.as_user(E, 'aal1', $q$with x as (update public.trip_money set budget = 1 returning 1) select count(*)::text from x$q$);
  perform ttest.expect(r = '0', 'Un''altra agenzia: non cambia le cifre (' || coalesce(r, 'nullo') || ')');
  r := ttest.as_user(C, 'aal2', $q$with x as (update public.trip_money set budget = 1 returning 1) select count(*)::text from x$q$);
  perform ttest.expect(r = '0', 'Cliente: non cambia le cifre (' || coalesce(r, 'nullo') || ')');
  delete from public.trip_money;
  r := ttest.as_user(E, 'aal1', format(ins, T));
  perform ttest.expect(r like 'ERR%', 'Un''altra agenzia: non scrive su un viaggio non suo (' || coalesce(r, 'nullo') || ')');
  r := ttest.as_user(C, 'aal2', format(ins, T));
  perform ttest.expect(r like 'ERR%', 'Cliente: non può scriverle (' || coalesce(r, 'nullo') || ')');

  select coalesce(max(id), 0) into v_from from public.audit_log;
  r := ttest.as_user(A, 'aal2', format(ins, T));
  perform ttest.expect(r = '1' and exists (select 1 from public.trip_money where trip_id = T and owner_id = A::uuid), 'Agenzia: scrive le cifre del suo viaggio (' || r || ')');
  perform ttest.expect(public.team_has_members(A::uuid) or not exists (select 1 from public.audit_log where id > v_from), 'Senza colleghi il registro delle modifiche resta fermo');
  r := ttest.as_user(A, 'aal2', $q$with x as (update public.trip_money set gross = -1 returning 1) select count(*)::text from x$q$);
  perform ttest.expect(r like 'ERR%', 'Un totale sotto zero viene rifiutato (' || r || ')');
  r := ttest.as_user(A, 'aal2', $q$with x as (update public.trip_money set budget_people = 0 returning 1) select count(*)::text from x$q$);
  perform ttest.expect(r like 'ERR%', 'Zero persone viene rifiutato (' || r || ')');

  -- con un collega: il registro dice chi ha cambiato cosa, in una riga sola se sono modifiche ravvicinate
  insert into public.team_members (user_id, company_id, role) values ('dddddddd-0000-0000-0000-000000000001', A::uuid, 'booking') on conflict (user_id) do nothing;
  delete from public.audit_log where company_id = A::uuid;
  perform ttest.as_user(A, 'aal2', $q$with x as (update public.trip_money set gross = 3300 returning 1) select count(*)::text from x$q$);
  perform ttest.as_user(A, 'aal2', $q$with x as (update public.trip_money set gross = 3400, budget = 1600 returning 1) select count(*)::text from x$q$);
  select string_agg(concat_ws('|', action, changes -> 'Totale della pratica' ->> 'o', changes -> 'Totale della pratica' ->> 'n', changes -> 'Budget del cliente' ->> 'o', changes -> 'Budget del cliente' ->> 'n'), ' + ')
    into r from public.audit_log where company_id = A::uuid and trip_id = T;
  perform ttest.expect(r = 'modifica|3200.00|3400.00|1500.00|1600.00', 'Registro delle modifiche: una riga con i valori di prima e di dopo (' || coalesce(r, 'nullo') || ')');
  delete from public.audit_log where company_id = A::uuid;
  delete from public.team_members where user_id = 'dddddddd-0000-0000-0000-000000000001' and company_id = A::uuid;
  delete from public.trip_money;
end $$;
