\set ON_ERROR_STOP 1
-- Controlli delle note della scheda cliente e dei profili dei professionisti (0103)
do $$
declare A text := 'aaaaaaaa-0000-0000-0000-000000000001'; C text := 'cccccccc-0000-0000-0000-000000000001';
  E text := 'eeeeeeee-0000-0000-0000-000000000001'; D text := 'dddddddd-0000-0000-0000-000000000001';
  CL uuid := 'c1c1c1c1-0000-0000-0000-000000000001'; r text;
begin
  update public.clients set notes = 'paga sempre in ritardo', passport_number = 'YA1234567' where id = CL;
  update public.profiles set agency_name = 'Viaggi Elle', email = 'e@agenzia.it', emergency_phone = '+39 333 0000000' where id = E::uuid;

  r := ttest.as_user(C, 'aal2', $q$select count(*)::text from public.clients$q$);
  perform ttest.expect(r = '0', 'Cliente: la tabella delle schede non si legge più direttamente (' || r || ')');
  r := ttest.as_user(C, 'aal2', $q$select concat_ws('|', full_name, passport_number, notes) from public.my_client_records()$q$);
  perform ttest.expect(r = 'Mario Rossi|YA1234567', 'Cliente: legge la sua scheda e i documenti, non le note dell''agenzia (' || r || ')');
  r := ttest.as_user(C, 'aal1', $q$select count(*)::text from public.my_client_records()$q$);
  perform ttest.expect(r = '0', 'Cliente con secondo passaggio ma solo password: nessuna scheda (' || r || ')');
  r := ttest.as_user(D, 'aal1', $q$select count(*)::text from public.my_client_records()$q$);
  perform ttest.expect(r = '0', 'Chi non è cliente: nessuna scheda (' || r || ')');
  r := ttest.as_user(A, 'aal2', format($q$select notes from public.clients where id = %L$q$, CL));
  perform ttest.expect(r = 'paga sempre in ritardo', 'Agenzia: legge le sue note come prima (' || r || ')');

  r := ttest.as_user(A, 'aal2', format($q$select count(*)::text from public.profiles where id = %L$q$, E));
  perform ttest.expect(r = '0', 'Professionista: non legge più il profilo intero di un altro professionista (' || r || ')');
  r := ttest.as_user(A, 'aal2', format($q$select agency_name from public.pro_directory(array[%L::uuid])$q$, E));
  perform ttest.expect(r = 'Viaggi Elle', 'Professionista: dell''altro legge nome dell''agenzia e logo (' || r || ')');
  r := ttest.as_user(A, 'aal2', format($q$select count(*)::text from public.community_profile_directory where id = %L$q$, E));
  perform ttest.expect(r = '1', 'La Rete mostra ancora l''altro professionista (' || r || ')');
  r := ttest.as_user(A, 'aal2', format($q$select count(*)::text from public.profiles where id = %L$q$, A));
  perform ttest.expect(r = '1', 'Professionista: legge il proprio profilo intero come prima (' || r || ')');
  r := ttest.as_user(D, 'aal1', format($q$select count(*)::text from public.pro_directory(array[%L::uuid])$q$, E));
  perform ttest.expect(r = '0', 'Viaggiatore: non legge i professionisti dalla directory (' || r || ')');
  -- dalla 0104 il cliente legge l'agenzia con my_agency_profiles() (client_agency_checks.sql)
  if to_regprocedure('public.my_agency_profiles()') is not null then
    r := ttest.as_user(C, 'aal2', format($q$select count(*)::text from public.my_agency_profiles() where id = %L$q$, A));
  else
    r := ttest.as_user(C, 'aal2', format($q$select count(*)::text from public.profiles where id = %L$q$, A));
  end if;
  perform ttest.expect(r = '1', 'Cliente: legge ancora nome e logo della sua agenzia (' || r || ')');

  update public.clients set notes = null, passport_number = null where id = CL;
end $$;
