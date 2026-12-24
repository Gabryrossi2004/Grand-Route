\set ON_ERROR_STOP 1
-- Controlli sulla lingua dell'email «Password dimenticata» (0111)
do $$
declare C uuid := 'cccccccc-0000-0000-0000-000000000001'; mail text; other text; k text; r text; before jsonb;
  q text := $q$select public.set_mail_lang(%L, %L, %L)::text$q$;
begin
  select value into k from public.app_secrets where key = 'cron_secret';
  select email, raw_user_meta_data into mail, before from auth.users where id = C;
  select jsonb_agg(raw_user_meta_data order by id)::text into other from auth.users where id <> C;

  r := ttest.as_anon(format(q, 'sbagliato', mail, 'en'));
  perform ttest.expect(r like 'ERR: not allowed%', 'Segreto sbagliato: la lingua non cambia (' || r || ')');
  r := ttest.as_user(C::text, 'aal2', format(q, null, mail, 'en'));
  perform ttest.expect(r like 'ERR: not allowed%' and (select raw_user_meta_data from auth.users where id = C) is not distinct from before, 'nemmeno per chi è collegato, senza segreto');

  perform ttest.as_anon(format(q, k, mail, 'it'));
  perform ttest.expect((select raw_user_meta_data from auth.users where id = C) is not distinct from before, 'Dalla pagina in italiano, chi non ha niente di segnato resta com''è');
  perform ttest.as_anon(format(q, k, ' ' || upper(mail) || ' ', 'en'));
  perform ttest.expect((select raw_user_meta_data -> 'mail_en' from auth.users where id = C) = 'true'::jsonb
    and (select raw_user_meta_data - 'mail_en' from auth.users where id = C) = coalesce(before, '{}'::jsonb), 'Dalla pagina in inglese l''email sarà in inglese, e il resto dell''account non cambia');
  perform ttest.as_anon(format(q, k, mail, 'it'));
  perform ttest.expect((select raw_user_meta_data -> 'mail_en' from auth.users where id = C) = 'false'::jsonb, 'e dalla pagina in italiano torna in italiano');
  r := ttest.as_anon(format(q, k, 'nessuno@esempio.it', 'en'));
  perform ttest.expect(coalesce(r, '') not like 'ERR%', 'Un indirizzo che non esiste non dà errori: non si scopre chi è registrato');
  perform ttest.expect((select jsonb_agg(raw_user_meta_data order by id)::text from auth.users where id <> C) = other, 'Gli altri account non cambiano');
  update auth.users set raw_user_meta_data = before where id = C;
end $$;
