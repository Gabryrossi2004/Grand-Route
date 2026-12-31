\set ON_ERROR_STOP 1
-- 0122: la cronologia delle ricerche è di chi le ha fatte
do $$
declare
  E constant text := 'eeeeeeee-0000-0000-0000-000000000001';
  C constant text := 'cccccccc-0000-0000-0000-000000000001';
  put constant text := $q$insert into public.web_asks (ask_key, lang, question, found_on) values (%L, 'it', %L, current_date - %s) returning question$q$;
  r text;
begin
  r := ttest.as_user(E, 'aal1', format(put, repeat('a', 64), 'hotel a Bangkok', 0));
  perform ttest.expect(r = 'hotel a Bangkok', 'Una domanda si salva (' || r || ')');
  r := ttest.as_user(E, 'aal1', 'select count(*)::text from public.web_asks');
  perform ttest.expect(r = '1', 'e chi l''ha fatta la rivede');
  r := ttest.as_user(C, 'aal2', 'select count(*)::text from public.web_asks');
  perform ttest.expect(r = '0', 'Un''altra persona no');
  r := ttest.as_user(C, 'aal2', format($q$insert into public.web_asks (user_id, ask_key, lang, question, found_on) values (%L, %L, 'it', 'finta', current_date)$q$, E, repeat('c', 64)));
  perform ttest.expect(r like 'ERR%', 'Non si scrive a nome di altri');
  perform ttest.as_user(C, 'aal2', 'delete from public.web_asks returning question');
  perform ttest.expect((select count(*) = 1 from public.web_asks), 'né si cancella quella di altri');
  perform ttest.expect(not has_table_privilege('anon', 'public.web_asks', 'select'), 'Visitatore: nessun permesso');
  perform ttest.as_user(E, 'aal1', format(put, repeat('b', 64), 'vecchia', 30));
  perform ttest.as_user(C, 'aal2', format($q$select public.web_find_save(%L, '{"on":"x"}', repeat('s', 43))::text$q$, repeat('d', 64)));
  perform ttest.expect((select count(*) = 1 and min(question) = 'hotel a Bangkok' from public.web_asks), 'Dopo 30 giorni sparisce, alla prima ricerca di chiunque');
  perform ttest.expect((select count(*) = 1 from public.web_finds where ask_key = repeat('d', 64)), 'e la ricerca nuova si salva come prima');
  perform ttest.as_user(E, 'aal1', 'delete from public.web_asks returning question');
  perform ttest.expect((select count(*) = 0 from public.web_asks), 'Le proprie si cancellano');
  delete from public.web_finds;
end $$;
