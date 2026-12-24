\set ON_ERROR_STOP 1
-- Controlli sulla lingua dei dispositivi (0109): solo «it» o «en», mai a un visitatore senza il segreto
do $$
declare C uuid := 'cccccccc-0000-0000-0000-000000000001'; A uuid := 'aaaaaaaa-0000-0000-0000-000000000001'; r text; k text;
  q text := $q$select string_agg(endpoint || '=' || lang, ',' order by endpoint) from public.push_langs(array['prova-a','prova-c','non-esiste'], %L)$q$;
begin
  insert into public.push_subscriptions (profile_id, endpoint, p256dh, auth) values (A, 'prova-a', 'x', 'x'), (C, 'prova-c', 'x', 'x');
  update public.profiles set ai_preferences = coalesce(ai_preferences, '{}'::jsonb) || '{"ui_lang":"en"}' where id = C;
  select value into k from public.app_secrets where key = 'cron_secret';

  r := ttest.as_anon(format(q, k));
  perform ttest.expect(r = 'prova-a=it,prova-c=en', 'Lavori automatici con il segreto: la lingua di ogni dispositivo (' || r || ')');
  r := ttest.as_anon(format(q, 'sbagliato'));
  perform ttest.expect(r like 'ERR: not allowed%', 'Segreto sbagliato: niente (' || r || ')');
  r := ttest.as_anon(format(q, null));
  perform ttest.expect(r like 'ERR: not allowed%', 'Visitatore senza segreto: niente (' || r || ')');
  r := ttest.as_user(A::text, 'aal2', format(q, null));
  perform ttest.expect(r = 'prova-a=it,prova-c=en', 'Agenzia che manda un''offerta: solo la lingua dei dispositivi (' || r || ')');

  delete from public.push_subscriptions where endpoint like 'prova-%';
  update public.profiles set ai_preferences = ai_preferences - 'ui_lang' where id = C;
end $$;
