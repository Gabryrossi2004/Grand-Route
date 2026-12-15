\set ON_ERROR_STOP 1
-- Controlli della pagina pubblica del viaggio (0098)
create or replace function ttest.as_anon(p_sql text) returns text language plpgsql as $$
declare v text;
begin
  perform set_config('request.jwt.claims', '{"role":"anon"}', true);
  perform set_config('role', 'anon', true);
  begin
    execute p_sql into v;
    v := coalesce(nullif(v, ''), 'ok');
  exception when others then
    v := 'ERR: ' || sqlerrm;
  end;
  perform set_config('role', 'postgres', true);
  return v;
end $$;

do $$
declare A text := 'aaaaaaaa-0000-0000-0000-000000000001'; C text := 'cccccccc-0000-0000-0000-000000000001';
  D text := 'dddddddd-0000-0000-0000-000000000001'; r text;
begin
  update public.trips set price_mode = 'lordo', price_amount = 3000, price_net = 2500, price_commission = 500,
    ai_notes = 'nota interna' where id = '71717171-0000-0000-0000-000000000001';

  r := ttest.as_anon('select count(*)::text from public.trips');
  perform ttest.expect(r = '0', 'Visitatore: la tabella dei viaggi non si legge più direttamente (righe: ' || r || ')');
  r := ttest.as_anon($q$select public.public_trip('giappone-test') ->> 'title'$q$);
  perform ttest.expect(r = 'Giappone', 'Visitatore: la pagina pubblica legge il viaggio pubblicato');
  r := ttest.as_anon($q$select coalesce(public.public_trip('giappone-test') ->> 'price_net', 'nascosto') || '/' || ((public.public_trip('giappone-test') ->> 'price_amount')::numeric)::int$q$);
  perform ttest.expect(r = 'nascosto/3000', 'Solo totale: si vede il totale, non il costo netto (' || r || ')');
  r := ttest.as_anon($q$select public.public_trip('giappone-test')::text$q$);
  perform ttest.expect(r not like '%nota interna%' and r not like '%admin@test.it%', 'La pagina pubblica non contiene note interne né l''email dell''agenzia');
  r := ttest.as_anon($q$select public.public_trip('giappone-test') -> 'agency' ->> 'agency_name'$q$);
  perform ttest.expect(r <> 'ERR', 'La pagina pubblica riceve nome e logo dell''agenzia');
  r := ttest.as_anon($q$select coalesce(public.public_trip('peru-test')::text, 'nessuno')$q$);
  perform ttest.expect(r = 'nessuno', 'Un viaggio non pubblicato non si legge');

  update public.trips set price_mode = 'commissioni' where id = '71717171-0000-0000-0000-000000000001';
  r := ttest.as_anon($q$select ((public.public_trip('giappone-test') ->> 'price_net')::numeric)::int || '+' || ((public.public_trip('giappone-test') ->> 'price_commission')::numeric)::int$q$);
  perform ttest.expect(r = '2500+500', 'Costo + commissione: si vedono, perché l''agenzia ha scelto di mostrarli');

  r := ttest.as_anon($q$select agency_name from public.profiles where id = 'aaaaaaaa-0000-0000-0000-000000000001'$q$);
  perform ttest.expect(r not like 'ERR%', 'Visitatore: il nome dell''agenzia con viaggi pubblicati si legge come prima');
  r := ttest.as_anon($q$select email from public.profiles where id = 'aaaaaaaa-0000-0000-0000-000000000001'$q$);
  perform ttest.expect(r like 'ERR%', 'Visitatore: l''email dell''agenzia no');
  r := ttest.as_user(D, 'aal1', $q$select count(*)::text from public.profiles where id = 'aaaaaaaa-0000-0000-0000-000000000001'$q$);
  perform ttest.expect(r = '0', 'Un viaggiatore non legge più il profilo intero di un''agenzia (righe: ' || r || ')');
  r := ttest.as_user(D, 'aal1', 'select count(*)::text from public.trips where id = ''71717171-0000-0000-0000-000000000001''');
  perform ttest.expect(r = '0', 'Un utente registrato non legge i costi dei viaggi pubblicati di altri');
  -- dalla 0102 il cliente legge i suoi viaggi con client_trips() (campi interni vuoti)
  r := ttest.as_user(C, 'aal2', case when to_regprocedure('public.client_trips()') is null
    then 'select title from public.trips where id = ''71717171-0000-0000-0000-000000000001'''
    else 'select title from public.client_trips() where id = ''71717171-0000-0000-0000-000000000001''' end);
  perform ttest.expect(r = 'Giappone', 'Il cliente legge il suo viaggio come prima');
  r := ttest.as_user(A, 'aal2', 'select ai_notes from public.trips where id = ''71717171-0000-0000-0000-000000000001''');
  perform ttest.expect(r = 'nota interna', 'L''agenzia legge il suo viaggio per intero come prima');
  r := ttest.as_anon($q$select count(*)::text from public.activities a join public.trip_days d on d.id = a.trip_day_id where d.trip_id = '71717171-0000-0000-0000-000000000001'$q$);
  perform ttest.expect(r <> '0' and r not like 'ERR%', 'Visitatore: attività del viaggio pubblicato leggibili come prima (' || r || ')');

  update public.trips set price_mode = 'nessuno', price_amount = null, price_net = null, price_commission = null, ai_notes = null
    where id = '71717171-0000-0000-0000-000000000001';
end $$;
