\set ON_ERROR_STOP 1
-- 0123: le risposte approvate non scadono; la copia con la domanda è solo dell'agenzia
do $$
declare
  E constant text := 'eeeeeeee-0000-0000-0000-000000000001';
  C constant text := 'cccccccc-0000-0000-0000-000000000001';
  k constant text := repeat('a', 64);
  r text;
begin
  delete from public.web_finds;
  r := ttest.as_user(E, 'aal1', format($q$insert into public.web_kept (ask_key, lang, question, result, sign) values (%L, 'it', 'come arrivare a Railay', '{"on":"x"}', repeat('s', 43)) returning question$q$, k));
  perform ttest.expect(r = 'come arrivare a Railay', 'Una risposta approvata si salva (' || r || ')');
  r := ttest.as_user(E, 'aal1', 'select count(*)::text from public.web_kept');
  perform ttest.expect(r = '1', 'e l''agenzia la rivede');
  r := ttest.as_user(C, 'aal2', 'select count(*)::text from public.web_kept');
  perform ttest.expect(r = '0', 'Un''altra persona no');
  r := ttest.as_user(C, 'aal2', format($q$insert into public.web_kept (owner_id, ask_key, lang, question, result, sign) values (%L, %L, 'it', 'finta', '{}', repeat('s', 43))$q$, E, repeat('c', 64)));
  perform ttest.expect(r like 'ERR%', 'Non si scrive nella memoria di un''altra agenzia');
  perform ttest.expect(not has_table_privilege('anon', 'public.web_kept', 'select') and not has_function_privilege('anon', 'public.web_find_keep(text)', 'execute'), 'Visitatore: nessun permesso');

  perform ttest.as_user(E, 'aal1', format($q$select public.web_find_save(%L, '{"on":"x"}', repeat('s', 43))::text$q$, k));
  perform ttest.as_user(E, 'aal1', format($q$select public.web_find_save(%L, '{"on":"y"}', repeat('s', 43))::text$q$, repeat('b', 64)));
  perform ttest.as_user(E, 'aal1', format($q$select public.web_find_keep(%L)::text$q$, k));
  update public.web_finds set found_at = now() - interval '400 days';
  r := ttest.as_user(C, 'aal2', format($q$select kept::text from public.web_find(%L)$q$, k));
  perform ttest.expect(r = 'true', 'Approvata, vale per tutti anche dopo un anno (' || coalesce(r, 'niente') || ')');
  r := ttest.as_user(C, 'aal2', format($q$select count(*)::text from public.web_find(%L)$q$, repeat('b', 64)));
  perform ttest.expect(r = '0', 'Una non approvata scade come prima');
  perform ttest.as_user(E, 'aal1', format($q$select public.web_find_save(%L, '{"on":"z"}', repeat('s', 43))::text$q$, repeat('d', 64)));
  perform ttest.expect((select string_agg(left(ask_key, 1), ',' order by ask_key) = 'a,d' from public.web_finds), 'La pulizia lascia le approvate');
  perform ttest.as_user(E, 'aal1', format($q$select public.web_find_save(%L, '{"on":"w"}', repeat('s', 43))::text$q$, k));
  perform ttest.expect((select not kept from public.web_finds where ask_key = k), 'Rifatta, va approvata di nuovo');
  perform ttest.expect(not exists (select 1 from information_schema.columns where table_schema = 'public' and table_name = 'web_finds' and column_name ~ 'user|owner|company|question|by'), 'La memoria comune non dice chi né cosa');
  delete from public.web_finds;
  delete from public.web_kept;
end $$;
