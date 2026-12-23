\set ON_ERROR_STOP 1
-- Controlli sulle fasi di vendita (0108): le legge e le cambia solo l'agenzia del viaggio
do $$
declare A text := 'aaaaaaaa-0000-0000-0000-000000000001'; C text := 'cccccccc-0000-0000-0000-000000000001';
  E text := 'eeeeeeee-0000-0000-0000-000000000001'; T uuid := '71717171-0000-0000-0000-000000000001'; r text;
  ins text := $q$with x as (insert into public.trip_sales (trip_id, phase, lost_reason, note) values (%L, 'perso', 'prezzo', 'troppo caro') returning 1) select count(*)::text from x$q$;
begin
  -- righe scritte come amministratore del database, lette con le regole di ogni utente
  insert into public.trip_sales (trip_id, owner_id, phase, lost_reason, note) values (T, A::uuid, 'perso', 'prezzo', 'troppo caro');

  r := ttest.as_user(A, 'aal2', $q$select concat_ws('|', phase, lost_reason, note) from public.trip_sales$q$);
  perform ttest.expect(r = 'perso|prezzo|troppo caro', 'Agenzia: legge la fase dei suoi preventivi (' || r || ')');
  r := ttest.as_user(A, 'aal1', $q$select count(*)::text from public.trip_sales$q$);
  perform ttest.expect(r = '0', 'Agenzia con secondo passaggio ma solo password: niente (' || r || ')');
  r := ttest.as_user(C, 'aal2', $q$select count(*)::text from public.trip_sales$q$);
  perform ttest.expect(r = '0', 'Cliente del viaggio: non vede fase, motivo e nota (' || r || ')');
  r := ttest.as_user(E, 'aal1', $q$select count(*)::text from public.trip_sales$q$);
  perform ttest.expect(r = '0', 'Un''altra agenzia: non vede niente (' || r || ')');
  perform ttest.expect(not has_table_privilege('anon', 'public.trip_sales', 'select'), 'Visitatore: nessun permesso sulla tabella');

  r := ttest.as_user(E, 'aal1', format($q$with x as (update public.trip_sales set phase = 'vinto' where trip_id = %L returning 1) select count(*)::text from x$q$, T));
  perform ttest.expect(coalesce(r, '') <> '1', 'Un''altra agenzia: non cambia la fase (' || coalesce(r, 'nullo') || ')');
  delete from public.trip_sales;
  r := ttest.as_user(E, 'aal1', format(ins, T));
  perform ttest.expect(not exists (select 1 from public.trip_sales), 'Un''altra agenzia: non può dare una fase a un viaggio non suo (' || coalesce(r, 'nullo') || ')');
  r := ttest.as_user(C, 'aal2', format(ins, T));
  perform ttest.expect(not exists (select 1 from public.trip_sales), 'Cliente del viaggio: non può scrivere la fase (' || coalesce(r, 'nullo') || ')');

  r := ttest.as_user(A, 'aal2', format(ins, T));
  perform ttest.expect(r = '1' and exists (select 1 from public.trip_sales where trip_id = T and owner_id = A::uuid), 'Agenzia: dà una fase al suo viaggio (' || r || ')');
  r := ttest.as_user(A, 'aal2', $q$with x as (insert into public.trip_sales (trip_id, phase) values ('71717171-0000-0000-0000-000000000001', 'boh') returning 1) select count(*)::text from x$q$);
  perform ttest.expect(r like 'ERR%', 'Una fase inventata viene rifiutata (' || r || ')');

  delete from public.trip_sales;
end $$;
