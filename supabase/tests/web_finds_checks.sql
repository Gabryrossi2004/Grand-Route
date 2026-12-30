\set ON_ERROR_STOP 1
-- 0119: la memoria delle ricerche su internet si usa solo attraverso le due funzioni, e solo da chi è entrato
do $$
declare
  E constant text := 'eeeeeeee-0000-0000-0000-000000000001';
  k constant text := repeat('a', 64);
  r text;
begin
  r := ttest.as_user(E, 'aal1', format($q$select public.web_find_save(%L, '{"on":"x"}', repeat('s', 43))::text$q$, k));
  perform ttest.expect((select count(*) = 1 from public.web_finds), 'Una ricerca si salva');
  r := ttest.as_user(E, 'aal1', format($q$select result from public.web_find(%L)$q$, k));
  perform ttest.expect(r = '{"on":"x"}', 'e si ritrova (' || coalesce(r, 'niente') || ')');
  r := ttest.as_user(E, 'aal1', format($q$select public.web_find_save(%L, '{"on":"y"}', repeat('t', 43))::text$q$, k));
  perform ttest.expect((select count(*) = 1 and min(result) = '{"on":"y"}' from public.web_finds), 'Rifatta, prende il posto della vecchia');
  perform ttest.expect(not has_table_privilege('authenticated', 'public.web_finds', 'select') and not has_table_privilege('authenticated', 'public.web_finds', 'insert') and not has_table_privilege('anon', 'public.web_finds', 'select'), 'La tabella non si legge né si scrive direttamente');
  perform ttest.expect(not has_function_privilege('anon', 'public.web_find(text)', 'execute') and not has_function_privilege('anon', 'public.web_find_save(text, text, text)', 'execute'), 'Visitatore: nessun permesso');
  perform ttest.expect(not exists (select 1 from information_schema.columns where table_schema = 'public' and table_name = 'web_finds' and column_name ~ 'user|owner|company|question|by'), 'Non dice chi ha cercato né cosa');
  update public.web_finds set found_at = now() - interval '31 days';
  r := ttest.as_user(E, 'aal1', format($q$select count(*)::text from public.web_find(%L)$q$, k));
  perform ttest.expect(r = '0', 'Dopo 30 giorni non vale più');
  r := ttest.as_user(E, 'aal1', format($q$select public.web_find_save(%L, '{"on":"z"}', repeat('s', 43))::text$q$, repeat('b', 64)));
  perform ttest.expect((select count(*) = 1 and min(ask_key) = repeat('b', 64) from public.web_finds), 'e sparisce alla ricerca dopo');
end $$;
