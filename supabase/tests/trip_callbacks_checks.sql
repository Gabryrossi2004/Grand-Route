\set ON_ERROR_STOP 1
-- Controlli sul giorno in cui richiamare il cliente (0116): lo legge e lo cambia solo l'agenzia del viaggio
do $$
declare A text := 'aaaaaaaa-0000-0000-0000-000000000001'; C text := 'cccccccc-0000-0000-0000-000000000001';
  E text := 'eeeeeeee-0000-0000-0000-000000000001'; T uuid := '71717171-0000-0000-0000-000000000001'; r text;
  ins text := $q$with x as (insert into public.trip_callbacks (trip_id, call_on) values (%L, '2027-01-12') returning 1) select count(*)::text from x$q$;
begin
  insert into public.trip_callbacks (trip_id, owner_id, call_on) values (T, A::uuid, '2027-01-12');

  r := ttest.as_user(A, 'aal2', $q$select call_on::text from public.trip_callbacks$q$);
  perform ttest.expect(r = '2027-01-12', 'Agenzia: legge il giorno del suo preventivo (' || r || ')');
  r := ttest.as_user(A, 'aal1', $q$select count(*)::text from public.trip_callbacks$q$);
  perform ttest.expect(r = '0', 'Agenzia con secondo passaggio ma solo password: niente (' || r || ')');
  r := ttest.as_user(C, 'aal2', $q$select count(*)::text from public.trip_callbacks$q$);
  perform ttest.expect(r = '0', 'Cliente del viaggio: non vede quando sarà richiamato (' || r || ')');
  r := ttest.as_user(E, 'aal1', $q$select count(*)::text from public.trip_callbacks$q$);
  perform ttest.expect(r = '0', 'Un''altra agenzia: non vede niente (' || r || ')');
  perform ttest.expect(not has_table_privilege('anon', 'public.trip_callbacks', 'select'), 'Visitatore: nessun permesso sulla tabella');

  r := ttest.as_user(E, 'aal1', format($q$with x as (update public.trip_callbacks set call_on = '2027-02-01' where trip_id = %L returning 1) select count(*)::text from x$q$, T));
  perform ttest.expect(coalesce(r, '') <> '1', 'Un''altra agenzia: non cambia il giorno (' || coalesce(r, 'nullo') || ')');
  delete from public.trip_callbacks;
  r := ttest.as_user(E, 'aal1', format(ins, T));
  perform ttest.expect(not exists (select 1 from public.trip_callbacks), 'Un''altra agenzia: non può scriverlo su un viaggio non suo (' || coalesce(r, 'nullo') || ')');
  r := ttest.as_user(C, 'aal2', format(ins, T));
  perform ttest.expect(not exists (select 1 from public.trip_callbacks), 'Cliente del viaggio: non può scriverlo (' || coalesce(r, 'nullo') || ')');

  r := ttest.as_user(A, 'aal2', format(ins, T));
  perform ttest.expect(r = '1' and exists (select 1 from public.trip_callbacks where trip_id = T and owner_id = A::uuid), 'Agenzia: sceglie il giorno (' || r || ')');
  r := ttest.as_user(A, 'aal2', $q$with x as (delete from public.trip_callbacks returning 1) select count(*)::text from x$q$);
  perform ttest.expect(r = '1', 'Agenzia: toglie la data (' || r || ')');

  delete from public.trip_callbacks;
end $$;
