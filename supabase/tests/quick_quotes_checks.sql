\set ON_ERROR_STOP 1
-- Controlli sul preventivo rapido (0113): lo legge e lo cambia solo l'agenzia che l'ha fatto
do $$
declare A text := 'aaaaaaaa-0000-0000-0000-000000000001'; C text := 'cccccccc-0000-0000-0000-000000000001'; E text := 'eeeeeeee-0000-0000-0000-000000000001';
  Q uuid := '71717171-0000-4000-8000-0000000000a1'; R1 uuid := '71717171-0000-4000-8000-0000000000b1'; r text;
  ins text := $q$with x as (insert into public.quick_quotes (title, rev %s) values ('Prova', gen_random_uuid() %s) returning 1) select count(*)::text from x$q$;
begin
  insert into public.quick_quotes (id, owner_id, title, notes, lines, rev) values (Q, A::uuid, 'Parigi', 'margine basso', '[{"id":"1","label":"Hotel","net":80,"gross":100,"pct":20,"calc":"pct"}]', R1);

  r := ttest.as_user(A, 'aal2', $q$select concat_ws('|', title, notes, lines -> 0 ->> 'net') from public.quick_quotes$q$);
  perform ttest.expect(r = 'Parigi|margine basso|80', 'Agenzia: legge il suo preventivo rapido (' || coalesce(r, 'nullo') || ')');
  r := ttest.as_user(A, 'aal1', $q$select count(*)::text from public.quick_quotes$q$);
  perform ttest.expect(r = '0', 'Agenzia con secondo passaggio ma solo password: niente (' || r || ')');
  r := ttest.as_user(C, 'aal2', $q$select count(*)::text from public.quick_quotes$q$);
  perform ttest.expect(r = '0', 'Cliente dell''agenzia: non vede niente (' || r || ')');
  r := ttest.as_user(E, 'aal1', $q$select count(*)::text from public.quick_quotes$q$);
  perform ttest.expect(r = '0', 'Un''altra agenzia: non vede niente (' || r || ')');
  perform ttest.expect(not has_table_privilege('anon', 'public.quick_quotes', 'select'), 'Visitatore: nessun permesso sulla tabella');

  r := ttest.as_user(E, 'aal1', $q$with x as (update public.quick_quotes set title = 'mio' returning 1) select count(*)::text from x$q$);
  perform ttest.expect(r = '0', 'Un''altra agenzia: non lo cambia (' || coalesce(r, 'nullo') || ')');
  r := ttest.as_user(E, 'aal1', $q$with x as (delete from public.quick_quotes returning 1) select count(*)::text from x$q$);
  perform ttest.expect(r = '0' and exists (select 1 from public.quick_quotes where id = Q), 'Un''altra agenzia: non lo elimina (' || coalesce(r, 'nullo') || ')');
  r := ttest.as_user(E, 'aal1', format(ins, ', owner_id', format(', %L', A)));
  perform ttest.expect(r like 'ERR%', 'Un''altra agenzia: non ne crea uno a nome di questa (' || coalesce(r, 'nullo') || ')');
  r := ttest.as_user(C, 'aal2', format(ins, '', ''));
  perform ttest.expect(r like 'ERR%', 'Cliente: non può crearne (' || coalesce(r, 'nullo') || ')');
  r := ttest.as_user(A, 'aal2', format($q$with x as (update public.quick_quotes set owner_id = %L returning 1) select count(*)::text from x$q$, E));
  perform ttest.expect(r like 'ERR%', 'Agenzia: non può passarlo a un''altra (' || coalesce(r, 'nullo') || ')');

  r := ttest.as_user(A, 'aal2', format(ins, '', ''));
  perform ttest.expect(r = '1' and (select count(*) = 2 from public.quick_quotes where owner_id = A::uuid), 'Agenzia: ne crea uno suo (' || r || ')');
  r := ttest.as_user(A, 'aal2', format($q$with x as (update public.quick_quotes set rev = gen_random_uuid(), title = 'Parigi 2' where id = %L and rev = %L returning 1) select count(*)::text from x$q$, Q, R1));
  perform ttest.expect(r = '1', 'Agenzia: salva una modifica (' || r || ')');
  r := ttest.as_user(A, 'aal2', format($q$with x as (update public.quick_quotes set title = 'vecchia' where id = %L and rev = %L returning 1) select count(*)::text from x$q$, Q, R1));
  perform ttest.expect(r = '0', 'Una versione superata non cancella quella nuova (' || r || ')');
  r := ttest.as_user(A, 'aal2', $q$with x as (insert into public.quick_quotes (rev, lines) values (gen_random_uuid(), '{}') returning 1) select count(*)::text from x$q$);
  perform ttest.expect(r like 'ERR%', 'Le voci devono essere un elenco (' || r || ')');

  delete from public.quick_quotes;
end $$;
