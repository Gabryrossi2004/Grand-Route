-- Controlli della 0110 (database più veloce). Valgono anche per le migrazioni future: se uno è rosso,
-- la regola o la tabella nuova va scritta come dice il messaggio.
do $$
declare
  v text;
  c1 constant text := 'cccccccc-0000-0000-0000-000000000001'; -- cliente del viaggio Giappone
  d1 constant text := 'dddddddd-0000-0000-0000-000000000001'; -- viaggiatore senza viaggi
  a1 constant text := 'aaaaaaaa-0000-0000-0000-000000000001'; -- agenzia del viaggio Giappone
  e1 constant text := 'eeeeeeee-0000-0000-0000-000000000001'; -- un'altra agenzia
  fn constant text := '(public\.)?(auth\.uid|my_company|my_team_role|is_team_member|is_platform_admin|is_current_user_professional)\(\)';
  pay constant text := 'select count(*) || ''/'' || coalesce(sum(amount), 0) from public.trip_payments where trip_id = ''71717171-0000-0000-0000-000000000001''';
  doc constant text := 'select count(*) from public.documents where trip_id = ''71717171-0000-0000-0000-000000000001''';
begin
  select string_agg(tablename || '.' || policyname, ', ') into v from pg_policies
   where schemaname = 'public'
     and regexp_replace(concat(qual, ' ', with_check), '\( ?SELECT ' || fn || ' AS \w+\)', '', 'gi') ~ ('\m' || fn);
  perform ttest.expect(v is null, 'Le regole calcolano utente e agenzia una volta sola: (select my_company())' || coalesce(' — da sistemare: ' || v, ''));

  select string_agg(k.conrelid::regclass || '.' || a.attname, ', ') into v
  from pg_constraint k join pg_attribute a on a.attrelid = k.conrelid and a.attnum = k.conkey[1]
  where k.contype = 'f' and k.connamespace = 'public'::regnamespace
    and not exists (select 1 from pg_index i where i.indrelid = k.conrelid and i.indkey[0] = k.conkey[1]
                    and (i.indpred is null or pg_get_expr(i.indpred, i.indrelid) = format('(%I IS NOT NULL)', a.attname)));
  perform ttest.expect(v is null, 'Ogni collegamento tra tabelle ha il suo indice' || coalesce(' — manca su: ' || v, ''));

  insert into public.trip_payments (trip_id, direction, amount) values
    ('71717171-0000-0000-0000-000000000001', 'incasso', 1000), ('71717171-0000-0000-0000-000000000001', 'pagamento', 700),
    ('71717171-0000-0000-0000-000000000002', 'incasso', 50);
  insert into public.documents (trip_id, file_name, file_path, visible_to_client) values
    ('71717171-0000-0000-0000-000000000001', 'visibile.pdf', 'x/1', true), ('71717171-0000-0000-0000-000000000001', 'interno.pdf', 'x/2', false),
    ('71717171-0000-0000-0000-000000000002', 'altro.pdf', 'x/3', true);

  perform ttest.expect(ttest.as_user(c1, 'aal2', pay) = '1/1000.00' or ttest.as_user(c1, 'aal2', pay) = '1/1000', 'Il cliente vede solo i suoi incassi, non i pagamenti ai fornitori');
  perform ttest.expect(ttest.as_user(c1, 'aal2', doc) = '1', 'Il cliente vede solo i documenti che l''agenzia gli mostra');
  perform ttest.expect(ttest.as_user(c1, 'aal2', 'select count(*) from public.trip_payments') = '1'
    and ttest.as_user(c1, 'aal2', 'select count(*) from public.documents') = '1', 'Il cliente non vede nulla dei viaggi degli altri');
  perform ttest.expect(ttest.as_user(a1, 'aal2', pay) like '2/%' and ttest.as_user(a1, 'aal2', doc) = '2', 'L''agenzia vede tutto del suo viaggio');
  perform ttest.expect(ttest.as_user(e1, 'aal1', pay) = '0/0' and ttest.as_user(e1, 'aal1', doc) = '0', 'Un''altra agenzia non vede nulla di quel viaggio');
  perform ttest.expect(ttest.as_user(d1, 'aal1', 'select count(*) from public.trip_payments') = '0'
    and ttest.as_user(d1, 'aal1', 'select count(*) from public.documents') = '0', 'Un viaggiatore senza viaggi non vede nulla');
  perform ttest.expect(ttest.as_user(c1, 'aal2', 'update public.trip_payments set amount = 1 returning id::text') = 'ok', 'Il cliente non può cambiare un pagamento');
  select sum(amount)::text into v from public.trip_payments where trip_id = '71717171-0000-0000-0000-000000000001';
  perform ttest.expect(v::numeric = 1700, 'e infatti gli importi sono rimasti gli stessi');
end $$;
