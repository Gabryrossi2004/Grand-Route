\set ON_ERROR_STOP 1
-- Controlli dei contatti della carta intestata (0115)
do $$
declare A text := 'aaaaaaaa-0000-0000-0000-000000000001'; C text := 'cccccccc-0000-0000-0000-000000000001'; r text;
  q text := format('select coalesce(public.agency_print_contacts(%L), ''niente'')', 'aaaaaaaa-0000-0000-0000-000000000001');
begin
  r := ttest.as_anon(q);
  perform ttest.expect(r = 'niente', 'Visitatore: finché l''agenzia non scrive i contatti non c''è niente (' || r || ')');
  update public.profiles set ai_preferences = '{"print_contacts":"Via Roma 1","client_guide":"interna","subject":"oggetto interno"}'::jsonb where id = A::uuid;
  r := ttest.as_anon(q);
  perform ttest.expect(r = 'Via Roma 1', 'Visitatore: legge solo il testo scritto per le stampe (' || r || ')');
  r := ttest.as_user(C, 'aal2', q);
  perform ttest.expect(r = 'Via Roma 1', 'Cliente: legge i contatti da stampare (' || r || ')');
  perform set_config('session_replication_role', 'replica', true); -- la sospensione la scrive solo l'amministrazione
  update public.profiles set suspended_at = now() where id = A::uuid;
  r := ttest.as_anon(q);
  perform ttest.expect(r = 'niente', 'Agenzia sospesa: niente contatti (' || r || ')');
  perform set_config('session_replication_role', 'origin', true);
  begin
    update public.profiles set email = 'eliminato+prova@deleted.grandroute.invalid' where id = A::uuid;
    select ai_preferences::text into r from public.profiles where id = A::uuid;
    raise exception using errcode = 'P0099';
  exception when sqlstate 'P0099' then null; -- si torna indietro: l'email di prova resta quella di prima
  end;
  perform ttest.expect(r not like '%print_contacts%' and r like '%client_guide%', 'Account chiuso: i contatti spariscono (' || r || ')');
  perform set_config('session_replication_role', 'replica', true);
  update public.profiles set suspended_at = null, ai_preferences = '{}'::jsonb where id = A::uuid;
  perform set_config('session_replication_role', 'origin', true);
end $$;
