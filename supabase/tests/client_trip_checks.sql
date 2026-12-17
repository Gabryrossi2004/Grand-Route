\set ON_ERROR_STOP 1
-- Controlli dei dati interni del viaggio nascosti al cliente (0102)
do $$
declare A text := 'aaaaaaaa-0000-0000-0000-000000000001'; C text := 'cccccccc-0000-0000-0000-000000000001';
  E text := 'eeeeeeee-0000-0000-0000-000000000001'; D text := 'dddddddd-0000-0000-0000-000000000001';
  T1 uuid := '71717171-0000-0000-0000-000000000001'; r text;
begin
  update public.trips set price_mode = 'lordo', price_amount = 3000, price_net = 2500, price_commission = 500,
    ai_notes = 'cliente esigente', client_request_notes = 'vuole spendere poco', budget_eur = 4000, assigned_to = A::uuid
  where id = T1;
  insert into public.trip_payments (trip_id, direction, amount) values (T1, 'incasso', 1000), (T1, 'pagamento', 2500);

  r := ttest.as_user(C, 'aal2', $q$select count(*)::text from public.trips$q$);
  perform ttest.expect(r = '0', 'Cliente: la tabella dei viaggi non si legge più direttamente (' || r || ')');
  r := ttest.as_user(C, 'aal2', $q$select count(*)::text from public.client_trips()$q$);
  perform ttest.expect(r = '1', 'Cliente: legge il suo viaggio con client_trips() (' || r || ')');
  r := ttest.as_user(C, 'aal2', $q$select concat_ws('|', title, price_amount, price_net, price_commission, ai_notes, client_request_notes, budget_eur, assigned_to) from public.client_trips()$q$);
  perform ttest.expect(r = 'Giappone|3000.00', 'Prezzo lordo: si vede solo il lordo, niente netto, commissione e note interne (' || r || ')');

  update public.trips set price_mode = 'commissioni' where id = T1;
  r := ttest.as_user(C, 'aal2', $q$select concat_ws('|', price_amount, price_net, price_commission) from public.client_trips()$q$);
  perform ttest.expect(r = '2500.00|500.00', 'Modalità commissioni: si vedono netto e commissione, come nella pagina (' || r || ')');
  update public.trips set price_mode = 'nessuno' where id = T1;
  r := ttest.as_user(C, 'aal2', $q$select coalesce(concat_ws('|', price_amount, price_net, price_commission), '') || '-' from public.client_trips()$q$);
  perform ttest.expect(r = '-', 'Prezzo nascosto: nessun importo (' || r || ')');

  r := ttest.as_user(C, 'aal1', $q$select count(*)::text from public.client_trips()$q$);
  perform ttest.expect(r = '0', 'Cliente con secondo passaggio ma solo password: nessun viaggio (' || r || ')');
  r := ttest.as_user(D, 'aal1', $q$select count(*)::text from public.client_trips()$q$);
  perform ttest.expect(r = '0', 'Chi non è cliente: nessun viaggio (' || r || ')');
  r := ttest.as_user(E, 'aal1', $q$select count(*)::text from public.client_trips()$q$);
  perform ttest.expect(r = '0', 'Un''altra agenzia: nessun viaggio (' || r || ')');

  r := ttest.as_user(C, 'aal2', $q$select string_agg(direction, ',') from public.trip_payments$q$);
  perform ttest.expect(r = 'incasso', 'Cliente: vede la scadenza di incasso, non il pagamento al fornitore (' || r || ')');
  -- dalla 0104 il cliente legge l'agenzia con my_agency_profiles() (client_agency_checks.sql)
  if to_regprocedure('public.my_agency_profiles()') is not null then
    r := ttest.as_user(C, 'aal2', format($q$select count(*)::text from public.my_agency_profiles() where id = %L$q$, A));
  else
    r := ttest.as_user(C, 'aal2', format($q$select count(*)::text from public.profiles where id = %L$q$, A));
  end if;
  perform ttest.expect(r = '1', 'Cliente: legge ancora nome e logo della sua agenzia (' || r || ')');
  r := ttest.as_user(C, 'aal2', format($q$select count(*)::text from public.trip_days where trip_id = %L$q$, T1));
  perform ttest.expect(r = '1', 'Cliente: legge ancora i giorni del suo viaggio (' || r || ')');
  r := ttest.as_user(A, 'aal2', format($q$select concat_ws('|', ai_notes, price_net) from public.trips where id = %L$q$, T1));
  perform ttest.expect(r = 'cliente esigente|2500.00', 'Agenzia: legge tutto come prima (' || r || ')');

  delete from public.trip_payments where trip_id = T1;
  update public.trips set price_mode = 'nessuno', price_amount = null, price_net = null, price_commission = null,
    ai_notes = null, client_request_notes = null, budget_eur = null, assigned_to = null where id = T1;
end $$;
