\set ON_ERROR_STOP 1
-- Controlli su Zefiro che impara (0118): ognuno vede solo il suo, le frasi condivise non dicono di chi sono
do $$
declare A text := 'aaaaaaaa-0000-0000-0000-000000000001'; E text := 'eeeeeeee-0000-0000-0000-000000000001'; r text; prefs jsonb;
begin
  select ai_preferences into prefs from public.profiles where id = E::uuid;
  r := ttest.as_user(E, 'aal1', $q$select public.zefiro_learn('phrase', 'roba di …', 'viaggio …')::text$q$);
  r := ttest.as_user(E, 'aal1', $q$select public.zefiro_learn('phrase', 'roba di …', 'viaggio …')::text$q$);
  perform ttest.expect((select uses from public.zefiro_learned where user_id = E::uuid and say = 'roba di …') = 2, 'La stessa frase si conta, non si ripete');
  r := ttest.as_user(E, 'aal1', $q$select count(*)::text from public.zefiro_learned$q$);
  perform ttest.expect(r = '1', 'La persona vede quello che Zefiro ha imparato da lei (' || r || ')');
  r := ttest.as_user(A, 'aal2', $q$select count(*)::text from public.zefiro_learned$q$);
  perform ttest.expect(r = '0', 'Un''altra persona non lo vede (' || r || ')');
  r := ttest.as_user(A, 'aal2', $q$with x as (delete from public.zefiro_learned returning 1) select count(*)::text from x$q$);
  perform ttest.expect(exists (select 1 from public.zefiro_learned), 'Un''altra persona non lo cancella');
  r := ttest.as_user(E, 'aal1', $q$select public.zefiro_learn('phrase', 'chiama 3491234567', 'clienti')::text$q$);
  perform ttest.expect(not exists (select 1 from public.zefiro_learned where say like '%349%'), 'I numeri non si salvano');
  r := ttest.as_user(E, 'aal1', $q$select public.zefiro_learn('phrase', 'anna@example.com', 'clienti')::text$q$);
  perform ttest.expect(not exists (select 1 from public.zefiro_learned where say like '%@%'), 'Gli indirizzi email non si salvano');

  update public.profiles set ai_preferences = coalesce(prefs, '{}') - 'zefiro_share' where id = E::uuid;
  r := ttest.as_user(E, 'aal1', $q$select public.zefiro_share_phrase('robe da saldare', null)::text$q$);
  perform ttest.expect(not exists (select 1 from public.zefiro_phrases), 'Chi non ha ancora visto l''avviso, o l''ha spenta, non condivide niente');
  update public.profiles set ai_preferences = coalesce(prefs, '{}') || '{"zefiro_share":"on"}' where id = E::uuid;
  r := ttest.as_user(E, 'aal1', $q$select public.zefiro_share_phrase('robe da saldare', null)::text$q$);
  r := ttest.as_user(E, 'aal1', $q$select public.zefiro_share_phrase('robe da saldare', 'pagamenti scaduti')::text$q$);
  perform ttest.expect((select times = 2 and means = 'pagamenti scaduti' and status = 'new' from public.zefiro_phrases where say = 'robe da saldare'), 'Con l''avviso visto la condivide, con il significato');
  perform ttest.expect(not exists (select 1 from information_schema.columns where table_schema = 'public' and table_name = 'zefiro_phrases' and column_name ~ 'user|owner|company|by'), 'La frase condivisa non dice di chi è');
  r := ttest.as_user(E, 'aal1', $q$select count(*)::text from public.zefiro_phrases$q$);
  perform ttest.expect(r = '0', 'Le frasi in attesa le vede solo il team (' || r || ')');
  r := ttest.as_user(E, 'aal1', $q$with x as (update public.zefiro_phrases set status = 'taught' returning 1) select count(*)::text from x$q$);
  perform ttest.expect((select status from public.zefiro_phrases) = 'new', 'Solo il team le approva');
  update public.zefiro_phrases set status = 'taught';
  r := ttest.as_user(E, 'aal1', $q$select means from public.zefiro_phrases$q$);
  perform ttest.expect(r = 'pagamenti scaduti', 'Approvata, vale per tutti (' || coalesce(r, 'niente') || ')');
  perform ttest.expect(not has_table_privilege('anon', 'public.zefiro_learned', 'select') and not has_table_privilege('anon', 'public.zefiro_phrases', 'select'), 'Visitatore: nessun permesso');

  delete from public.zefiro_learned; delete from public.zefiro_phrases;
  update public.profiles set ai_preferences = prefs where id = E::uuid;
end $$;
